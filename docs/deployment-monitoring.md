# Automated University Updates Monitoring – Production Deployment Guide

## 1. Required Environment Variables
Set these in your production host (Render / Railway / VPS):
- `MONGO_URI` — MongoDB Atlas connection string (`USE_IN_MEMORY_DB=false`)
- `JWT_ACCESS_SECRET` & `JWT_REFRESH_SECRET` — Strong random secrets
- `CLIENT_URL` — Deployed frontend URL (e.g. `https://shelf.vercel.app`)
- `SUPER_ADMIN_EMAIL` & `SUPER_ADMIN_PASSWORD` — Initial admin provisioning
- `GEMINI_API_KEY` *(Optional)* — Enables Gemini AI classification & student-friendly summaries; falls back to deterministic classification if omitted.

## 2. Background Monitoring in Production (Render / Cloud Hosting)
- In `backend/server.js`, `startUniversityMonitorCron()` schedules `node-cron` every `15` minutes (configurable from Admin → University Monitoring).
- **Important for Render Free Tier**: Free Render web services spin down after 15 minutes of HTTP inactivity, which pauses in-process cron jobs.
  - **Recommended**: Use a **Render Background Worker** (running `node -e "import('./config/db.js').then(m=>m.connectDB()).then(()=>import('./jobs/universityMonitorCron.js')).then(j=>j.startUniversityMonitorCron())"`) OR a paid always-on Web Service, OR trigger `POST /api/v1/admin/monitoring/sync` from an external cron service.
