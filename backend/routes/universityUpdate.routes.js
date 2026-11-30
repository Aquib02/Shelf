import { Router } from 'express';
import * as ctrl from '../controllers/universityUpdate.controller.js';

const router = Router();

router.get('/categories', ctrl.listPublicCategories);
router.get('/', ctrl.listPublishedUpdates);
router.get('/:id', ctrl.getPublishedUpdateById);

export default router;
