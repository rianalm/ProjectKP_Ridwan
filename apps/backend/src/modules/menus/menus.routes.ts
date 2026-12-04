import { Router } from 'express';
import { menusController } from './menus.controller';
import { authenticate, authorize } from '../../middlewares/authenticate';
import { uploadMenuImage } from '../../middlewares/upload';

const router = Router();

// Public — customer & POS both read menus
router.get('/', menusController.list.bind(menusController));
router.get('/:id', menusController.get.bind(menusController));

// Admin only mutations (with optional image upload)
router.post(
  '/',
  authenticate,
  authorize('admin'),
  uploadMenuImage,
  menusController.create.bind(menusController),
);
router.put(
  '/:id',
  authenticate,
  authorize('admin'),
  uploadMenuImage,
  menusController.update.bind(menusController),
);
router.delete(
  '/:id',
  authenticate,
  authorize('admin'),
  menusController.remove.bind(menusController),
);

export default router;
