# Shelf – REST API Documentation (Phase 1)

Base URL: `/api/v1`

## Health
- `GET /health` — Server & DB connectivity status.

## Authentication (`/auth`)
- `POST /auth/register` — Student registration (`name`, `email`, `password`, `confirmPassword`). Always assigns `role: "student"`.
- `POST /auth/login` — Student login (`email`, `password`).
- `POST /auth/google` — Google OAuth login (`idToken`). Server-side verification.
- `POST /auth/admin/login` — Super Admin login (`email`, `password`). Rejects non-admin users.
- `POST /auth/refresh` — Refresh access token using refresh token.
- `POST /auth/logout` — Clear refresh session.
- `GET /auth/me` — Get current authenticated user profile (protected).
- `POST /auth/forgot-password` — Request password reset token.
- `POST /auth/reset-password` — Reset password with token.
- `POST /auth/verify-email` — Verify email with token.

## Public University & Academic Discovery (`/universities`)
- `GET /universities` — List active universities (supports `search`, `state`, `status`, pagination).
- `GET /universities/:idOrSlug` — Get active university details + academic structure config.
- `GET /universities/:id/structure` — Get full active academic tree (faculties, courses, branches, periods).
- `GET /universities/:id/courses` — List active courses for a university.
- `GET /universities/:id/courses/:courseId/branches` — List active branches for a course.
- `GET /universities/:id/periods` — List active academic periods (optional `?courseId=`).
- `GET /universities/:id/subjects` — List active subjects (filters: `courseId`, `branchId`, `academicPeriodId`, `search`).

## Super Admin – University & Academic Management (`/admin`)
All `/admin/*` routes require `authenticate` + `authorize('super_admin')`.

- `GET /admin/stats` — Real database counts (universities, courses, branches, subjects, students, recent audit logs).
- `GET /admin/audit-logs` — Paginated admin activity audit logs.
- `GET /admin/universities` — List all universities (including inactive).
- `POST /admin/universities` — Create university (+ default/custom academic structure).
- `PATCH /admin/universities/:id` — Update university.
- `DELETE /admin/universities/:id` — Soft-deactivate or delete university (with integrity checks).
- `PUT /admin/universities/:id/structure` — Configure university academic structure.
- `POST /admin/faculties` | `PATCH /admin/faculties/:id` | `DELETE /admin/faculties/:id`
- `POST /admin/courses` | `PATCH /admin/courses/:id` | `DELETE /admin/courses/:id`
- `POST /admin/branches` | `PATCH /admin/branches/:id` | `DELETE /admin/branches/:id`
- `POST /admin/periods` | `PATCH /admin/periods/:id` | `DELETE /admin/periods/:id`
- `POST /admin/subjects` | `PATCH /admin/subjects/:id` | `DELETE /admin/subjects/:id`

## Resources (Phase 2)
### Public / Authenticated (`/resources`)
- `GET /resources/categories` — List active resource categories (9 primary + custom).
- `GET /resources` — List published resource metadata (never exposes `fileKey` or `sourceUrl`).
- `GET /resources/:id` — Get single published resource metadata.
- `GET /resources/:id/access` — **[Protected]** Get stream URL or external source URL (requires JWT).
- `GET /resources/:id/file` — **[Protected]** Stream stored PDF/document (inline preview or `?download=1`).

### Super Admin (`/admin/resources`)
- `GET /admin/resources` — List all resources (draft, published, archived).
- `POST /admin/resources/categories` — Add custom resource category.
- `POST /admin/resources/direct` — Direct multipart upload (supports multiple files & cover image).
- `POST /admin/resources/external` — Attach external/official URL resource.
- `GET /admin/resources/bulk-template` — Download CSV metadata template.
- `POST /admin/resources/bulk-preview` — Validate CSV + files before import.
- `POST /admin/resources/bulk-import` — Execute bulk import and create `ImportJob`.
- `PATCH /admin/resources/:id` — Update resource metadata.
- `PUT /admin/resources/:id/file` — Replace stored document file.
- `PATCH /admin/resources/:id/verification` — Update verification (`verified`, `pending`, `unverified`, `outdated`).
- `PATCH /admin/resources/:id/publication` — Update publication (`draft`, `published`, `archived`).
- `PATCH /admin/resources/bulk-status` — Bulk publish/draft/archive.
- `DELETE /admin/resources/:id` — Delete resource & stored file.
