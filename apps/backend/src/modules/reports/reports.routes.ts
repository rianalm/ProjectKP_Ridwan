import { Router } from 'express';
import { reportsController } from './reports.controller';
import { authenticate, authorize } from '../../middlewares/authenticate';

const router = Router();

router.use(authenticate, authorize('admin'));

router.get('/sales', reportsController.sales.bind(reportsController));
router.get('/top-menus', reportsController.topMenus.bind(reportsController));
router.get('/by-channel', reportsController.byChannel.bind(reportsController));

export default router;
