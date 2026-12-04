import { Router } from 'express';
import { settingsController } from './settings.controller';
import { authenticate, authorize } from '../../middlewares/authenticate';

const router = Router();

// Public read (customer & POS need tax info)
router.get('/', settingsController.list.bind(settingsController));

// Admin only mutations
router.put('/', authenticate, authorize('admin'), settingsController.updateMany.bind(settingsController));

export default router;
