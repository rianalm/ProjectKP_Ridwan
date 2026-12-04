import { Router } from 'express';
import { tablesController } from './tables.controller';
import { authenticate, authorize } from '../../middlewares/authenticate';
import { validate } from '../../middlewares/validate';
import { CreateTableSchema, UpdateTableSchema } from './tables.schema';

const router = Router();

// Public read (needed for POS which may check table status without admin role)
router.get('/', authenticate, tablesController.list.bind(tablesController));
router.get('/:id', authenticate, tablesController.get.bind(tablesController));
router.get('/:id/active-session', authenticate, tablesController.getActiveSession.bind(tablesController));

// Admin-only mutations
router.post('/', authenticate, authorize('admin'), validate(CreateTableSchema), tablesController.create.bind(tablesController));
router.put('/:id', authenticate, authorize('admin'), validate(UpdateTableSchema), tablesController.update.bind(tablesController));
router.delete('/:id', authenticate, authorize('admin'), tablesController.remove.bind(tablesController));
router.post('/:id/generate-qr', authenticate, authorize('admin', 'kasir'), tablesController.generateQr.bind(tablesController));
router.post('/generate-all-qr', authenticate, authorize('admin', 'kasir'), tablesController.generateAllQr.bind(tablesController));

export default router;
