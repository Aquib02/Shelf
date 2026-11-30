import { connectDB, disconnectDB } from '../config/db.js';
import env from '../config/env.js';
import User from '../models/User.js';

export async function provisionSuperAdmin() {
  const rawEmail = process.env.SUPER_ADMIN_EMAIL || env.superAdminEmail;
  const rawPassword = process.env.SUPER_ADMIN_PASSWORD || env.superAdminPassword;

  if (!rawEmail || !rawPassword) {
    throw new Error('SUPER_ADMIN_EMAIL and SUPER_ADMIN_PASSWORD must be set in .env');
  }

  const email = rawEmail.toLowerCase().trim();
  const existing = await User.findOne({ email }).select('+passwordHash');

  if (existing) {
    if (existing.role !== 'super_admin') {
      existing.role = 'super_admin';
      await existing.save();
    }
    console.log(`[Seed] Super Admin already exists: ${email}`);
    return existing;
  }

  const passwordHash = await User.hashPassword(rawPassword);
  try {
    const admin = await User.create({
      name: env.superAdminName,
      email,
      passwordHash,
      role: 'super_admin',
      authProviders: ['local'],
      isEmailVerified: true,
      isActive: true,
    });
    console.log(`[Seed] Super Admin provisioned: ${admin.email}`);
    return admin;
  } catch (err) {
    if (err.code === 11000) {
      return User.findOne({ email }).select('+passwordHash');
    }
    throw err;
  }
}

if (import.meta.url === `file:///${process.argv[1].replace(/\\/g, '/')}`) {
  connectDB()
    .then(() => provisionSuperAdmin())
    .then(() => disconnectDB())
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('[Seed] Error:', err);
      process.exit(1);
    });
}
