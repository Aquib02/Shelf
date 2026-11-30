import { z } from 'zod';

const optionalUrl = z
  .string()
  .trim()
  .refine((val) => val === '' || /^https?:\/\/.+/.test(val), {
    message: 'Must be a valid http(s) URL',
  })
  .optional()
  .default('');

export const createUniversitySchema = z.object({
  name: z.string().trim().min(2, 'University name is required').max(200),
  shortName: z.string().trim().min(2, 'Short name is required').max(50),
  code: z.string().trim().min(2, 'University code is required').max(30).toUpperCase(),
  logoUrl: optionalUrl,
  country: z.string().trim().min(2).max(80).default('India'),
  state: z.string().trim().min(2, 'State is required').max(100),
  city: z.string().trim().min(2, 'City is required').max(100),
  officialWebsite: optionalUrl,
  examinationPortal: optionalUrl,
  description: z.string().trim().max(2000).optional().default(''),
  status: z.enum(['active', 'inactive']).optional().default('active'),
  structure: z
    .object({
      systemType: z.enum(['semester', 'annual', 'trimester', 'year_based', 'custom']).default('semester'),
      usesFaculties: z.boolean().default(false),
      usesBranches: z.boolean().default(true),
      periodLabel: z.string().trim().min(1).max(40).default('Semester'),
      levels: z.array(z.string().trim().min(1)).optional(),
      notes: z.string().trim().max(500).optional().default(''),
    })
    .optional(),
});

export const updateUniversitySchema = createUniversitySchema.partial();

export const upsertAcademicStructureSchema = z.object({
  systemType: z.enum(['semester', 'annual', 'trimester', 'year_based', 'custom']),
  usesFaculties: z.boolean().default(false),
  usesBranches: z.boolean().default(true),
  periodLabel: z.string().trim().min(1).max(40).default('Semester'),
  levels: z.array(z.string().trim().min(1)).min(1),
  notes: z.string().trim().max(500).optional().default(''),
});

export const createFacultySchema = z.object({
  university: z.string().min(1, 'University is required'),
  name: z.string().trim().min(2).max(150),
  code: z.string().trim().min(2).max(30).toUpperCase(),
  description: z.string().trim().max(500).optional().default(''),
  status: z.enum(['active', 'inactive']).optional().default('active'),
});

export const updateFacultySchema = createFacultySchema.partial();

export const createCourseSchema = z.object({
  university: z.string().min(1, 'University is required'),
  faculty: z.string().nullable().optional(),
  name: z.string().trim().min(2).max(150),
  shortName: z.string().trim().min(1).max(50),
  code: z.string().trim().min(1).max(30).toUpperCase(),
  degreeLevel: z.enum(['UG', 'PG', 'Diploma', 'Doctorate', 'Certificate', 'Other']).default('UG'),
  durationValue: z.coerce.number().int().min(1).max(20).default(4),
  durationUnit: z.enum(['years', 'semesters', 'trimesters', 'months']).default('years'),
  systemType: z.enum(['semester', 'annual', 'trimester', 'year_based', 'custom']).default('semester'),
  status: z.enum(['active', 'inactive']).optional().default('active'),
});

export const updateCourseSchema = createCourseSchema.partial();

export const createBranchSchema = z.object({
  university: z.string().min(1, 'University is required'),
  course: z.string().min(1, 'Course is required'),
  name: z.string().trim().min(2).max(150),
  shortName: z.string().trim().min(1).max(50),
  code: z.string().trim().min(1).max(30).toUpperCase(),
  status: z.enum(['active', 'inactive']).optional().default('active'),
});

export const updateBranchSchema = createBranchSchema.partial();

export const createPeriodSchema = z.object({
  university: z.string().min(1, 'University is required'),
  course: z.string().nullable().optional(),
  name: z.string().trim().min(1).max(80),
  periodNumber: z.coerce.number().int().min(1).max(30),
  periodType: z.enum(['semester', 'annual', 'trimester', 'year', 'custom']).default('semester'),
  status: z.enum(['active', 'inactive']).optional().default('active'),
});

export const updatePeriodSchema = createPeriodSchema.partial();

export const createSubjectSchema = z.object({
  university: z.string().min(1, 'University is required'),
  course: z.string().min(1, 'Course is required'),
  branch: z.string().nullable().optional(),
  academicPeriod: z.string().nullable().optional(),
  name: z.string().trim().min(2).max(200),
  code: z.string().trim().min(1).max(40).toUpperCase(),
  credits: z.coerce.number().min(0).max(30).default(4),
  description: z.string().trim().max(1000).optional().default(''),
  status: z.enum(['active', 'inactive']).optional().default('active'),
});

export const updateSubjectSchema = createSubjectSchema.partial();
