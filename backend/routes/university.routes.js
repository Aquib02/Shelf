import { Router } from 'express';
import * as universityController from '../controllers/university.controller.js';

const router = Router();

router.get('/', universityController.listUniversities);
router.get('/:idOrSlug', universityController.getUniversityByIdOrSlug);
router.get('/:id/structure', universityController.getUniversityStructure);
router.get('/:id/courses', universityController.listUniversityCourses);
router.get('/:id/courses/:courseId/branches', universityController.listCourseBranches);
router.get('/:id/periods', universityController.listUniversityPeriods);
router.get('/:id/subjects', universityController.listUniversitySubjects);

export default router;
