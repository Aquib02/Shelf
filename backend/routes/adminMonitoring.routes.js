import { Router } from 'express';
import * as ctrl from '../controllers/universityUpdate.controller.js';
import { authenticate, authorize } from '../middleware/auth.js';

const router = Router();

router.use(authenticate, authorize('super_admin'));

router.get('/dashboard', ctrl.getMonitoringDashboard);
router.put('/config', ctrl.updateMonitoringConfig);
router.post('/sync', ctrl.triggerManualSync);

router.get('/sources', ctrl.listSources);
router.post('/sources', ctrl.createSource);
router.patch('/sources/:id', ctrl.updateSource);
router.delete('/sources/:id', ctrl.deleteSource);
router.post('/sources/:id/sync', ctrl.triggerManualSync);

router.get('/categories', ctrl.listAdminCategories);
router.post('/categories', ctrl.createCategory);

router.get('/updates', ctrl.listAdminUpdates);
router.post('/updates/approve-bulk', ctrl.bulkApproveUpdates);
router.patch('/updates/:id', ctrl.editUpdate);
router.patch('/updates/:id/approve', ctrl.approveUpdate);
router.patch('/updates/:id/reject', ctrl.rejectUpdate);

export default router;
