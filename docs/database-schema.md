# Shelf – Database Schema & Relationships (Phase 1)

## Entity Relationship Diagram

```mermaid
erDiagram
    User ||--o{ AuditLog : "performs (admin)"
    University ||--o| AcademicStructure : "configures"
    University ||--o{ Faculty : "has (optional)"
    University ||--o{ Course : "offers"
    Faculty ||--o{ Course : "contains (optional)"
    Course ||--o{ Branch : "has (optional)"
    University ||--o{ AcademicPeriod : "defines"
    Course ||--o{ AcademicPeriod : "scopes (optional)"
    University ||--o{ Subject : "owns"
    Course ||--o{ Subject : "includes"
    Branch ||--o{ Subject : "specializes (optional)"
    AcademicPeriod ||--o{ Subject : "schedules"
```

## Phase 1 Collections

1. **Users (`users`)**:
   - `name`, `email` (unique, lowercase), `passwordHash` (select: false), `role` (`student` | `super_admin`), `authProviders` (`['local', 'google']`), `googleId`, `isEmailVerified`, `emailVerificationToken`, `passwordResetToken`, `passwordResetExpires`, `isActive`, `lastLoginAt`.
2. **Universities (`universities`)**:
   - `name`, `shortName`, `code` (unique, uppercase), `slug` (unique), `logoUrl`, `country`, `state`, `city`, `officialWebsite`, `examinationPortal`, `description`, `status` (`active` | `inactive`), `createdBy`.
3. **AcademicStructures (`academicstructures`)**:
   - `university` (ObjectId ref `University`, unique), `systemType` (`semester` | `annual` | `trimester` | `year_based` | `custom`), `usesFaculties` (Boolean), `usesBranches` (Boolean), `periodLabel` (e.g., `"Semester"`, `"Year"`, `"Term"`), `levels` (ordered array of hierarchy level keys).
4. **Faculties (`faculties`)**:
   - `university`, `name`, `code`, `description`, `status`.
5. **Courses (`courses`)**:
   - `university`, `faculty` (optional), `name`, `shortName`, `code`, `degreeLevel` (`UG` | `PG` | `Diploma` | `Doctorate` | `Certificate` | `Other`), `durationValue`, `durationUnit` (`years` | `semesters` | `months`), `systemType`, `status`.
6. **Branches (`branches`)**:
   - `university`, `course`, `name`, `shortName`, `code`, `status`.
7. **AcademicPeriods (`academicperiods`)**:
   - `university`, `course` (optional), `name` (e.g., `"Semester 1"`), `periodNumber`, `periodType` (`semester` | `annual` | `trimester` | `year` | `custom`), `status`.
8. **Subjects (`subjects`)**:
   - `university`, `course`, `branch` (optional), `academicPeriod` (optional), `name`, `code`, `credits`, `description`, `status`.
9. **AuditLogs (`auditlogs`)**:
   - `actor` (ObjectId ref `User`), `actorEmail`, `action`, `targetModel`, `targetId`, `details`, `ipAddress`, `userAgent`, `createdAt`.
