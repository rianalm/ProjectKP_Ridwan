import { Router } from 'express';
import { ordersController } from './orders.controller';
import { authenticate, authorize } from '../../middlewares/authenticate';
import { validate } from '../../middlewares/validate';
import { CreateOrderSchema, UpdateOrderStatusSchema } from './orders.schema';

const router = Router();

// Queue — accessed by kasir & dapur
router.get('/queue', authenticate, authorize('admin', 'kasir', 'dapur'), ordersController.getQueue.bind(ordersController));

// Create order — public for QR, authenticated for POS
router.post('/', validate(CreateOrderSchema), ordersController.create.bind(ordersController));

// Read orders — staff only
router.get('/', authenticate, authorize('admin', 'kasir'), ordersController.list.bind(ordersController));
router.get('/:id', ordersController.get.bind(ordersController)); // allows customer to track

// Update status — kasir & dapur
router.patch(
  '/:id/status',
  authenticate,
  authorize('admin', 'kasir', 'dapur'),
  validate(UpdateOrderStatusSchema),
  ordersController.updateStatus.bind(ordersController),
);

export default router;
