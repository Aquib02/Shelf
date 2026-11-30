# Shelf – Technical Architecture

## 1. System Overview
Shelf is a multi-university academic resource platform built on the MERN stack (`MongoDB`, `Express.js`, `React.js`, `Node.js`) with a strict separation between the client SPA (`frontend/`) and REST API (`backend/`).

- **Frontend (`frontend/`)**: React 18 + Vite + Tailwind CSS + React Router DOM + Axios + React Context API + React Hook Form + Zod + Lucide React.
- **Backend (`backend/`)**: Node.js + Express.js (MVC architecture) + Mongoose ODM + JWT + Bcrypt + Google OAuth (`google-auth-library`) + Zod validation + Helmet + CORS + Express Rate Limit.
- **Database**: MongoDB Atlas (with optional `mongodb-memory-server` fallback in local dev/test when `MONGO_URI` is unset).
- **Storage (Phase 2+)**: AWS S3 or Cloudinary for external document storage; MongoDB stores only metadata and secure references.

## 2. Folder Structure

```text
uniresource/
├── backend/
│   ├── config/          # DB connection, env config, logger
│   ├── controllers/     # Route handlers (auth, university, academic, admin)
│   ├── jobs/            # Scheduled jobs (Phase 4+)
│   ├── middleware/      # JWT auth, RBAC, rate limit, error handler, validate
│   ├── models/          # Mongoose schemas
│   ├── routes/          # Express routers
│   ├── seeders/         # Super Admin & sample development seeders
│   ├── services/        # Business logic (auth, university, structure, audit)
│   ├── tests/           # Integration & API tests
│   ├── uploads/         # Temp local staging (gitignored)
│   ├── utils/           # Helpers (ApiError, ApiResponse, asyncHandler, tokens)
│   ├── validators/      # Zod schemas for request validation
│   ├── app.js           # Express app setup
│   └── server.js        # Entry point
├── frontend/
│   ├── src/
│   │   ├── assets/
│   │   ├── components/  # Reusable UI, layout, protected route components
│   │   ├── context/     # AuthContext, ThemeContext
│   │   ├── hooks/       # Custom hooks
│   │   ├── layouts/     # PublicLayout, AdminLayout
│   │   ├── pages/
│   │   │   ├── admin/   # AdminLogin, AdminDashboard, Universities, AcademicStructure
│   │   │   ├── auth/    # Login, Register, ForgotPassword, ResetPassword
│   │   │   ├── public/  # Home, Universities, UniversityDetail
│   │   │   └── resources/
│   │   ├── routes/      # AppRouter with role guards
│   │   ├── services/    # Axios instance & API service modules
│   │   ├── utils/       # Formatters & helpers
│   │   ├── App.jsx
│   │   └── main.jsx
│   └── package.json
└── docs/
    ├── architecture.md
    ├── database-schema.md
    └── api-documentation.md
```

## 3. Third-Party Integrations & Environment Variables

### Backend (`.env`)
| Variable | Purpose | Required in Phase 1 |
|---|---|---|
| `PORT` | Backend HTTP port (default `5000`) | Yes |
| `NODE_ENV` | `development` / `production` / `test` | Yes |
| `MONGO_URI` | MongoDB Atlas connection string | Recommended (dev fallback supported) |
| `JWT_ACCESS_SECRET` | Signing key for short-lived access JWT | Yes |
| `JWT_REFRESH_SECRET` | Signing key for refresh JWT | Yes |
| `JWT_ACCESS_EXPIRES_IN` | e.g. `15m` | Yes |
| `JWT_REFRESH_EXPIRES_IN` | e.g. `7d` | Yes |
| `CLIENT_URL` | Frontend origin for CORS & reset links | Yes |
| `SUPER_ADMIN_EMAIL` | Initial Super Admin email for seeding | Yes (for seed) |
| `SUPER_ADMIN_PASSWORD` | Initial Super Admin password for seeding | Yes (for seed) |
| `SUPER_ADMIN_NAME` | Initial Super Admin display name | Optional |
| `GOOGLE_CLIENT_ID` | Google OAuth 2.0 Client ID for server-side ID token verification | Optional (required for Google Login) |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `EMAIL_FROM` | Nodemailer email delivery (verification & password reset) | Optional (logs token in dev if unconfigured) |
| `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_REGION`, `AWS_S3_BUCKET` | Document storage (Phase 2) | Phase 2 |
| `GEMINI_API_KEY` | Optional AI search query parsing (Phase 3) | Phase 3 |

### Frontend (`.env`)
| Variable | Purpose | Required in Phase 1 |
|---|---|---|
| `VITE_API_BASE_URL` | Backend API base URL (e.g. `http://localhost:5000/api/v1`) | Yes |
| `VITE_GOOGLE_CLIENT_ID` | Google OAuth Client ID for Google Sign-In button | Optional |

## 4. Phase 1 Implementation Plan
1. Initialize `backend/` (Express, Mongoose, Zod, JWT, Bcrypt, Google Auth, Helmet, Rate-limit) and `frontend/` (Vite, React, Tailwind CSS, React Router, Axios, React Hook Form, Zod, Lucide).
2. Implement core Mongoose models: `User`, `University`, `Faculty`, `Course`, `Branch`, `AcademicStructure`, `AcademicPeriod`, `Subject`, `AuditLog`.
3. Implement Authentication & RBAC:
   - Student registration (`name`, `email`, `password`, `confirmPassword` only — no academic profile required).
   - Email/password login, refresh token, logout, forgot/reset password, email verification endpoint.
   - Google OAuth server-side ID token verification (`google-auth-library`), linking accounts securely by verified email.
   - Separate Super Admin login (`/api/v1/auth/admin/login`) + CLI seeder (`npm run seed:admin`) — public registration can never create `super_admin`.
   - `authenticate` and `authorize('super_admin')` middleware + `AuditLog` recording.
4. Implement Dynamic University & Academic Structure Management:
   - Full CRUD for Universities, Faculties (optional per university), Courses, Branches, AcademicPeriods (semester/annual/trimester/year/custom), Subjects, and configurable `AcademicStructure` templates.
   - Public read endpoints (active records only) and Admin management endpoints.
5. Build Frontend UI:
   - Public homepage (Hero, global search placeholder, Browse Universities), University Explorer & University Detail with dynamic hierarchy drill-down.
   - Student Auth pages (`/login`, `/register`, `/forgot-password`, `/reset-password`) with `redirect` preservation.
   - Separate Super Admin Login (`/admin/login`) and Admin Dashboard (`/admin/dashboard`) with sidebar navigation, University Management, and Academic Structure Management.
6. Run backend & frontend, execute automated API & RBAC permission tests, fix any issues, and verify end-to-end flows.
