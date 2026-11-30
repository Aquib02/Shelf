import UpdateCategory from '../models/UpdateCategory.js';
import UniversitySource from '../models/UniversitySource.js';
import UniversityUpdate from '../models/UniversityUpdate.js';
import MonitoringConfig from '../models/MonitoringConfig.js';
import MonitoringLog from '../models/MonitoringLog.js';
import University from '../models/University.js';
import asyncHandler from '../utils/asyncHandler.js';
import ApiError from '../utils/ApiError.js';
import ApiResponse from '../utils/ApiResponse.js';
import slugify from '../utils/slugify.js';
import { monitorSingleSource } from '../services/universityMonitor.service.js';
import { executeMonitorCycle, startUniversityMonitorCron } from '../jobs/universityMonitorCron.js';
import { dispatchNotification } from '../services/notification.service.js';
import { recordAuditLog } from '../services/audit.service.js';

// ================= PUBLIC STUDENT ENDPOINTS =================

export const listPublicCategories = asyncHandler(async (_req, res) => {
  const categories = await UpdateCategory.find({ isActive: true }).sort({ displayOrder: 1 }).lean();
  res.status(200).json(new ApiResponse(200, { categories }));
});

export const listPublishedUpdates = asyncHandler(async (req, res) => {
  const {
    universityId,
    category,
    branch,
    semester,
    from,
    to,
    search = '',
    page = 1,
    limit = 20,
  } = req.query;

  const query = { status: 'published' };
  if (universityId) query.university = universityId;
  if (category) query.category = category.toLowerCase();
  if (branch) query.branch = new RegExp(branch.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
  if (semester) query.semester = new RegExp(semester.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');

  const andClauses = [];

  if (from || to) {
    const dateCond = {};
    if (from) dateCond.$gte = new Date(from);
    if (to) {
      const end = new Date(to);
      end.setHours(23, 59, 59, 999);
      dateCond.$lte = end;
    }
    andClauses.push({
      $or: [{ publishedDate: dateCond }, { publishedAt: dateCond }, { detectedAt: dateCond }],
    });
  }

  if (search.trim()) {
    const regex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    andClauses.push({
      $or: [{ title: regex }, { description: regex }, { aiSummary: regex }, { affectedCourse: regex }],
    });
  }

  if (andClauses.length > 0) {
    query.$and = andClauses;
  }

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(100, Math.max(1, Number(limit) || 20));
  const skip = (pageNum - 1) * limitNum;

  const [updates, total] = await Promise.all([
    UniversityUpdate.find(query)
      .populate('university', 'name shortName slug')
      .populate('previousVersionReference', 'title version detectedAt documentUrl')
      .sort({ publishedAt: -1, detectedAt: -1 })
      .skip(skip)
      .limit(limitNum)
      .lean(),
    UniversityUpdate.countDocuments(query),
  ]);

  res.status(200).json(
    new ApiResponse(200, {
      updates,
      pagination: { page: pageNum, limit: limitNum, total, totalPages: Math.ceil(total / limitNum) },
    })
  );
});

export const getPublishedUpdateById = asyncHandler(async (req, res) => {
  const update = await UniversityUpdate.findOne({ _id: req.params.id, status: 'published' })
    .populate('university', 'name shortName slug officialWebsite')
    .populate('previousVersionReference', 'title version detectedAt documentUrl')
    .lean();
  if (!update) throw new ApiError(404, 'University update not found.');
  res.status(200).json(new ApiResponse(200, { update }));
});

// ================= SUPER ADMIN ENDPOINTS =================

export const getMonitoringDashboard = asyncHandler(async (_req, res) => {
  const [
    totalUpdates,
    pendingUpdates,
    publishedUpdates,
    rejectedUpdates,
    sourceCount,
    failedSources,
    config,
    recentLogs,
  ] = await Promise.all([
    UniversityUpdate.countDocuments(),
    UniversityUpdate.countDocuments({ status: 'pending' }),
    UniversityUpdate.countDocuments({ status: 'published' }),
    UniversityUpdate.countDocuments({ status: 'rejected' }),
    UniversitySource.countDocuments(),
    UniversitySource.countDocuments({ monitoringStatus: { $in: ['failed', 'blocked'] } }),
    MonitoringConfig.findOne({ key: 'global_monitor_config' }).lean(),
    MonitoringLog.find()
      .populate('source', 'name pageUrl')
      .sort({ createdAt: -1 })
      .limit(15)
      .lean(),
  ]);

  res.status(200).json(
    new ApiResponse(200, {
      stats: {
        totalUpdates,
        pendingUpdates,
        publishedUpdates,
        rejectedUpdates,
        sourceCount,
        failedSources,
        lastSuccessfulSync: config?.lastRunAt || null,
        lastRunStatus: config?.lastRunStatus || 'never_run',
      },
      config: config || { intervalMinutes: 15, cronEnabled: true },
      recentLogs,
    })
  );
});

export const updateMonitoringConfig = asyncHandler(async (req, res) => {
  const intervalMinutes = Math.max(5, Math.min(59, Number(req.body.intervalMinutes) || 15));
  const cronEnabled = typeof req.body.cronEnabled === 'boolean' ? req.body.cronEnabled : true;

  const config = await MonitoringConfig.findOneAndUpdate(
    { key: 'global_monitor_config' },
    { intervalMinutes, cronEnabled },
    { new: true, upsert: true }
  );

  await startUniversityMonitorCron();

  await recordAuditLog({
    req,
    action: 'UPDATE_MONITORING_CONFIG',
    targetModel: 'MonitoringConfig',
    targetId: config._id,
    details: { intervalMinutes, cronEnabled },
  });

  res.status(200).json(new ApiResponse(200, { config }, 'Monitoring schedule updated'));
});

export const listSources = asyncHandler(async (_req, res) => {
  const sources = await UniversitySource.find()
    .populate('university', 'name shortName code')
    .sort({ createdAt: -1 })
    .lean();
  res.status(200).json(new ApiResponse(200, { sources }));
});

export const createSource = asyncHandler(async (req, res) => {
  const uni = await University.findById(req.body.university);
  if (!uni) throw new ApiError(404, 'University not found.');

  const source = await UniversitySource.create(req.body);
  await recordAuditLog({
    req,
    action: 'CREATE_MONITORING_SOURCE',
    targetModel: 'UniversitySource',
    targetId: source._id,
    details: { name: source.name, pageUrl: source.pageUrl },
  });

  res.status(201).json(new ApiResponse(201, { source }, 'Monitoring source added'));
});

export const updateSource = asyncHandler(async (req, res) => {
  const source = await UniversitySource.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  });
  if (!source) throw new ApiError(404, 'Monitoring source not found.');
  res.status(200).json(new ApiResponse(200, { source }, 'Monitoring source updated'));
});

export const deleteSource = asyncHandler(async (req, res) => {
  const source = await UniversitySource.findByIdAndDelete(req.params.id);
  if (!source) throw new ApiError(404, 'Monitoring source not found.');
  res.status(200).json(new ApiResponse(200, null, 'Monitoring source deleted'));
});

export const triggerManualSync = asyncHandler(async (req, res) => {
  if (req.params.id) {
    const src = await UniversitySource.findById(req.params.id);
    if (!src) throw new ApiError(404, 'Monitoring source not found.');
    const result = await monitorSingleSource(src);
    return res.status(200).json(new ApiResponse(200, { result }, 'Source synchronized'));
  }

  const cycle = await executeMonitorCycle();
  return res.status(200).json(new ApiResponse(200, cycle, 'Manual synchronization complete'));
});

export const listAdminCategories = asyncHandler(async (_req, res) => {
  const categories = await UpdateCategory.find().sort({ displayOrder: 1 }).lean();
  res.status(200).json(new ApiResponse(200, { categories }));
});

export const createCategory = asyncHandler(async (req, res) => {
  const { name, description = '', keywords = [], displayOrder = 100 } = req.body;
  if (!name) throw new ApiError(400, 'Category name is required.');
  const slug = slugify(name);
  const category = await UpdateCategory.create({ name, slug, description, keywords, displayOrder });
  res.status(201).json(new ApiResponse(201, { category }, 'Update category created'));
});

export const listAdminUpdates = asyncHandler(async (req, res) => {
  const { status, category, universityId, search = '' } = req.query;
  const query = {};
  if (status) query.status = status;
  if (category) query.category = category;
  if (universityId) query.university = universityId;
  if (search.trim()) {
    const regex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    query.$or = [{ title: regex }, { description: regex }];
  }

  const updates = await UniversityUpdate.find(query)
    .populate('university', 'name shortName')
    .populate('previousVersionReference', 'title version')
    .sort({ detectedAt: -1 })
    .limit(100)
    .lean();

  res.status(200).json(new ApiResponse(200, { updates }));
});

export const approveUpdate = asyncHandler(async (req, res) => {
  const update = await UniversityUpdate.findById(req.params.id).populate('university', 'shortName');
  if (!update) throw new ApiError(404, 'Update not found.');

  const wasAlreadyPublished = update.status === 'published';
  update.status = 'published';
  update.needsAdminReview = false;
  update.approvedBy = req.user._id;
  if (!update.publishedAt) update.publishedAt = new Date();
  await update.save();

  // Send notification only on initial publish (avoid duplicate notifications)
  if (!wasAlreadyPublished) {
    await dispatchNotification({
      title: `${update.university?.shortName || 'University'}: ${update.title}`,
      message: update.aiSummary || update.description || 'New official university update published.',
      type: update.category === 'examination-updates' ? 'timetable' : 'notice',
      universityId: update.university?._id || null,
      linkUrl: '/updates',
      createdBy: req.user._id,
    });
  }

  await recordAuditLog({
    req,
    action: 'APPROVE_UNIVERSITY_UPDATE',
    targetModel: 'UniversityUpdate',
    targetId: update._id,
    details: { title: update.title, version: update.version },
  });

  res.status(200).json(new ApiResponse(200, { update }, 'Update approved and published'));
});

export const bulkApproveUpdates = asyncHandler(async (req, res) => {
  const { ids = [], approveAllPending = false } = req.body || {};
  const filter = approveAllPending
    ? { status: 'pending' }
    : { _id: { $in: ids }, status: { $ne: 'published' } };

  const toApprove = await UniversityUpdate.find(filter).populate('university', 'shortName');
  if (toApprove.length === 0) {
    return res.status(200).json(new ApiResponse(200, { approvedCount: 0 }, 'No pending updates to approve'));
  }

  const now = new Date();
  await UniversityUpdate.updateMany(
    { _id: { $in: toApprove.map((u) => u._id) } },
    {
      $set: {
        status: 'published',
        needsAdminReview: false,
        approvedBy: req.user._id,
        publishedAt: now,
      },
    }
  );

  // Dispatch one summary notification per university to avoid spamming students
  const byUni = new Map();
  for (const u of toApprove) {
    const key = u.university?._id?.toString() || 'all';
    if (!byUni.has(key)) {
      byUni.set(key, { universityId: u.university?._id || null, shortName: u.university?.shortName || 'University', count: 0, sampleTitle: u.title });
    }
    byUni.get(key).count += 1;
  }

  for (const info of byUni.values()) {
    await dispatchNotification({
      title:
        info.count === 1
          ? `${info.shortName}: ${info.sampleTitle}`
          : `${info.shortName}: ${info.count} new university updates published`,
      message: info.count === 1 ? info.sampleTitle : `Check University Updates for ${info.count} newly approved updates.`,
      type: 'notice',
      universityId: info.universityId,
      linkUrl: '/updates',
      createdBy: req.user._id,
    });
  }

  await recordAuditLog({
    req,
    action: 'BULK_APPROVE_UNIVERSITY_UPDATES',
    targetModel: 'UniversityUpdate',
    details: { approvedCount: toApprove.length },
  });

  res.status(200).json(
    new ApiResponse(200, { approvedCount: toApprove.length }, `${toApprove.length} updates approved and published`)
  );
});

export const rejectUpdate = asyncHandler(async (req, res) => {
  const update = await UniversityUpdate.findByIdAndUpdate(
    req.params.id,
    { status: 'rejected', needsAdminReview: false },
    { new: true }
  );
  if (!update) throw new ApiError(404, 'Update not found.');
  res.status(200).json(new ApiResponse(200, { update }, 'Update rejected'));
});

export const editUpdate = asyncHandler(async (req, res) => {
  const allowed = [
    'title',
    'description',
    'category',
    'affectedCourse',
    'branch',
    'semester',
    'academicSession',
    'isRevised',
    'aiSummary',
    'publishedDate',
  ];
  const patch = {};
  for (const k of allowed) {
    if (k in req.body) patch[k] = req.body[k];
  }

  const update = await UniversityUpdate.findByIdAndUpdate(req.params.id, patch, {
    new: true,
    runValidators: true,
  });
  if (!update) throw new ApiError(404, 'Update not found.');

  res.status(200).json(new ApiResponse(200, { update }, 'Update edited'));
});
