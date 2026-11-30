import { Router } from 'express';
import * as cmsController from '../controllers/cms.controller.js';

const router = Router();

router.get('/site', cmsController.getPublicSiteConfig);
router.get('/pages/:slug', cmsController.getPublicPage);

export default router;
