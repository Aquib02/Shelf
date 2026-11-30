import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import mongoose from 'mongoose';
import env from './config/env.js';
import { apiRateLimiter } from './middleware/rateLimiter.js';
import { notFoundHandler, errorHandler } from './middleware/errorHandler.js';
import authRoutes from './routes/auth.routes.js';
import universityRoutes from './routes/university.routes.js';
import adminRoutes from './routes/admin.routes.js';
import resourceRoutes from './routes/resource.routes.js';
import adminResourceRoutes from './routes/adminResource.routes.js';
import studentRoutes from './routes/student.routes.js';
import noticeRoutes from './routes/notice.routes.js';
import notificationRoutes from './routes/notification.routes.js';
import adminNoticeRoutes from './routes/adminNotice.routes.js';
import cmsRoutes from './routes/cms.routes.js';
import adminCmsRoutes from './routes/adminCms.routes.js';

const app = express();

app.use(helmet());
app.use(
  cors({
    origin: env.clientUrl,
    credentials: true,
  })
);
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use('/api', apiRateLimiter);

app.get('/api/v1/health', (_req, res) => {
  res.status(200).json({
    success: true,
    message: 'Shelf API is running',
    dbState: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
  });
});

app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/universities', universityRoutes);
app.use('/api/v1/resources', resourceRoutes);
app.use('/api/v1/student', studentRoutes);
app.use('/api/v1/notices', noticeRoutes);
app.use('/api/v1/notifications', notificationRoutes);
app.use('/api/v1/cms', cmsRoutes);
app.use('/api/v1/admin/notices', adminNoticeRoutes);
app.use('/api/v1/admin/resources', adminResourceRoutes);
app.use('/api/v1/admin', adminCmsRoutes);
app.use('/api/v1/admin', adminRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
