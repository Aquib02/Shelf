import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import multer from 'multer';
import ApiError from '../utils/ApiError.js';

const TEMP_UPLOAD_DIR = path.resolve(process.cwd(), 'uploads');
fs.mkdirSync(TEMP_UPLOAD_DIR, { recursive: true });

const ALLOWED_DOC_MIMES = new Set([
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-powerpoint',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
]);

const ALLOWED_IMAGE_MIMES = new Set(['image/png', 'image/jpeg', 'image/webp']);
const ALLOWED_CSV_MIMES = new Set(['text/csv', 'application/vnd.ms-excel', 'text/plain']);
const ALLOWED_EXCEL_MIMES = new Set([
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.ms-excel',
  'text/csv',
  'text/plain',
  'application/octet-stream',
]);

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, TEMP_UPLOAD_DIR),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const safeName = `${Date.now()}-${crypto.randomBytes(8).toString('hex')}${ext}`;
    cb(null, safeName);
  },
});

function fileFilter(_req, file, cb) {
  if (file.fieldname === 'coverImage') {
    if (!ALLOWED_IMAGE_MIMES.has(file.mimetype)) {
      return cb(new ApiError(400, 'Cover image must be PNG, JPEG, or WebP.'));
    }
    return cb(null, true);
  }

  if (file.fieldname === 'metadataCsv') {
    const ext = path.extname(file.originalname).toLowerCase();
    if (!ALLOWED_CSV_MIMES.has(file.mimetype) && ext !== '.csv') {
      return cb(new ApiError(400, 'Metadata file must be a valid .csv file.'));
    }
    return cb(null, true);
  }

  if (file.fieldname === 'spreadsheet') {
    const ext = path.extname(file.originalname).toLowerCase();
    if (!ALLOWED_EXCEL_MIMES.has(file.mimetype) && !['.xlsx', '.xls', '.csv'].includes(ext)) {
      return cb(new ApiError(400, 'File must be a valid Excel (.xlsx, .xls) or .csv file.'));
    }
    return cb(null, true);
  }

  if (!ALLOWED_DOC_MIMES.has(file.mimetype)) {
    return cb(new ApiError(400, 'Only PDF, DOC, DOCX, PPT, and PPTX documents are permitted.'));
  }
  return cb(null, true);
}

export const uploadMiddleware = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 25 * 1024 * 1024, // 25 MB max per file
    files: 51,
  },
});
