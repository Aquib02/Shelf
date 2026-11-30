import { z } from 'zod';

const verificationEnum = z.enum(['verified', 'pending', 'unverified', 'outdated']);
const publicationEnum = z.enum(['draft', 'published', 'archived']);

export const createDirectResourceSchema = z.object({
  title: z.string().trim().min(2, 'Resource title is required').max(250),
  description: z.string().trim().max(3000).optional().default(''),
  university: z.string().min(1, 'University is required'),
  course: z.string().min(1, 'Course is required'),
  branch: z.string().optional().nullable(),
  academicPeriod: z.string().optional().nullable(),
  subject: z.string().optional().nullable(),
  subjectCode: z.string().trim().max(40).optional().default(''),
  category: z.string().min(1, 'Resource category is required'),
  examYear: z
    .union([z.coerce.number().int().min(1990).max(2100), z.literal('')])
    .optional()
    .transform((v) => (v === '' ? null : v)),
  author: z.string().trim().max(150).optional().default(''),
  language: z.string().trim().max(50).optional().default('English'),
  publicationStatus: publicationEnum.optional().default('draft'),
  verificationStatus: verificationEnum.optional().default('pending'),
});

export const createExternalResourceSchema = createDirectResourceSchema.extend({
  sourceUrl: z
    .string()
    .trim()
    .url('Please provide a valid http(s) URL')
    .refine((u) => /^https?:\/\//i.test(u), 'URL must start with http:// or https://'),
  isOfficialSource: z.boolean().optional().default(false),
  fileFormat: z.string().trim().max(20).optional().default('url'),
});

export const updateResourceSchema = createDirectResourceSchema.partial().extend({
  sourceUrl: z
    .string()
    .trim()
    .refine((u) => u === '' || /^https?:\/\/.+/i.test(u), 'URL must start with http:// or https://')
    .optional(),
  isOfficialSource: z.boolean().optional(),
});

export const updateVerificationSchema = z.object({
  verificationStatus: verificationEnum,
});

export const updatePublicationSchema = z.object({
  publicationStatus: publicationEnum,
});

export const bulkPublicationSchema = z.object({
  resourceIds: z.array(z.string().min(1)).min(1, 'Select at least one resource'),
  publicationStatus: publicationEnum,
});

export const createCategorySchema = z.object({
  name: z.string().trim().min(2).max(100),
  description: z.string().trim().max(500).optional().default(''),
  displayOrder: z.coerce.number().int().min(1).max(999).optional().default(100),
});
