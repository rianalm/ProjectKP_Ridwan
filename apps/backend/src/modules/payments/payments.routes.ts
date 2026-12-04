import { Router } from 'express';
import { paymentsController } from './payments.controller';
import { authenticate, authorize } from '../../middlewares/authenticate';
import { validate } from '../../middlewares/validate';
import { InitiatePaymentSchema, CashConfirmSchema } from './payments.schema';

const router = Router();

// Public — customer app & kasir both initiate payments
router.post('/initiate', validate(InitiatePaymentSchema), paymentsController.initiate.bind(paymentsController));

// Midtrans webhook — must be public (Midtrans server calls this)
router.post('/webhook', paymentsController.webhook.bind(paymentsController));

// Kasir only
router.post('/cash-confirm', authenticate, authorize('admin', 'kasir'), validate(CashConfirmSchema), paymentsController.confirmCash.bind(paymentsController));
// Public — customer can check their own payment status by orderId (no auth needed)
router.get('/:orderId', paymentsController.getByOrder.bind(paymentsController));

// Mock payment — dev/demo only
router.get('/mock-pay/:orderId', paymentsController.mockPay.bind(paymentsController));
router.get('/mock-pay-json/:orderId', paymentsController.mockPayJson.bind(paymentsController));

export default router;
