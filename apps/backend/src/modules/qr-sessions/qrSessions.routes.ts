import { Router } from 'express';
import { qrSessionsController } from './qrSessions.controller';
import { authenticate, authorize } from '../../middlewares/authenticate';

const router = Router();

// Public — customer app calls this after scanning
router.get('/validate/:token', qrSessionsController.validate.bind(qrSessionsController));

// Staff only — close/reset a session
router.post('/:token/close', authenticate, authorize('admin', 'kasir'), qrSessionsController.close.bind(qrSessionsController));

export default router;
