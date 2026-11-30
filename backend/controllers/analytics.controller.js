import Resource from '../models/Resource.js';
import SearchHistory from '../models/SearchHistory.js';
import ResourceReport from '../models/ResourceReport.js';
import DownloadHistory from '../models/DownloadHistory.js';
import asyncHandler from '../utils/asyncHandler.js';
import ApiResponse from '../utils/ApiResponse.js';

function buildDateFilter(from, to, field = 'createdAt') {
  const filter = {};
  if (from) filter.$gte = new Date(from);
  if (to) {
    const end = new Date(to);
    end.setHours(23, 59, 59, 999);
    filter.$lte = end;
  }
  return Object.keys(filter).length > 0 ? { [field]: filter } : {};
}

export const getAnalytics = asyncHandler(async (req, res) => {
  const { from, to } = req.query;
  const dateFilter = buildDateFilter(from, to, 'createdAt');
  const dlDateFilter = buildDateFilter(from, to, 'downloadedAt');
  const searchDateFilter = buildDateFilter(from, to, 'searchedAt');

  const [
    mostDownloaded,
    popularUniversities,
    popularSubjects,
    uploadTrends,
    monthlyDownloads,
    searchTrends,
    reportedResources,
    storageAgg,
  ] = await Promise.all([
    Resource.find(dateFilter)
      .select('title fileFormat downloadCount university categorySlug')
      .populate('university', 'shortName name')
      .sort({ downloadCount: -1 })
      .limit(10)
      .lean(),
    Resource.aggregate([
      { $match: dateFilter },
      {
        $group: {
          _id: '$university',
          resourceCount: { $sum: 1 },
          totalDownloads: { $sum: '$downloadCount' },
        },
      },
      { $sort: { totalDownloads: -1, resourceCount: -1 } },
      { $limit: 10 },
      {
        $lookup: {
          from: 'universities',
          localField: '_id',
          foreignField: '_id',
          as: 'university',
        },
      },
      { $unwind: { path: '$university', preserveNullAndEmptyArrays: true } },
      {
        $project: {
          shortName: '$university.shortName',
          name: '$university.name',
          resourceCount: 1,
          totalDownloads: 1,
        },
      },
    ]),
    Resource.aggregate([
      { $match: { ...dateFilter, subject: { $ne: null } } },
      {
        $group: {
          _id: '$subject',
          resourceCount: { $sum: 1 },
          totalDownloads: { $sum: '$downloadCount' },
        },
      },
      { $sort: { totalDownloads: -1, resourceCount: -1 } },
      { $limit: 10 },
      {
        $lookup: {
          from: 'subjects',
          localField: '_id',
          foreignField: '_id',
          as: 'subject',
        },
      },
      { $unwind: { path: '$subject', preserveNullAndEmptyArrays: true } },
      {
        $project: {
          name: '$subject.name',
          code: '$subject.code',
          resourceCount: 1,
          totalDownloads: 1,
        },
      },
    ]),
    Resource.aggregate([
      { $match: dateFilter },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m', date: '$createdAt' } },
          uploads: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    DownloadHistory.aggregate([
      { $match: dlDateFilter },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m', date: '$downloadedAt' } },
          downloads: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    SearchHistory.aggregate([
      { $match: searchDateFilter },
      { $group: { _id: { $toLower: '$query' }, count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 10 },
    ]),
    ResourceReport.find({ status: { $in: ['open', 'in_review'] } })
      .populate('resource', 'title subjectCode uploadMethod')
      .sort({ createdAt: -1 })
      .limit(15)
      .lean(),
    Resource.aggregate([
      { $group: { _id: null, totalBytes: { $sum: '$fileSize' }, fileCount: { $sum: 1 } } },
    ]),
  ]);

  res.status(200).json(
    new ApiResponse(200, {
      mostDownloaded,
      popularUniversities,
      popularSubjects,
      uploadTrends,
      monthlyDownloads,
      searchTrends,
      reportedResources,
      storageUsage: {
        totalBytes: storageAgg[0]?.totalBytes || 0,
        totalResources: storageAgg[0]?.fileCount || 0,
      },
    })
  );
});

export const exportAnalyticsCsv = asyncHandler(async (_req, res) => {
  const resources = await Resource.find()
    .populate('university', 'shortName')
    .sort({ downloadCount: -1 })
    .lean();

  const lines = [
    'Title,University,Category,Format,Verification,Publication,Downloads,FileSizeBytes',
    ...resources.map((r) =>
      [
        `"${(r.title || '').replace(/"/g, '""')}"`,
        r.university?.shortName || '',
        r.categorySlug,
        r.fileFormat,
        r.verificationStatus,
        r.publicationStatus,
        r.downloadCount || 0,
        r.fileSize || 0,
      ].join(',')
    ),
  ];

  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', 'attachment; filename="shelf-analytics.csv"');
  res.status(200).send(lines.join('\n'));
});
