import { Router } from 'express';
import * as adminController from '../controllers/admin.controller.js';
import * as studentController from '../controllers/student.controller.js';
import * as academicImportController from '../controllers/academicImport.controller.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { uploadMiddleware } from '../middleware/upload.js';
import validate from '../middleware/validate.js';
import {
  createUniversitySchema,
  updateUniversitySchema,
  upsertAcademicStructureSchema,
  createFacultySchema,
  updateFacultySchema,
  createCourseSchema,
  updateCourseSchema,
  createBranchSchema,
  updateBranchSchema,
  createPeriodSchema,
  updatePeriodSchema,
  createSubjectSchema,
  updateSubjectSchema,
} from '../validators/university.validator.js';

const router = Router();

router.use(authenticate, authorize('super_admin'));

router.get('/stats', adminController.getDashboardStats);
router.get('/audit-logs', adminController.listAuditLogs);
router.get('/reports', studentController.adminListReports);
router.patch('/reports/:id', studentController.adminUpdateReport);

// Universities
router.get('/universities', adminController.adminListUniversities);
router.post('/universities', validate(createUniversitySchema), adminController.createUniversity);
router.patch('/universities/:id', validate(updateUniversitySchema), adminController.updateUniversity);
router.delete('/universities/:id', adminController.deleteUniversity);
router.put(
  '/universities/:id/structure',
  validate(upsertAcademicStructureSchema),
  adminController.upsertAcademicStructure
);

// Faculties
router.get('/faculties', adminController.listFaculties);
router.post('/faculties', validate(createFacultySchema), adminController.createFaculty);
router.patch('/faculties/:id', validate(updateFacultySchema), adminController.updateFaculty);
router.delete('/faculties/:id', adminController.deleteFaculty);

// Courses
router.get('/courses', adminController.listCourses);
router.post('/courses', validate(createCourseSchema), adminController.createCourse);
router.patch('/courses/:id', validate(updateCourseSchema), adminController.updateCourse);
router.delete('/courses/:id', adminController.deleteCourse);

// Branches
router.get('/branches', adminController.listBranches);
router.post('/branches', validate(createBranchSchema), adminController.createBranch);
router.patch('/branches/:id', validate(updateBranchSchema), adminController.updateBranch);
router.delete('/branches/:id', adminController.deleteBranch);

// Academic Periods
router.get('/periods', adminController.listPeriods);
router.post('/periods', validate(createPeriodSchema), adminController.createPeriod);
router.patch('/periods/:id', validate(updatePeriodSchema), adminController.updatePeriod);
router.delete('/periods/:id', adminController.deletePeriod);

// Subjects
router.get('/subjects', adminController.listSubjects);
router.post('/subjects', validate(createSubjectSchema), adminController.createSubject);
router.patch('/subjects/:id', validate(updateSubjectSchema), adminController.updateSubject);
router.delete('/subjects/:id', adminController.deleteSubject);

// Academic Excel/CSV Bulk Import (Courses, Branches, Periods, Subjects)
router.get('/academic-import/:type/template', academicImportController.downloadTemplate);
router.post(
  '/academic-import/:type/preview',
  uploadMiddleware.single('spreadsheet'),
  academicImportController.previewImport
);
router.post(
  '/academic-import/:type/confirm',
  uploadMiddleware.single('spreadsheet'),
  academicImportController.confirmImport
);

export default router;
