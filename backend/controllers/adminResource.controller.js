import fs from 'fs';
import Resource from '../models/Resource.js';
import ResourceCategory from '../models/ResourceCategory.js';
import University from '../models/University.js';
import Course from '../models/Course.js';
import Branch from '../models/Branch.js';
import AcademicPeriod from '../models/AcademicPeriod.js';
import Subject from '../models/Subject.js';
import ImportJob from '../models/ImportJob.js';
import asyncHandler from '../utils/asyncHandler.js';
import ApiError from '../utils/ApiError.js';
import ApiResponse from '../utils/ApiResponse.js';
import slugify from '../utils/slugify.js';
import { parseCsv } from '../utils/csvParser.js';
import { saveUploadedFile, deleteStoredFile, cleanupTempFiles } from '../services/storage.service.js';
import { recordAuditLog } from '../services/audit.service.js';

export const createCategory = asyncHandler(async (req, res) => {
  const slug = slugify(req.body.name);
  const category = await ResourceCategory.create({
    ...req.body,
    slug,
    isSystemDefault: false,
  });

  await recordAuditLog({
    req,
    action: 'CREATE_RESOURCE_CATEGORY',
    targetModel: 'ResourceCategory',
    targetId: category._id,
    details: { name: category.name },
  });

  res.status(201).json(new ApiResponse(201, { category }, 'Resource category created'));
});

export const adminListResources = asyncHandler(async (req, res) => {
  const {
    universityId,
    courseId,
    categorySlug,
    publicationStatus,
    verificationStatus,
    search = '',
    page = 1,
    limit = 25,
  } = req.query;

  const query = {};
  if (universityId) query.university = universityId;
  if (courseId) query.course = courseId;
  if (categorySlug) query.categorySlug = categorySlug.toLowerCase();
  if (publicationStatus) query.publicationStatus = publicationStatus;
  if (verificationStatus) query.verificationStatus = verificationStatus;
  if (search.trim()) {
    const regex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    query.$or = [{ title: regex }, { subjectCode: regex }, { author: regex }];
  }

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(100, Math.max(1, Number(limit) || 25));
  const skip = (pageNum - 1) * limitNum;

  const [resources, total] = await Promise.all([
    Resource.find(query)
      .populate('university', 'name shortName')
      .populate('course', 'name shortName code')
      .populate('branch', 'name shortName')
      .populate('academicPeriod', 'name')
      .populate('subject', 'name code')
      .populate('category', 'name slug')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum)
      .lean(),
    Resource.countDocuments(query),
  ]);

  res.status(200).json(
    new ApiResponse(200, {
      resources,
      pagination: { page: pageNum, limit: limitNum, total, totalPages: Math.ceil(total / limitNum) },
    })
  );
});

async function resolveCategoryAndRefs(body) {
  const [uni, course, category] = await Promise.all([
    University.findById(body.university),
    Course.findOne({ _id: body.course, university: body.university }),
    ResourceCategory.findById(body.category),
  ]);

  if (!uni) throw new ApiError(404, 'University not found.');
  if (!course) throw new ApiError(404, 'Course not found for this university.');
  if (!category) throw new ApiError(404, 'Resource category not found.');

  let subjectCode = body.subjectCode || '';
  if (body.subject && !subjectCode) {
    const sub = await Subject.findById(body.subject).lean();
    if (sub) subjectCode = sub.code;
  }

  return { uni, course, category, subjectCode };
}

export const createDirectResource = asyncHandler(async (req, res) => {
  const files = req.files?.files || [];
  const coverFiles = req.files?.coverImage || [];

  try {
    if (files.length === 0) {
      throw new ApiError(400, 'Please upload at least one document file.');
    }

    const { category, subjectCode } = await resolveCategoryAndRefs(req.body);
    let coverMeta = null;
    if (coverFiles[0]) {
      coverMeta = await saveUploadedFile(coverFiles[0]);
    }

    const created = [];
    for (let idx = 0; idx < files.length; idx += 1) {
      const stored = await saveUploadedFile(files[idx]);
      const title =
        files.length === 1
          ? req.body.title
          : `${req.body.title} (${files[idx].originalname.replace(/\.[^/.]+$/, '')})`;

      const resource = await Resource.create({
        title,
        description: req.body.description || '',
        university: req.body.university,
        course: req.body.course,
        branch: req.body.branch || null,
        academicPeriod: req.body.academicPeriod || null,
        subject: req.body.subject || null,
        subjectCode,
        category: category._id,
        categorySlug: category.slug,
        examYear: req.body.examYear || null,
        author: req.body.author || '',
        language: req.body.language || 'English',
        uploadMethod: 'direct',
        ...stored,
        coverImageUrl: coverMeta?.fileKey || '',
        verificationStatus: req.body.verificationStatus || 'pending',
        publicationStatus: req.body.publicationStatus || 'draft',
        uploadedBy: req.user._id,
        verifiedBy: req.body.verificationStatus === 'verified' ? req.user._id : null,
        verifiedAt: req.body.verificationStatus === 'verified' ? new Date() : null,
        publishedAt: req.body.publicationStatus === 'published' ? new Date() : null,
      });
      created.push(resource);
    }

    await recordAuditLog({
      req,
      action: 'CREATE_RESOURCE_DIRECT',
      targetModel: 'Resource',
      targetId: created[0]._id,
      details: { count: created.length, title: req.body.title },
    });

    res.status(201).json(
      new ApiResponse(201, { resources: created, resource: created[0] }, 'Resource uploaded successfully')
    );
  } catch (err) {
    cleanupTempFiles([...files, ...coverFiles]);
    throw err;
  }
});

export const createExternalResource = asyncHandler(async (req, res) => {
  const { category, subjectCode } = await resolveCategoryAndRefs(req.body);

  const resource = await Resource.create({
    ...req.body,
    branch: req.body.branch || null,
    academicPeriod: req.body.academicPeriod || null,
    subject: req.body.subject || null,
    subjectCode,
    category: category._id,
    categorySlug: category.slug,
    uploadMethod: 'external_url',
    storageProvider: 'external',
    fileFormat: req.body.fileFormat || 'url',
    uploadedBy: req.user._id,
    verifiedBy: req.body.verificationStatus === 'verified' ? req.user._id : null,
    verifiedAt: req.body.verificationStatus === 'verified' ? new Date() : null,
    publishedAt: req.body.publicationStatus === 'published' ? new Date() : null,
  });

  await recordAuditLog({
    req,
    action: 'CREATE_RESOURCE_EXTERNAL',
    targetModel: 'Resource',
    targetId: resource._id,
    details: { title: resource.title, isOfficialSource: resource.isOfficialSource },
  });

  res.status(201).json(new ApiResponse(201, { resource }, 'External resource added successfully'));
});

export const updateResource = asyncHandler(async (req, res) => {
  const resource = await Resource.findById(req.params.id);
  if (!resource) throw new ApiError(404, 'Resource not found.');

  const updates = { ...req.body };
  if (updates.category) {
    const cat = await ResourceCategory.findById(updates.category);
    if (!cat) throw new ApiError(404, 'Resource category not found.');
    updates.categorySlug = cat.slug;
  }

  if (updates.publicationStatus === 'published' && !resource.publishedAt) {
    updates.publishedAt = new Date();
  }

  Object.assign(resource, updates);
  await resource.save();

  await recordAuditLog({
    req,
    action: 'UPDATE_RESOURCE',
    targetModel: 'Resource',
    targetId: resource._id,
    details: { title: resource.title },
  });

  res.status(200).json(new ApiResponse(200, { resource }, 'Resource updated'));
});

export const replaceResourceFile = asyncHandler(async (req, res) => {
  const file = req.file;
  if (!file) throw new ApiError(400, 'Replacement file is required.');

  try {
    const resource = await Resource.findById(req.params.id).select('+fileKey');
    if (!resource) throw new ApiError(404, 'Resource not found.');

    const oldKey = resource.fileKey;
    const stored = await saveUploadedFile(file);
    Object.assign(resource, stored, { uploadMethod: 'direct' });
    await resource.save();

    if (oldKey) await deleteStoredFile(oldKey);

    await recordAuditLog({
      req,
      action: 'REPLACE_RESOURCE_FILE',
      targetModel: 'Resource',
      targetId: resource._id,
      details: { originalFileName: stored.originalFileName },
    });

    res.status(200).json(new ApiResponse(200, { resource }, 'Resource file replaced'));
  } catch (err) {
    cleanupTempFiles([file]);
    throw err;
  }
});

export const updateVerificationStatus = asyncHandler(async (req, res) => {
  const resource = await Resource.findById(req.params.id);
  if (!resource) throw new ApiError(404, 'Resource not found.');

  resource.verificationStatus = req.body.verificationStatus;
  if (req.body.verificationStatus === 'verified') {
    resource.verifiedBy = req.user._id;
    resource.verifiedAt = new Date();
  }
  await resource.save();

  await recordAuditLog({
    req,
    action: 'UPDATE_VERIFICATION_STATUS',
    targetModel: 'Resource',
    targetId: resource._id,
    details: { verificationStatus: resource.verificationStatus },
  });

  res.status(200).json(new ApiResponse(200, { resource }, 'Verification status updated'));
});

export const updatePublicationStatus = asyncHandler(async (req, res) => {
  const resource = await Resource.findById(req.params.id);
  if (!resource) throw new ApiError(404, 'Resource not found.');

  resource.publicationStatus = req.body.publicationStatus;
  if (req.body.publicationStatus === 'published') {
    resource.publishedAt = new Date();
  }
  await resource.save();

  await recordAuditLog({
    req,
    action: 'UPDATE_PUBLICATION_STATUS',
    targetModel: 'Resource',
    targetId: resource._id,
    details: { publicationStatus: resource.publicationStatus },
  });

  res.status(200).json(new ApiResponse(200, { resource }, 'Publication status updated'));
});

export const bulkUpdatePublicationStatus = asyncHandler(async (req, res) => {
  const { resourceIds, publicationStatus } = req.body;
  const update = { publicationStatus };
  if (publicationStatus === 'published') update.publishedAt = new Date();

  const result = await Resource.updateMany({ _id: { $in: resourceIds } }, { $set: update });

  await recordAuditLog({
    req,
    action: 'BULK_PUBLICATION_UPDATE',
    targetModel: 'Resource',
    details: { count: result.modifiedCount, publicationStatus },
  });

  res.status(200).json(
    new ApiResponse(200, { modifiedCount: result.modifiedCount }, 'Bulk publication status updated')
  );
});

export const deleteResource = asyncHandler(async (req, res) => {
  const resource = await Resource.findById(req.params.id).select('+fileKey');
  if (!resource) throw new ApiError(404, 'Resource not found.');

  if (resource.fileKey) {
    await deleteStoredFile(resource.fileKey);
  }
  await resource.deleteOne();

  await recordAuditLog({
    req,
    action: 'DELETE_RESOURCE',
    targetModel: 'Resource',
    targetId: req.params.id,
    details: { title: resource.title },
  });

  res.status(200).json(new ApiResponse(200, null, 'Resource deleted'));
});

export const downloadBulkCsvTemplate = asyncHandler(async (_req, res) => {
  const csv = [
    'filename,title,universityCode,courseCode,branchCode,periodNumber,subjectCode,categorySlug,examYear,author,language,description',
    'dbms-2024.pdf,AKTU B.Tech CSE DBMS PYQ 2024,AKTU,BTECH,CSE,5,BCS501,pyqs,2024,,English,2024 End Semester Paper',
  ].join('\n');

  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', 'attachment; filename="shelf-bulk-template.csv"');
  res.status(200).send(csv);
});

async function validateBulkRows(rows, uploadedFiles = []) {
  const fileMap = new Map(uploadedFiles.map((f) => [f.originalname.toLowerCase(), f]));
  const [universities, categories] = await Promise.all([
    University.find().lean(),
    ResourceCategory.find().lean(),
  ]);

  const uniByCode = new Map(universities.map((u) => [u.code.toUpperCase(), u]));
  const catBySlug = new Map(categories.map((c) => [c.slug.toLowerCase(), c]));

  const previewRows = [];
  for (const row of rows) {
    const errors = [];
    const filename = (row.filename || '').trim();
    const title = (row.title || '').trim();
    const universityCode = (row.universityCode || '').trim().toUpperCase();
    const courseCode = (row.courseCode || '').trim().toUpperCase();
    const branchCode = (row.branchCode || '').trim().toUpperCase();
    const subjectCode = (row.subjectCode || '').trim().toUpperCase();
    const categorySlug = (row.categorySlug || '').trim().toLowerCase();

    if (!title) errors.push('Missing title');
    if (!filename) errors.push('Missing filename');
    const matchedFile = filename ? fileMap.get(filename.toLowerCase()) : null;
    if (filename && !matchedFile) errors.push(`File "${filename}" not found in selected upload files`);

    const uni = uniByCode.get(universityCode);
    if (!uni) errors.push(`Unknown universityCode "${universityCode}"`);

    const cat = catBySlug.get(categorySlug);
    if (!cat) errors.push(`Unknown categorySlug "${categorySlug}"`);

    let course = null;
    let branch = null;
    let period = null;
    let subject = null;

    if (uni) {
      course = await Course.findOne({ university: uni._id, code: courseCode }).lean();
      if (!course) errors.push(`Unknown courseCode "${courseCode}" for ${universityCode}`);

      if (course && branchCode) {
        branch = await Branch.findOne({ university: uni._id, course: course._id, code: branchCode }).lean();
        if (!branch) errors.push(`Unknown branchCode "${branchCode}" for ${courseCode}`);
      }

      if (row.periodNumber) {
        period = await AcademicPeriod.findOne({
          university: uni._id,
          periodNumber: Number(row.periodNumber),
        }).lean();
      }

      if (course && subjectCode) {
        subject = await Subject.findOne({
          university: uni._id,
          course: course._id,
          code: subjectCode,
        }).lean();
      }

      if (title && course) {
        const dup = await Resource.findOne({
          title,
          university: uni._id,
          course: course._id,
        }).lean();
        if (dup) errors.push('Duplicate resource title for this university & course');
      }
    }

    previewRows.push({
      rowNumber: row._rowNumber,
      filename,
      title,
      universityCode,
      courseCode,
      categorySlug,
      matchedFile: Boolean(matchedFile),
      valid: errors.length === 0,
      errors,
      resolved: {
        universityId: uni?._id || null,
        courseId: course?._id || null,
        branchId: branch?._id || null,
        academicPeriodId: period?._id || null,
        subjectId: subject?._id || null,
        subjectCode,
        categoryId: cat?._id || null,
        categorySlug: cat?.slug || '',
      },
      raw: row,
      fileObj: matchedFile || null,
    });
  }

  return previewRows;
}

export const previewBulkImport = asyncHandler(async (req, res) => {
  const csvFile = req.files?.metadataCsv?.[0];
  const docFiles = req.files?.files || [];

  try {
    if (!csvFile) throw new ApiError(400, 'Metadata CSV file is required.');
    const csvContent = await fs.promises.readFile(csvFile.path, 'utf8');
    const rows = parseCsv(csvContent);
    if (rows.length === 0) throw new ApiError(400, 'CSV file contains no data rows.');

    const preview = await validateBulkRows(rows, docFiles);
    const validCount = preview.filter((r) => r.valid).length;

    res.status(200).json(
      new ApiResponse(200, {
        totalRows: preview.length,
        validCount,
        invalidCount: preview.length - validCount,
        rows: preview.map(({ fileObj, ...rest }) => rest),
      })
    );
  } finally {
    cleanupTempFiles([...(csvFile ? [csvFile] : []), ...docFiles]);
  }
});

export const executeBulkImport = asyncHandler(async (req, res) => {
  const csvFile = req.files?.metadataCsv?.[0];
  const docFiles = req.files?.files || [];
  const publicationMode = req.body.publicationStatus === 'published' ? 'published' : 'draft';

  try {
    if (!csvFile) throw new ApiError(400, 'Metadata CSV file is required.');
    const csvContent = await fs.promises.readFile(csvFile.path, 'utf8');
    const rows = parseCsv(csvContent);
    const evaluated = await validateBulkRows(rows, docFiles);

    const errors = [];
    let successCount = 0;

    for (const item of evaluated) {
      if (!item.valid || !item.fileObj) {
        errors.push({
          row: item.rowNumber,
          identifier: item.filename || item.title,
          message: item.errors.join('; '),
        });
        continue;
      }

      const stored = await saveUploadedFile(item.fileObj);
      await Resource.create({
        title: item.title,
        description: item.raw.description || '',
        university: item.resolved.universityId,
        course: item.resolved.courseId,
        branch: item.resolved.branchId,
        academicPeriod: item.resolved.academicPeriodId,
        subject: item.resolved.subjectId,
        subjectCode: item.resolved.subjectCode,
        category: item.resolved.categoryId,
        categorySlug: item.resolved.categorySlug,
        examYear: item.raw.examYear ? Number(item.raw.examYear) : null,
        author: item.raw.author || '',
        language: item.raw.language || 'English',
        uploadMethod: 'bulk',
        ...stored,
        verificationStatus: 'pending',
        publicationStatus: publicationMode,
        uploadedBy: req.user._id,
        publishedAt: publicationMode === 'published' ? new Date() : null,
      });
      successCount += 1;
    }

    const failedCount = evaluated.length - successCount;
    const job = await ImportJob.create({
      jobType: 'resources_bulk',
      performedBy: req.user._id,
      totalRows: evaluated.length,
      successCount,
      failedCount,
      publicationMode,
      errors,
      status: failedCount === 0 ? 'completed' : successCount > 0 ? 'partial' : 'failed',
    });

    await recordAuditLog({
      req,
      action: 'BULK_IMPORT_RESOURCES',
      targetModel: 'ImportJob',
      targetId: job._id,
      details: { totalRows: evaluated.length, successCount, failedCount, publicationMode },
    });

    res.status(201).json(new ApiResponse(201, { job }, 'Bulk import processed'));
  } finally {
    cleanupTempFiles([...(csvFile ? [csvFile] : []), ...docFiles]);
  }
});
