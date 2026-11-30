import { Router } from 'express';
import * as resourceController from '../controllers/resource.controller.js';
import { authenticate, optionalAuthenticate } from '../middleware/auth.js';

const router = Router();

// Public metadata, search & category discovery
router.get('/categories', resourceController.listCategories);
router.get('/search', optionalAuthenticate, resourceController.searchResources);
router.get('/suggestions', resourceController.suggestions);
router.get('/', resourceController.listPublishedResources);
router.get('/:id', resourceController.getResourceMetadata);

// Login-gated document access & streaming
router.get('/:id/access', authenticate, resourceController.accessResource);
router.get('/:id/file', authenticate, resourceController.streamResourceFile);

export default router;
