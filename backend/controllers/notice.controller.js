import Notice from '../models/Notice.js';
import SourceConfiguration from '../models/SourceConfiguration.js';
import University from '../models/University.js';
import asyncHandler from '../utils/asyncHandler.js';
import ApiError from '../utils/ApiError.js';
import ApiResponse from '../utils/ApiResponse.js';
import { discoverFromSource } from '../services/noticeDiscovery.service.js';
import { dispatchNotification } from '../services/notification.service.js';
import { recordAuditLog } from '../services/audit.service.js';

// Public
export const listPublishedNotices = asyncHandler(async (req, res) => {
  const { universityId, category, search = '', page = 1, limit = 20 } = req.query;
  const query = { publicationStatus: 'published' };

  if (universityId) query.university = universityId;
  if (category) query.category = category;
  if (search.trim()) {
    const regex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    query.$or = [{ title: regex }, { description: regex }];
  }

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(100, Math.max(1, Number(limit) || 20));
  const skip = (pageNum - 1) * limitNum;

  const [notices, total] = await Promise.all([
    Notice.find(query)
      .populate('university', 'name shortName slug')
      .populate('course', 'name shortName')
      .populate('academicPeriod', 'name')
      .sort({ publicationDate: -1, createdAt: -1 })
      .skip(skip)
      .limit(limitNum)
      .lean(),
    Notice.countDocuments(query),
  ]);

  res.status(200).json(
    new ApiResponse(200, {
      notices,
      pagination: { page: pageNum, limit: limitNum, total, totalPages: Math.ceil(total / limitNum) },
    })
  );
});

export const getNoticeById = asyncHandler(async (req, res) => {
  const notice = await Notice.findOne({ _id: req.params.id, publicationStatus: 'published' })
    .populate('university', 'name shortName slug')
    .populate('course', 'name shortName')
    .lean();
  if (!notice) throw new ApiError(404, 'Notice not found.');
  res.status(200).json(new ApiResponse(200, { notice }));
});

// Admin
export const adminListNotices = asyncHandler(async (req, res) => {
  const { universityId, category, verificationStatus, publicationStatus } = req.query;
  const query = {};
  if (universityId) query.university = universityId;
  if (category) query.category = category;
  if (verificationStatus) query.verificationStatus = verificationStatus;
  if (publicationStatus) query.publicationStatus = publicationStatus;

  const notices = await Notice.find(query)
    .populate('university', 'name shortName')
    .populate('course', 'name shortName')
    .sort({ createdAt: -1 })
    .lean();

  res.status(200).json(new ApiResponse(200, { notices }));
});

export const createManualNotice = asyncHandler(async (req, res) => {
  const uni = await University.findById(req.body.university);
  if (!uni) throw new ApiError(404, 'University not found.');

  const pubStatus = req.body.publicationStatus || 'published';
  const verStatus = req.body.verificationStatus || 'verified';

  const notice = await Notice.create({
    ...req.body,
    course: req.body.course || null,
    academicPeriod: req.body.academicPeriod || null,
    discoveryMethod: 'manual',
    verificationStatus: verStatus,
    publicationStatus: pubStatus,
    createdBy: req.user._id,
    verifiedBy: verStatus === 'verified' ? req.user._id : null,
    verifiedAt: verStatus === 'verified' ? new Date() : null,
    publishedAt: pubStatus === 'published' ? new Date() : null,
  });

  if (pubStatus === 'published') {
    await dispatchNotification({
      title: `${uni.shortName}: ${notice.title}`,
      message: notice.description || `New ${notice.category.replace(/_/g, ' ')} published.`,
      type: notice.category === 'timetable' ? 'timetable' : 'notice',
      universityId: uni._id,
      linkUrl: '/notices',
      createdBy: req.user._id,
    });
  }

  await recordAuditLog({
    req,
    action: 'CREATE_NOTICE',
    targetModel: 'Notice',
    targetId: notice._id,
    details: { title: notice.title, university: uni.shortName },
  });

  res.status(201).json(new ApiResponse(201, { notice }, 'Notice created'));
});

export const verifyAndPublishNotice = asyncHandler(async (req, res) => {
  const { verificationStatus = 'verified', publicationStatus = 'published', notify = true } = req.body;
  const notice = await Notice.findById(req.params.id).populate('university', 'shortName');
  if (!notice) throw new ApiError(404, 'Notice not found.');

  notice.verificationStatus = verificationStatus;
  notice.publicationStatus = publicationStatus;
  if (verificationStatus === 'verified') {
    notice.verifiedBy = req.user._id;
    notice.verifiedAt = new Date();
  }
  if (publicationStatus === 'published' && !notice.publishedAt) {
    notice.publishedAt = new Date();
  }
  await notice.save();

  if (publicationStatus === 'published' && notify) {
    await dispatchNotification({
      title: `${notice.university?.shortName || 'University'}: ${notice.title}`,
      message: notice.description || 'New verified notice published.',
      type: notice.category === 'timetable' ? 'timetable' : 'notice',
      universityId: notice.university?._id || null,
      linkUrl: '/notices',
      createdBy: req.user._id,
    });
  }

  await recordAuditLog({
    req,
    action: 'VERIFY_PUBLISH_NOTICE',
    targetModel: 'Notice',
    targetId: notice._id,
    details: { verificationStatus, publicationStatus },
  });

  res.status(200).json(new ApiResponse(200, { notice }, 'Notice updated'));
});

export const deleteNotice = asyncHandler(async (req, res) => {
  const notice = await Notice.findByIdAndDelete(req.params.id);
  if (!notice) throw new ApiError(404, 'Notice not found.');
  res.status(200).json(new ApiResponse(200, null, 'Notice deleted'));
});

// Official Source Configurations
export const listSources = asyncHandler(async (_req, res) => {
  const sources = await SourceConfiguration.find()
    .populate('university', 'name shortName')
    .sort({ createdAt: -1 })
    .lean();
  res.status(200).json(new ApiResponse(200, { sources }));
});

export const createSource = asyncHandler(async (req, res) => {
  const uni = await University.findById(req.body.university);
  if (!uni) throw new ApiError(404, 'University not found.');
  const source = await SourceConfiguration.create(req.body);
  res.status(201).json(new ApiResponse(201, { source }, 'Official notice source configured'));
});

export const toggleSource = asyncHandler(async (req, res) => {
  const source = await SourceConfiguration.findById(req.params.id);
  if (!source) throw new ApiError(404, 'Source configuration not found.');
  source.isEnabled = !source.isEnabled;
  await source.save();
  res.status(200).json(new ApiResponse(200, { source }, 'Source status toggled'));
});

export const runSourceCheck = asyncHandler(async (req, res) => {
  const filter = req.params.id ? { _id: req.params.id } : { isEnabled: true };
  const sources = await SourceConfiguration.find(filter);
  const results = [];
  for (const src of sources) {
    const r = await discoverFromSource(src);
    results.push({ sourceId: src._id, name: src.name, ...r });
  }
  res.status(200).json(new ApiResponse(200, { results }, 'Source check completed'));
});
