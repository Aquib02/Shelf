import { Router } from 'express';
import { z } from 'zod';
import * as studentController from '../controllers/student.controller.js';
import { authenticate } from '../middleware/auth.js';
import validate from '../middleware/validate.js';

const router = Router();

const reportSchema = z.object({
  resourceId: z.string().min(1),
  reason: z.enum([
    'broken_pdf',
    'incorrect_document',
    'duplicate',
    'wrong_subject_mapping',
    'outdated',
    'invalid_external_link',
  ]),
  details: z.string().trim().max(1000).optional().default(''),
});

router.use(authenticate);

router.get('/bookmarks', studentController.listBookmarks);
router.post('/bookmarks/:resourceId', studentController.addBookmark);
router.delete('/bookmarks/:resourceId', studentController.removeBookmark);

router.get('/recently-viewed', studentController.getRecentlyViewed);
router.get('/downloads', studentController.getDownloadHistory);
router.get('/search-history', studentController.getSearchHistory);
router.delete('/search-history', studentController.clearSearchHistory);

router.post('/reports', validate(reportSchema), studentController.createResourceReport);

export default router;
