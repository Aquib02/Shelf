import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

const SECURE_STORAGE_DIR = path.resolve(process.cwd(), 'secure_storage');
fs.mkdirSync(SECURE_STORAGE_DIR, { recursive: true });

export function getStorageProvider() {
  if (process.env.AWS_S3_BUCKET && process.env.AWS_ACCESS_KEY_ID) {
    return 's3';
  }
  if (process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY) {
    return 'cloudinary';
  }
  return 'local_secure';
}

export async function saveUploadedFile(tempFile) {
  const ext = path.extname(tempFile.originalname).toLowerCase();
  const key = `${crypto.randomUUID()}${ext}`;
  const targetPath = path.join(SECURE_STORAGE_DIR, key);

  await fs.promises.rename(tempFile.path, targetPath);

  return {
    storageProvider: 'local_secure',
    fileKey: key,
    fileFormat: ext.replace('.', '') || 'pdf',
    mimeType: tempFile.mimetype,
    fileSize: tempFile.size,
    originalFileName: tempFile.originalname,
  };
}

export async function deleteStoredFile(fileKey) {
  if (!fileKey) return;
  const safeKey = path.basename(fileKey);
  const fullPath = path.join(SECURE_STORAGE_DIR, safeKey);
  try {
    await fs.promises.unlink(fullPath);
  } catch (err) {
    if (err.code !== 'ENOENT') {
      console.error('[Storage] Failed to delete file:', err.message);
    }
  }
}

export function resolveSecureFilePath(fileKey) {
  const safeKey = path.basename(fileKey);
  return path.join(SECURE_STORAGE_DIR, safeKey);
}

export function cleanupTempFiles(files = []) {
  for (const f of files) {
    if (f?.path) {
      fs.promises.unlink(f.path).catch(() => {});
    }
  }
}
