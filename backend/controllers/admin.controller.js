import University from '../models/University.js';
import AcademicStructure from '../models/AcademicStructure.js';
import Faculty from '../models/Faculty.js';
import Course from '../models/Course.js';
import Branch from '../models/Branch.js';
import AcademicPeriod from '../models/AcademicPeriod.js';
import Subject from '../models/Subject.js';
import Resource from '../models/Resource.js';
import Notice from '../models/Notice.js';
import ResourceReport from '../models/ResourceReport.js';
import User from '../models/User.js';
import AuditLog from '../models/AuditLog.js';
import asyncHandler from '../utils/asyncHandler.js';
import ApiError from '../utils/ApiError.js';
import ApiResponse from '../utils/ApiResponse.js';
import slugify from '../utils/slugify.js';
import { recordAuditLog } from '../services/audit.service.js';

export const getDashboardStats = asyncHandler(async (_req, res) => {
  const [
    totalUniversities,
    activeUniversities,
    totalCourses,
    totalBranches,
    totalSubjects,
    totalResources,
    totalBooks,
    totalPyqs,
    totalPublishedNotices,
    openReports,
    pendingVerification,
    downloadAgg,
    totalStudents,
    recentLogs,
  ] = await Promise.all([
    University.countDocuments(),
    University.countDocuments({ status: 'active' }),
    Course.countDocuments(),
    Branch.countDocuments(),
    Subject.countDocuments(),
    Resource.countDocuments(),
    Resource.countDocuments({ categorySlug: 'books-ebooks' }),
    Resource.countDocuments({ categorySlug: 'pyqs' }),
    Notice.countDocuments({ publicationStatus: 'published' }),
    ResourceReport.countDocuments({ status: 'open' }),
    Resource.countDocuments({ verificationStatus: 'pending' }),
    Resource.aggregate([{ $group: { _id: null, totalDownloads: { $sum: '$downloadCount' } } }]),
    User.countDocuments({ role: 'student' }),
    AuditLog.find().sort({ createdAt: -1 }).limit(10).lean(),
  ]);

  res.status(200).json(
    new ApiResponse(200, {
      stats: {
        totalUniversities,
        activeUniversities,
        totalCourses,
        totalBranches,
        totalSubjects,
        totalResources,
        totalBooks,
        totalPyqs,
        totalPublishedNotices,
        openReports,
        pendingVerification,
        totalDownloads: downloadAgg[0]?.totalDownloads || 0,
        totalStudents,
      },
      recentActivity: recentLogs,
    })
  );
});

export const listAuditLogs = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 25));
  const skip = (page - 1) * limit;

  const [logs, total] = await Promise.all([
    AuditLog.find().sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    AuditLog.countDocuments(),
  ]);

  res.status(200).json(
    new ApiResponse(200, {
      logs,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    })
  );
});

export const adminListUniversities = asyncHandler(async (req, res) => {
  const { search = '', status = '' } = req.query;
  const query = {};
  if (status) query.status = status;
  if (search.trim()) {
    const regex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    query.$or = [{ name: regex }, { shortName: regex }, { code: regex }, { state: regex }];
  }

  const universities = await University.find(query).sort({ createdAt: -1 }).lean();
  const structures = await AcademicStructure.find({
    university: { $in: universities.map((u) => u._id) },
  }).lean();

  const structureByUni = new Map(structures.map((s) => [s.university.toString(), s]));
  const enriched = universities.map((u) => ({
    ...u,
    structure: structureByUni.get(u._id.toString()) || null,
  }));

  res.status(200).json(new ApiResponse(200, { universities: enriched }));
});

export const createUniversity = asyncHandler(async (req, res) => {
  const { structure, ...uniData } = req.body;
  const baseSlug = slugify(uniData.shortName || uniData.name);
  const existingSlug = await University.findOne({ slug: baseSlug });
  const slug = existingSlug ? `${baseSlug}-${uniData.code.toLowerCase()}` : baseSlug;

  const university = await University.create({
    ...uniData,
    slug,
    createdBy: req.user._id,
  });

  const structureConfig = await AcademicStructure.create({
    university: university._id,
    systemType: structure?.systemType || 'semester',
    usesFaculties: structure?.usesFaculties ?? false,
    usesBranches: structure?.usesBranches ?? true,
    periodLabel: structure?.periodLabel || 'Semester',
    levels: structure?.levels || ['course', 'branch', 'period', 'subject'],
    notes: structure?.notes || '',
  });

  await recordAuditLog({
    req,
    action: 'CREATE_UNIVERSITY',
    targetModel: 'University',
    targetId: university._id,
    details: { name: university.name, code: university.code },
  });

  res.status(201).json(
    new ApiResponse(201, { university, structure: structureConfig }, 'University created successfully')
  );
});

export const updateUniversity = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { structure, ...updates } = req.body;

  const university = await University.findByIdAndUpdate(id, updates, {
    new: true,
    runValidators: true,
  });
  if (!university) {
    throw new ApiError(404, 'University not found.');
  }

  let updatedStructure = null;
  if (structure) {
    updatedStructure = await AcademicStructure.findOneAndUpdate(
      { university: id },
      { ...structure, university: id },
      { new: true, upsert: true, runValidators: true }
    );
  }

  await recordAuditLog({
    req,
    action: 'UPDATE_UNIVERSITY',
    targetModel: 'University',
    targetId: university._id,
    details: updates,
  });

  res.status(200).json(
    new ApiResponse(200, { university, structure: updatedStructure }, 'University updated successfully')
  );
});

export const deleteUniversity = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { hard = 'false' } = req.query;

  const university = await University.findById(id);
  if (!university) {
    throw new ApiError(404, 'University not found.');
  }

  if (hard === 'true') {
    const courseCount = await Course.countDocuments({ university: id });
    if (courseCount > 0) {
      throw new ApiError(
        409,
        'Cannot permanently delete a university that still has courses. Deactivate it or remove child records first.'
      );
    }
    await AcademicStructure.deleteOne({ university: id });
    await university.deleteOne();
  } else {
    university.status = 'inactive';
    await university.save();
  }

  await recordAuditLog({
    req,
    action: hard === 'true' ? 'DELETE_UNIVERSITY' : 'DEACTIVATE_UNIVERSITY',
    targetModel: 'University',
    targetId: id,
    details: { name: university.name },
  });

  res.status(200).json(
    new ApiResponse(
      200,
      null,
      hard === 'true' ? 'University permanently deleted' : 'University deactivated'
    )
  );
});

export const upsertAcademicStructure = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const university = await University.findById(id);
  if (!university) {
    throw new ApiError(404, 'University not found.');
  }

  const structure = await AcademicStructure.findOneAndUpdate(
    { university: id },
    { ...req.body, university: id },
    { new: true, upsert: true, runValidators: true }
  );

  await recordAuditLog({
    req,
    action: 'UPDATE_ACADEMIC_STRUCTURE',
    targetModel: 'AcademicStructure',
    targetId: structure._id,
    details: { universityId: id, systemType: structure.systemType },
  });

  res.status(200).json(new ApiResponse(200, { structure }, 'Academic structure saved'));
});

// Faculties
export const listFaculties = asyncHandler(async (req, res) => {
  const filter = req.query.universityId ? { university: req.query.universityId } : {};
  const faculties = await Faculty.find(filter).populate('university', 'name shortName').sort({ name: 1 }).lean();
  res.status(200).json(new ApiResponse(200, { faculties }));
});

export const createFaculty = asyncHandler(async (req, res) => {
  const uni = await University.findById(req.body.university);
  if (!uni) throw new ApiError(404, 'University not found.');

  const faculty = await Faculty.create(req.body);
  await recordAuditLog({
    req,
    action: 'CREATE_FACULTY',
    targetModel: 'Faculty',
    targetId: faculty._id,
    details: { name: faculty.name, university: uni.shortName },
  });
  res.status(201).json(new ApiResponse(201, { faculty }, 'Faculty created'));
});

export const updateFaculty = asyncHandler(async (req, res) => {
  const faculty = await Faculty.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
  if (!faculty) throw new ApiError(404, 'Faculty not found.');
  res.status(200).json(new ApiResponse(200, { faculty }, 'Faculty updated'));
});

export const deleteFaculty = asyncHandler(async (req, res) => {
  const linkedCourses = await Course.countDocuments({ faculty: req.params.id });
  if (linkedCourses > 0) {
    throw new ApiError(409, 'Cannot delete faculty with linked courses.');
  }
  const faculty = await Faculty.findByIdAndDelete(req.params.id);
  if (!faculty) throw new ApiError(404, 'Faculty not found.');
  res.status(200).json(new ApiResponse(200, null, 'Faculty deleted'));
});

// Courses
export const listCourses = asyncHandler(async (req, res) => {
  const filter = req.query.universityId ? { university: req.query.universityId } : {};
  const courses = await Course.find(filter)
    .populate('university', 'name shortName')
    .populate('faculty', 'name code')
    .sort({ name: 1 })
    .lean();
  res.status(200).json(new ApiResponse(200, { courses }));
});

export const createCourse = asyncHandler(async (req, res) => {
  const uni = await University.findById(req.body.university);
  if (!uni) throw new ApiError(404, 'University not found.');

  const course = await Course.create(req.body);
  await recordAuditLog({
    req,
    action: 'CREATE_COURSE',
    targetModel: 'Course',
    targetId: course._id,
    details: { name: course.name, code: course.code, university: uni.shortName },
  });
  res.status(201).json(new ApiResponse(201, { course }, 'Course created'));
});

export const updateCourse = asyncHandler(async (req, res) => {
  const course = await Course.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
  if (!course) throw new ApiError(404, 'Course not found.');
  res.status(200).json(new ApiResponse(200, { course }, 'Course updated'));
});

export const deleteCourse = asyncHandler(async (req, res) => {
  const [branchCount, subjectCount] = await Promise.all([
    Branch.countDocuments({ course: req.params.id }),
    Subject.countDocuments({ course: req.params.id }),
  ]);
  if (branchCount > 0 || subjectCount > 0) {
    throw new ApiError(409, 'Cannot delete course with linked branches or subjects.');
  }
  const course = await Course.findByIdAndDelete(req.params.id);
  if (!course) throw new ApiError(404, 'Course not found.');
  res.status(200).json(new ApiResponse(200, null, 'Course deleted'));
});

// Branches
export const listBranches = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.universityId) filter.university = req.query.universityId;
  if (req.query.courseId) filter.course = req.query.courseId;
  const branches = await Branch.find(filter)
    .populate('university', 'name shortName')
    .populate('course', 'name shortName code')
    .sort({ name: 1 })
    .lean();
  res.status(200).json(new ApiResponse(200, { branches }));
});

export const createBranch = asyncHandler(async (req, res) => {
  const course = await Course.findOne({ _id: req.body.course, university: req.body.university });
  if (!course) throw new ApiError(404, 'Course not found for this university.');

  const branch = await Branch.create(req.body);
  await recordAuditLog({
    req,
    action: 'CREATE_BRANCH',
    targetModel: 'Branch',
    targetId: branch._id,
    details: { name: branch.name, code: branch.code },
  });
  res.status(201).json(new ApiResponse(201, { branch }, 'Branch created'));
});

export const updateBranch = asyncHandler(async (req, res) => {
  const branch = await Branch.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
  if (!branch) throw new ApiError(404, 'Branch not found.');
  res.status(200).json(new ApiResponse(200, { branch }, 'Branch updated'));
});

export const deleteBranch = asyncHandler(async (req, res) => {
  const subjectCount = await Subject.countDocuments({ branch: req.params.id });
  if (subjectCount > 0) {
    throw new ApiError(409, 'Cannot delete branch with linked subjects.');
  }
  const branch = await Branch.findByIdAndDelete(req.params.id);
  if (!branch) throw new ApiError(404, 'Branch not found.');
  res.status(200).json(new ApiResponse(200, null, 'Branch deleted'));
});

// Academic Periods
export const listPeriods = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.universityId) filter.university = req.query.universityId;
  if (req.query.courseId) filter.course = req.query.courseId;
  const periods = await AcademicPeriod.find(filter)
    .populate('university', 'name shortName')
    .populate('course', 'name shortName code')
    .sort({ periodNumber: 1 })
    .lean();
  res.status(200).json(new ApiResponse(200, { periods }));
});

export const createPeriod = asyncHandler(async (req, res) => {
  const uni = await University.findById(req.body.university);
  if (!uni) throw new ApiError(404, 'University not found.');

  const period = await AcademicPeriod.create(req.body);
  await recordAuditLog({
    req,
    action: 'CREATE_ACADEMIC_PERIOD',
    targetModel: 'AcademicPeriod',
    targetId: period._id,
    details: { name: period.name, periodNumber: period.periodNumber },
  });
  res.status(201).json(new ApiResponse(201, { period }, 'Academic period created'));
});

export const updatePeriod = asyncHandler(async (req, res) => {
  const period = await AcademicPeriod.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
  if (!period) throw new ApiError(404, 'Academic period not found.');
  res.status(200).json(new ApiResponse(200, { period }, 'Academic period updated'));
});

export const deletePeriod = asyncHandler(async (req, res) => {
  const subjectCount = await Subject.countDocuments({ academicPeriod: req.params.id });
  if (subjectCount > 0) {
    throw new ApiError(409, 'Cannot delete academic period with linked subjects.');
  }
  const period = await AcademicPeriod.findByIdAndDelete(req.params.id);
  if (!period) throw new ApiError(404, 'Academic period not found.');
  res.status(200).json(new ApiResponse(200, null, 'Academic period deleted'));
});

// Subjects
export const listSubjects = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.universityId) filter.university = req.query.universityId;
  if (req.query.courseId) filter.course = req.query.courseId;
  if (req.query.branchId) filter.branch = req.query.branchId;
  if (req.query.academicPeriodId) filter.academicPeriod = req.query.academicPeriodId;

  const subjects = await Subject.find(filter)
    .populate('university', 'name shortName')
    .populate('course', 'name shortName code')
    .populate('branch', 'name shortName code')
    .populate('academicPeriod', 'name periodNumber')
    .sort({ code: 1 })
    .lean();
  res.status(200).json(new ApiResponse(200, { subjects }));
});

export const createSubject = asyncHandler(async (req, res) => {
  const course = await Course.findOne({ _id: req.body.course, university: req.body.university });
  if (!course) throw new ApiError(404, 'Course not found for this university.');

  const subject = await Subject.create(req.body);
  await recordAuditLog({
    req,
    action: 'CREATE_SUBJECT',
    targetModel: 'Subject',
    targetId: subject._id,
    details: { name: subject.name, code: subject.code },
  });
  res.status(201).json(new ApiResponse(201, { subject }, 'Subject created'));
});

export const updateSubject = asyncHandler(async (req, res) => {
  const subject = await Subject.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
  if (!subject) throw new ApiError(404, 'Subject not found.');
  res.status(200).json(new ApiResponse(200, { subject }, 'Subject updated'));
});

export const deleteSubject = asyncHandler(async (req, res) => {
  const subject = await Subject.findByIdAndDelete(req.params.id);
  if (!subject) throw new ApiError(404, 'Subject not found.');
  await recordAuditLog({
    req,
    action: 'DELETE_SUBJECT',
    targetModel: 'Subject',
    targetId: req.params.id,
    details: { name: subject.name, code: subject.code },
  });
  res.status(200).json(new ApiResponse(200, null, 'Subject deleted'));
});
