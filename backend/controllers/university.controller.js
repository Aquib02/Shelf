import mongoose from 'mongoose';
import University from '../models/University.js';
import AcademicStructure from '../models/AcademicStructure.js';
import Faculty from '../models/Faculty.js';
import Course from '../models/Course.js';
import Branch from '../models/Branch.js';
import AcademicPeriod from '../models/AcademicPeriod.js';
import Subject from '../models/Subject.js';
import asyncHandler from '../utils/asyncHandler.js';
import ApiError from '../utils/ApiError.js';
import ApiResponse from '../utils/ApiResponse.js';

export const listUniversities = asyncHandler(async (req, res) => {
  const { search = '', state = '', page = 1, limit = 24 } = req.query;
  const query = { status: 'active' };

  if (search.trim()) {
    const regex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    query.$or = [{ name: regex }, { shortName: regex }, { code: regex }, { city: regex }, { state: regex }];
  }

  if (state.trim()) {
    query.state = new RegExp(`^${state.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i');
  }

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(100, Math.max(1, Number(limit) || 24));
  const skip = (pageNum - 1) * limitNum;

  const [universities, total] = await Promise.all([
    University.find(query).sort({ name: 1 }).skip(skip).limit(limitNum).lean(),
    University.countDocuments(query),
  ]);

  res.status(200).json(
    new ApiResponse(200, {
      universities,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum),
      },
    })
  );
});

export const getUniversityByIdOrSlug = asyncHandler(async (req, res) => {
  const { idOrSlug } = req.params;
  const query = mongoose.isValidObjectId(idOrSlug)
    ? { _id: idOrSlug, status: 'active' }
    : { slug: idOrSlug.toLowerCase(), status: 'active' };

  const university = await University.findOne(query).lean();
  if (!university) {
    throw new ApiError(404, 'University not found.');
  }

  const structure = await AcademicStructure.findOne({ university: university._id }).lean();

  res.status(200).json(new ApiResponse(200, { university, structure }));
});

export const getUniversityStructure = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const university = await University.findOne({ _id: id, status: 'active' }).lean();
  if (!university) {
    throw new ApiError(404, 'University not found.');
  }

  const [structure, faculties, courses, branches, periods] = await Promise.all([
    AcademicStructure.findOne({ university: id }).lean(),
    Faculty.find({ university: id, status: 'active' }).sort({ name: 1 }).lean(),
    Course.find({ university: id, status: 'active' }).sort({ name: 1 }).lean(),
    Branch.find({ university: id, status: 'active' }).sort({ name: 1 }).lean(),
    AcademicPeriod.find({ university: id, status: 'active' }).sort({ periodNumber: 1 }).lean(),
  ]);

  res.status(200).json(
    new ApiResponse(200, {
      university,
      structure,
      faculties,
      courses,
      branches,
      periods,
    })
  );
});

export const listUniversityCourses = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const courses = await Course.find({ university: id, status: 'active' })
    .populate('faculty', 'name code')
    .sort({ name: 1 })
    .lean();

  res.status(200).json(new ApiResponse(200, { courses }));
});

export const listCourseBranches = asyncHandler(async (req, res) => {
  const { id, courseId } = req.params;
  const branches = await Branch.find({ university: id, course: courseId, status: 'active' })
    .sort({ name: 1 })
    .lean();

  res.status(200).json(new ApiResponse(200, { branches }));
});

export const listUniversityPeriods = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { courseId } = req.query;
  const query = { university: id, status: 'active' };
  if (courseId) {
    query.$or = [{ course: courseId }, { course: null }];
  }

  const periods = await AcademicPeriod.find(query).sort({ periodNumber: 1 }).lean();
  res.status(200).json(new ApiResponse(200, { periods }));
});

export const listUniversitySubjects = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { courseId, branchId, academicPeriodId, search = '' } = req.query;
  const query = { university: id, status: 'active' };

  if (courseId) query.course = courseId;
  if (branchId) query.branch = branchId;
  if (academicPeriodId) query.academicPeriod = academicPeriodId;
  if (search.trim()) {
    const regex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    query.$or = [{ name: regex }, { code: regex }];
  }

  const subjects = await Subject.find(query)
    .populate('course', 'name shortName code')
    .populate('branch', 'name shortName code')
    .populate('academicPeriod', 'name periodNumber periodType')
    .sort({ code: 1, name: 1 })
    .lean();

  res.status(200).json(new ApiResponse(200, { subjects }));
});
