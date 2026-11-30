import Bookmark from '../models/Bookmark.js';
import RecentlyViewed from '../models/RecentlyViewed.js';
import DownloadHistory from '../models/DownloadHistory.js';
import SearchHistory from '../models/SearchHistory.js';
import ResourceReport from '../models/ResourceReport.js';
import Resource from '../models/Resource.js';
import asyncHandler from '../utils/asyncHandler.js';
import ApiError from '../utils/ApiError.js';
import ApiResponse from '../utils/ApiResponse.js';
import { recordAuditLog } from '../services/audit.service.js';

export const listBookmarks = asyncHandler(async (req, res) => {
  const bookmarks = await Bookmark.find({ user: req.user._id })
    .populate({
      path: 'resource',
      select: '-fileKey -sourceUrl',
      populate: [
        { path: 'university', select: 'name shortName slug' },
        { path: 'course', select: 'name shortName' },
        { path: 'category', select: 'name slug' },
      ],
    })
    .sort({ createdAt: -1 })
    .lean();

  res.status(200).json(new ApiResponse(200, { bookmarks: bookmarks.filter((b) => b.resource) }));
});

export const addBookmark = asyncHandler(async (req, res) => {
  const resource = await Resource.findOne({ _id: req.params.resourceId, publicationStatus: 'published' });
  if (!resource) throw new ApiError(404, 'Published resource not found.');

  const bookmark = await Bookmark.findOneAndUpdate(
    { user: req.user._id, resource: resource._id },
    { user: req.user._id, resource: resource._id },
    { new: true, upsert: true }
  );

  res.status(201).json(new ApiResponse(201, { bookmark }, 'Resource bookmarked'));
});

export const removeBookmark = asyncHandler(async (req, res) => {
  await Bookmark.deleteOne({ user: req.user._id, resource: req.params.resourceId });
  res.status(200).json(new ApiResponse(200, null, 'Bookmark removed'));
});

export const getRecentlyViewed = asyncHandler(async (req, res) => {
  const items = await RecentlyViewed.find({ user: req.user._id })
    .populate({
      path: 'resource',
      select: '-fileKey -sourceUrl',
      populate: [
        { path: 'university', select: 'name shortName' },
        { path: 'category', select: 'name slug' },
      ],
    })
    .sort({ viewedAt: -1 })
    .limit(20)
    .lean();

  res.status(200).json(new ApiResponse(200, { items: items.filter((i) => i.resource) }));
});

export const getDownloadHistory = asyncHandler(async (req, res) => {
  const items = await DownloadHistory.find({ user: req.user._id })
    .populate({
      path: 'resource',
      select: '-fileKey -sourceUrl',
      populate: [
        { path: 'university', select: 'name shortName' },
        { path: 'category', select: 'name slug' },
      ],
    })
    .sort({ downloadedAt: -1 })
    .limit(30)
    .lean();

  res.status(200).json(new ApiResponse(200, { items: items.filter((i) => i.resource) }));
});

export const getSearchHistory = asyncHandler(async (req, res) => {
  const items = await SearchHistory.find({ user: req.user._id })
    .sort({ searchedAt: -1 })
    .limit(20)
    .lean();
  res.status(200).json(new ApiResponse(200, { items }));
});

export const clearSearchHistory = asyncHandler(async (req, res) => {
  await SearchHistory.deleteMany({ user: req.user._id });
  res.status(200).json(new ApiResponse(200, null, 'Search history cleared'));
});

export const createResourceReport = asyncHandler(async (req, res) => {
  const { resourceId, reason, details = '' } = req.body;
  const resource = await Resource.findById(resourceId);
  if (!resource) throw new ApiError(404, 'Resource not found.');

  const report = await ResourceReport.create({
    resource: resource._id,
    reportedBy: req.user._id,
    reason,
    details,
  });

  res.status(201).json(new ApiResponse(201, { report }, 'Thank you. Your report has been submitted to admins.'));
});

export const adminListReports = asyncHandler(async (req, res) => {
  const filter = req.query.status ? { status: req.query.status } : {};
  const reports = await ResourceReport.find(filter)
    .populate('resource', 'title subjectCode fileFormat publicationStatus verificationStatus')
    .populate('reportedBy', 'name email')
    .sort({ createdAt: -1 })
    .lean();

  res.status(200).json(new ApiResponse(200, { reports }));
});

export const adminUpdateReport = asyncHandler(async (req, res) => {
  const { status, adminNote = '' } = req.body;
  const report = await ResourceReport.findByIdAndUpdate(
    req.params.id,
    { status, adminNote, resolvedBy: req.user._id },
    { new: true, runValidators: true }
  );
  if (!report) throw new ApiError(404, 'Report not found.');

  await recordAuditLog({
    req,
    action: 'UPDATE_RESOURCE_REPORT',
    targetModel: 'ResourceReport',
    targetId: report._id,
    details: { status },
  });

  res.status(200).json(new ApiResponse(200, { report }, 'Report updated'));
});
