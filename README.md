# Shelf – Universal Academic Resource Platform

**One Platform, Every University, All Your Study Resources.**

Shelf is a **100% free, ad-free, multi-university academic resource platform** built with the MERN stack (`MongoDB`, `Express.js`, `React.js`, `Node.js`, and `Tailwind CSS`). It helps students across India discover verified Previous Year Question Papers (PYQs), subject notes, books & e-books, official syllabi, question banks, and university examination updates in one centralized place.

---

## Key Features

- **5-Step Visual Academic Drill-Down**: Explore any university seamlessly through **Course → Branch → Semester → Subject → Study Resources**.
- **100% Free & Student-First**: Zero ads, zero paid subscriptions, and login-gated PDF downloads to protect storage while keeping browsing open to everyone.
- **University Updates & Official Notices**: Track verified circulars, exam schedules, timetables, results, and syllabus updates by university, category, branch, and date.
- **Personal Student Library**: Bookmark resources, view download history, and receive notifications.
- **Super Admin Panel**: Manage universities, dynamic academic structures (courses, branches, semesters/years, subjects), resource uploads, bulk imports, notices, CMS pages, and analytics.
- **Responsive Design**: Tailored layouts for desktop, tablet, and mobile devices.

---

## Tech Stack

- **Frontend**: React 18, Vite, React Router, Tailwind CSS, Lucide Icons, Axios
- **Backend**: Node.js, Express.js, Mongoose (MongoDB), JWT Authentication (Access + Refresh Cookies), Multer, Helmet, Express Rate Limit

---

## Documentation

- [Technical Architecture](docs/architecture.md)
- [Database Schema](docs/database-schema.md)
- [REST API Documentation](docs/api-documentation.md)
- [Deployment & Monitoring](docs/deployment-monitoring.md)

---

## Quick Start

### 1. Backend Setup

```bash
cd backend
cp .env.example .env
# Configure MONGO_URI, JWT secrets, and SUPER_ADMIN_* in .env
# (or leave MONGO_URI empty in development to use in-memory MongoDB if configured)
npm install
npm run seed:admin
npm run seed:sample   # Optional: seeds sample universities & academic structures
npm run dev
```

### 2. Frontend Setup

```bash
cd frontend
cp .env.example .env
# Configure VITE_API_URL (default: http://localhost:5000/api/v1)
npm install
npm run dev
```

### 3. Production Build & Tests

```bash
# Run backend tests
cd backend && npm test

# Build frontend for production
cd frontend && npm run build
```
