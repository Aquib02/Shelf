import { OAuth2Client } from 'google-auth-library';
import User from '../models/User.js';
import ApiError from '../utils/ApiError.js';
import env from '../config/env.js';
import {
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
  generateRandomToken,
  hashToken,
} from '../utils/tokens.js';
import { sendEmail } from './email.service.js';
import { recordAuditLog } from './audit.service.js';

const googleClient = env.googleClientId ? new OAuth2Client(env.googleClientId) : null;

function buildAuthResponse(user) {
  const accessToken = signAccessToken(user);
  const refreshToken = signRefreshToken(user);
  return {
    user: user.toSafeObject(),
    accessToken,
    refreshToken,
  };
}

export async function registerStudent({ name, email, password }) {
  const existing = await User.findOne({ email });
  if (existing) {
    throw new ApiError(409, 'An account with this email already exists.');
  }

  const passwordHash = await User.hashPassword(password);
  const { raw: verificationToken, hash: verificationHash } = generateRandomToken();

  const user = await User.create({
    name,
    email,
    passwordHash,
    role: 'student',
    authProviders: ['local'],
    isEmailVerified: false,
    emailVerificationTokenHash: verificationHash,
    emailVerificationExpires: new Date(Date.now() + 24 * 60 * 60 * 1000),
    lastLoginAt: new Date(),
  });

  const verifyUrl = `${env.clientUrl}/verify-email?token=${verificationToken}`;
  await sendEmail({
    to: user.email,
    subject: 'Verify your Shelf account',
    text: `Welcome to Shelf! Verify your email here: ${verifyUrl}`,
    html: `<p>Welcome to <strong>Shelf</strong>!</p><p>Click <a href="${verifyUrl}">here</a> to verify your email.</p>`,
  });

  const authData = buildAuthResponse(user);
  if (env.nodeEnv === 'development' && !env.smtpHost) {
    authData.devVerificationToken = verificationToken;
  }
  return authData;
}

export async function loginStudent({ email, password }) {
  const user = await User.findOne({ email }).select('+passwordHash');
  if (!user || !user.passwordHash) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  if (user.role === 'super_admin') {
    throw new ApiError(403, 'Please use the Super Admin login portal.');
  }

  if (!user.isActive) {
    throw new ApiError(403, 'Your account has been deactivated.');
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  user.lastLoginAt = new Date();
  await user.save();

  return buildAuthResponse(user);
}

export async function loginSuperAdmin({ email, password, req }) {
  const user = await User.findOne({ email }).select('+passwordHash');
  if (!user || !user.passwordHash) {
    throw new ApiError(401, 'Invalid admin credentials.');
  }

  if (user.role !== 'super_admin') {
    throw new ApiError(403, 'Access denied. Super Admin privileges required.');
  }

  if (!user.isActive) {
    throw new ApiError(403, 'Admin account is deactivated.');
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    throw new ApiError(401, 'Invalid admin credentials.');
  }

  user.lastLoginAt = new Date();
  await user.save();

  await recordAuditLog({
    req,
    actor: user,
    action: 'ADMIN_LOGIN',
    targetModel: 'User',
    targetId: user._id,
  });

  return buildAuthResponse(user);
}

export async function loginWithGoogle({ idToken }) {
  if (!googleClient || !env.googleClientId) {
    throw new ApiError(
      503,
      'Google OAuth is not configured on this server. Set GOOGLE_CLIENT_ID in backend .env.'
    );
  }

  let payload;
  try {
    const ticket = await googleClient.verifyIdToken({
      idToken,
      audience: env.googleClientId,
    });
    payload = ticket.getPayload();
  } catch {
    throw new ApiError(401, 'Invalid Google authentication token.');
  }

  if (!payload?.email || !payload.email_verified) {
    throw new ApiError(401, 'Google account email is not verified.');
  }

  const email = payload.email.toLowerCase();
  let user = await User.findOne({ email });

  if (user) {
    if (user.role === 'super_admin') {
      throw new ApiError(403, 'Super Admin accounts must log in via the admin portal.');
    }
    if (!user.isActive) {
      throw new ApiError(403, 'Your account has been deactivated.');
    }
    if (!user.authProviders.includes('google')) {
      user.authProviders.push('google');
    }
    if (!user.googleId) {
      user.googleId = payload.sub;
    }
    user.isEmailVerified = true;
    user.lastLoginAt = new Date();
    await user.save();
  } else {
    user = await User.create({
      name: payload.name || email.split('@')[0],
      email,
      role: 'student',
      authProviders: ['google'],
      googleId: payload.sub,
      isEmailVerified: true,
      lastLoginAt: new Date(),
    });
  }

  return buildAuthResponse(user);
}

export async function refreshSession(refreshToken) {
  if (!refreshToken) {
    throw new ApiError(401, 'Refresh token is missing.');
  }

  let decoded;
  try {
    decoded = verifyRefreshToken(refreshToken);
  } catch {
    throw new ApiError(401, 'Invalid or expired refresh token.');
  }

  const user = await User.findById(decoded.sub);
  if (!user || !user.isActive || (user.tokenVersion || 0) !== (decoded.tokenVersion || 0)) {
    throw new ApiError(401, 'Session is no longer valid.');
  }

  return buildAuthResponse(user);
}

export async function requestPasswordReset(email) {
  const user = await User.findOne({ email });
  if (!user || user.role === 'super_admin') {
    return { sent: true };
  }

  const { raw, hash } = generateRandomToken();
  user.passwordResetTokenHash = hash;
  user.passwordResetExpires = new Date(Date.now() + 60 * 60 * 1000);
  await user.save();

  const resetUrl = `${env.clientUrl}/reset-password?token=${raw}`;
  await sendEmail({
    to: user.email,
    subject: 'Reset your Shelf password',
    text: `Reset your password using this link (valid for 1 hour): ${resetUrl}`,
    html: `<p>Click <a href="${resetUrl}">here</a> to reset your Shelf password. This link expires in 1 hour.</p>`,
  });

  return {
    sent: true,
    ...(env.nodeEnv === 'development' && !env.smtpHost ? { devResetToken: raw } : {}),
  };
}

export async function resetPassword({ token, password }) {
  const tokenHash = hashToken(token);
  const user = await User.findOne({
    passwordResetTokenHash: tokenHash,
    passwordResetExpires: { $gt: new Date() },
  }).select('+passwordResetTokenHash +passwordResetExpires');

  if (!user) {
    throw new ApiError(400, 'Password reset token is invalid or has expired.');
  }

  if (user.role === 'super_admin') {
    throw new ApiError(403, 'Only an authenticated Super Admin can change their own password.');
  }

  user.passwordHash = await User.hashPassword(password);
  user.passwordResetTokenHash = undefined;
  user.passwordResetExpires = undefined;
  user.tokenVersion = (user.tokenVersion || 0) + 1;
  if (!user.authProviders.includes('local')) {
    user.authProviders.push('local');
  }
  await user.save();

  return { reset: true };
}

export async function verifyEmail(token) {
  const tokenHash = hashToken(token);
  const user = await User.findOne({
    emailVerificationTokenHash: tokenHash,
    emailVerificationExpires: { $gt: new Date() },
  }).select('+emailVerificationTokenHash +emailVerificationExpires');

  if (!user) {
    throw new ApiError(400, 'Verification token is invalid or has expired.');
  }

  user.isEmailVerified = true;
  user.emailVerificationTokenHash = undefined;
  user.emailVerificationExpires = undefined;
  await user.save();

  return { verified: true };
}

export async function changePassword({ userId, currentPassword, newPassword, req }) {
  const user = await User.findById(userId).select('+passwordHash');
  if (!user || !user.isActive) {
    throw new ApiError(404, 'Account not found.');
  }

  if (!user.passwordHash) {
    throw new ApiError(400, 'Password login is not configured for this account.');
  }
  const isMatch = await user.comparePassword(currentPassword);
  if (!isMatch) {
    throw new ApiError(400, 'Current password is incorrect.');
  }

  user.passwordHash = await User.hashPassword(newPassword);
  user.tokenVersion = (user.tokenVersion || 0) + 1;
  if (!user.authProviders.includes('local')) {
    user.authProviders.push('local');
  }
  await user.save();

  if (user.role === 'super_admin') {
    await recordAuditLog({
      req,
      actor: user,
      action: 'ADMIN_CHANGE_PASSWORD',
      targetModel: 'User',
      targetId: user._id,
    });
  }

  return buildAuthResponse(user);
}
