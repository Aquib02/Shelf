import { Router } from 'express';
import * as noticeController from '../controllers/notice.controller.js';

const router = Router();

router.get('/', noticeController.listPublishedNotices);
router.get('/:id', noticeController.getNoticeById);

export default router;
