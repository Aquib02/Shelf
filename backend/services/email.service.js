import nodemailer from 'nodemailer';
import env from '../config/env.js';

let transporter = null;

function getTransporter() {
  if (transporter) return transporter;
  if (!env.smtpHost || !env.smtpUser || !env.smtpPass) {
    return null;
  }
  transporter = nodemailer.createTransport({
    host: env.smtpHost,
    port: env.smtpPort,
    secure: env.smtpPort === 465,
    auth: {
      user: env.smtpUser,
      pass: env.smtpPass,
    },
  });
  return transporter;
}

export async function sendEmail({ to, subject, html, text }) {
  const client = getTransporter();
  if (!client) {
    if (env.nodeEnv !== 'test') {
      console.log(`[Email Fallback] To: ${to} | Subject: ${subject}`);
    }
    return { delivered: false, reason: 'SMTP not configured' };
  }

  await client.sendMail({
    from: env.emailFrom,
    to,
    subject,
    html,
    text,
  });

  return { delivered: true };
}
