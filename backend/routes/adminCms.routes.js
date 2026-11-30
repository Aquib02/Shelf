import { Router } from 'express';
import * as cmsController from '../controllers/cms.controller.js';
import * as analyticsController from '../controllers/analytics.controller.js';
import { authenticate, authorize } from '../middleware/auth.js';

const router = Router();

router.use(authenticate, authorize('super_admin'));

router.get('/cms', cmsController.adminGetCmsState);
router.put('/cms/pages/:slug', cmsController.upsertWebsitePage);
router.put('/cms/sections', cmsController.updateHomepageSections);
router.put('/cms/theme', cmsController.updateThemeSettings);

router.get('/analytics', analyticsController.getAnalytics);
router.get('/analytics/export', analyticsController.exportAnalyticsCsv);

export default router;
