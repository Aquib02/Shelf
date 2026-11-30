import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../.env') });

const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  mongoUri: process.env.MONGO_URI || '',
  useInMemoryDb: process.env.USE_IN_MEMORY_DB === 'false',
  jwtAccessSecret: process.env.JWT_ACCESS_SECRET || 'dev_access_secret_change_in_production',
  jwtRefreshSecret: process.env.JWT_REFRESH_SECRET || 'dev_refresh_secret_change_in_production',
  jwtAccessExpiresIn: process.env.JWT_ACCESS_EXPIRES_IN || '15m',
  jwtRefreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  superAdminEmail: process.env.SUPER_ADMIN_EMAIL || 'admin@shelf.local',
  superAdminPassword: process.env.SUPER_ADMIN_PASSWORD || '',
  superAdminName: process.env.SUPER_ADMIN_NAME || 'Shelf Super Admin',
  googleClientId: process.env.GOOGLE_CLIENT_ID || '',
  smtpHost: process.env.SMTP_HOST || '',
  smtpPort: Number(process.env.SMTP_PORT) || 587,
  smtpUser: process.env.SMTP_USER || '',
  smtpPass: process.env.SMTP_PASS || '',
  emailFrom: process.env.EMAIL_FROM || 'noreply@shelf.local',
  geminiApiKey: process.env.GEMINI_API_KEY || '',
};

export default env;
