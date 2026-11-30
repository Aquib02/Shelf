import { Router } from 'express';
import * as noticeController from '../controllers/notice.controller.js';
import * as notificationController from '../controllers/notification.controller.js';
import { authenticate, authorize } from '../middleware/auth.js';

const router = Router();

router.use(authenticate, authorize('super_admin'));

router.get('/', noticeController.adminListNotices);
router.post('/', noticeController.createManualNotice);
router.patch('/:id/verify-publish', noticeController.verifyAndPublishNotice);
router.delete('/:id', noticeController.deleteNotice);

router.post('/notifications/send', notificationController.adminCreateNotification);

export default router;
