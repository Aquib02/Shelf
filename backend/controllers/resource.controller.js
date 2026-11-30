import fs from 'fs';
import Resource from '../models/Resource.js';
import ResourceCategory from '../models/ResourceCategory.js';
import RecentlyViewed from '../models/RecentlyViewed.js';
import DownloadHistory from '../models/DownloadHistory.js';
import SearchHistory from '../models/SearchHistory.js';
import asyncHandler from '../utils/asyncHandler.js';
import ApiError from '../utils/ApiError.js';
import ApiResponse from '../utils/ApiResponse.js';
import { resolveSecureFilePath } from '../services/storage.service.js';
import { searchPublishedResources, getSearchSuggestions } from '../services/search.service.js';

export const searchResources = asyncHandler(async (req, res) => {
  const result = await searchPublishedResources(req.query);
  if (req.user && req.query.q?.trim()) {
    await SearchHistory.create({
      user: req.user._id,
      query: req.query.q.trim(),
      parsedFilters: result.parsedFilters,
    });
  }
  res.status(200).json(new ApiResponse(200, result));
});

export const suggestions = asyncHandler(async (req, res) => {
  const items = await getSearchSuggestions(req.query.q || '');
  res.status(200).json(new ApiResponse(200, { suggestions: items }));
});

export const listCategories = asyncHandler(async (_req, res) => {
  const categories = await ResourceCategory.find({ status: 'active' })
    .sort({ displayOrder: 1, name: 1 })
    .lean();
  res.status(200).json(new ApiResponse(200, { categories }));
});

export const listPublishedResources = asyncHandler(async (req, res) => {
  const {
    universityId,
    courseId,
    branchId,
    academicPeriodId,
    subjectId,
    categorySlug,
    verificationStatus,
    search = '',
    sort = 'latest',
    page = 1,
    limit = 20,
  } = req.query;

  const query = { publicationStatus: 'published' };
  if (universityId) query.university = universityId;
  if (courseId) query.course = courseId;
  if (branchId) query.branch = branchId;
  if (academicPeriodId) query.academicPeriod = academicPeriodId;
  if (subjectId) query.subject = subjectId;
  if (categorySlug) query.categorySlug = categorySlug.toLowerCase();
  if (verificationStatus) query.verificationStatus = verificationStatus;

  if (search.trim()) {
    const regex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    query.$or = [{ title: regex }, { subjectCode: regex }, { author: regex }, { description: regex }];
  }

  const sortMap = {
    latest: { createdAt: -1 },
    popular: { downloadCount: -1, createdAt: -1 },
    title: { title: 1 },
  };

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(100, Math.max(1, Number(limit) || 20));
  const skip = (pageNum - 1) * limitNum;

  const [resources, total] = await Promise.all([
    Resource.find(query)
      .select('-fileKey -sourceUrl')
      .populate('university', 'name shortName slug')
      .populate('course', 'name shortName code')
      .populate('branch', 'name shortName code')
      .populate('academicPeriod', 'name periodNumber')
      .populate('subject', 'name code')
      .populate('category', 'name slug')
      .sort(sortMap[sort] || sortMap.latest)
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

export const getResourceMetadata = asyncHandler(async (req, res) => {
  const resource = await Resource.findOne({ _id: req.params.id, publicationStatus: 'published' })
    .select('-fileKey -sourceUrl')
    .populate('university', 'name shortName slug')
    .populate('course', 'name shortName code')
    .populate('branch', 'name shortName code')
    .populate('academicPeriod', 'name periodNumber')
    .populate('subject', 'name code')
    .populate('category', 'name slug')
    .lean();

  if (!resource) {
    throw new ApiError(404, 'Resource not found.');
  }

  res.status(200).json(new ApiResponse(200, { resource }));
});

export const accessResource = asyncHandler(async (req, res) => {
  const query =
    req.user.role === 'super_admin'
      ? { _id: req.params.id }
      : { _id: req.params.id, publicationStatus: 'published' };

  const resource = await Resource.findOne(query)
    .select('+fileKey')
    .populate('university', 'name shortName')
    .populate('subject', 'name code')
    .populate('category', 'name slug');

  if (!resource) {
    throw new ApiError(404, 'Resource not found or not published.');
  }

  await RecentlyViewed.findOneAndUpdate(
    { user: req.user._id, resource: resource._id },
    { user: req.user._id, resource: resource._id, viewedAt: new Date() },
    { upsert: true }
  );

  if (req.query.download === '1') {
    resource.downloadCount += 1;
    await resource.save();
    await DownloadHistory.create({ user: req.user._id, resource: resource._id });
  }

  if (resource.uploadMethod === 'external_url' || resource.storageProvider === 'external') {
    return res.status(200).json(
      new ApiResponse(200, {
        accessType: 'external_url',
        sourceUrl: resource.sourceUrl,
        isOfficialSource: resource.isOfficialSource,
        verificationStatus: resource.verificationStatus,
      })
    );
  }

  return res.status(200).json(
    new ApiResponse(200, {
      accessType: 'file',
      streamUrl: `/api/v1/resources/${resource._id}/file`,
      fileFormat: resource.fileFormat,
      fileSize: resource.fileSize,
      originalFileName: resource.originalFileName,
      verificationStatus: resource.verificationStatus,
    })
  );
});

export const streamResourceFile = asyncHandler(async (req, res) => {
  const query =
    req.user.role === 'super_admin'
      ? { _id: req.params.id }
      : { _id: req.params.id, publicationStatus: 'published' };

  const resource = await Resource.findOne(query).select('+fileKey');
  if (!resource || !resource.fileKey) {
    throw new ApiError(404, 'Stored document not found.');
  }

  const filePath = resolveSecureFilePath(resource.fileKey);
  if (!fs.existsSync(filePath)) {
    throw new ApiError(404, 'Document file is missing from storage.');
  }

  const isDownload = req.query.download === '1';
  if (isDownload) {
    resource.downloadCount += 1;
    await resource.save();
    await DownloadHistory.create({ user: req.user._id, resource: resource._id });
  }

  const disposition = isDownload ? 'attachment' : 'inline';
  const filename = encodeURIComponent(resource.originalFileName || `${resource.title}.${resource.fileFormat}`);
  res.setHeader('Content-Type', resource.mimeType || 'application/pdf');
  res.setHeader('Content-Disposition', `${disposition}; filename="${filename}"`);
  res.setHeader('Cache-Control', 'private, no-store');

  fs.createReadStream(filePath).pipe(res);
});
