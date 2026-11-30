import { Router } from 'express';
import * as adminResourceController from '../controllers/adminResource.controller.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { uploadMiddleware } from '../middleware/upload.js';
import validate from '../middleware/validate.js';
import {
  createDirectResourceSchema,
  createExternalResourceSchema,
  updateResourceSchema,
  updateVerificationSchema,
  updatePublicationSchema,
  bulkPublicationSchema,
  createCategorySchema,
} from '../validators/resource.validator.js';

const router = Router();

router.use(authenticate, authorize('super_admin'));

router.post('/categories', validate(createCategorySchema), adminResourceController.createCategory);
router.get('/bulk-template', adminResourceController.downloadBulkCsvTemplate);

router.get('/', adminResourceController.adminListResources);

router.post(
  '/direct',
  uploadMiddleware.fields([
    { name: 'files', maxCount: 20 },
    { name: 'coverImage', maxCount: 1 },
  ]),
  validate(createDirectResourceSchema),
  adminResourceController.createDirectResource
);

router.post(
  '/external',
  validate(createExternalResourceSchema),adminResourceController.createExternalResource
);

router.post(
  '/bulk-preview',
  uploadMiddleware.fields([
    { name: 'metadataCsv', maxCount: 1 },
    { name: 'files', maxCount: 50 },
  ]),
  adminResourceController.previewBulkImport
);

router.post(
  '/bulk-import',
  uploadMiddleware.fields([
    { name: 'metadataCsv', maxCount: 1 },
    { name: 'files', maxCount: 50 },
  ]),
  adminResourceController.executeBulkImport
);

router.patch('/bulk-status', validate(bulkPublicationSchema), adminResourceController.bulkUpdatePublicationStatus);
router.patch('/:id', validate(updateResourceSchema), adminResourceController.updateResource);
router.put('/:id/file', uploadMiddleware.single('file'), adminResourceController.replaceResourceFile);
router.patch('/:id/verification', validate(updateVerificationSchema), adminResourceController.updateVerificationStatus);
router.patch('/:id/publication', validate(updatePublicationSchema), adminResourceController.updatePublicationStatus);
router.delete('/:id', adminResourceController.deleteResource);

export default router;
