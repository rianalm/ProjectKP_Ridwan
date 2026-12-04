import { Router } from 'express';
import { menuCategoriesController } from './menus.controller';
import { authenticate, authorize } from '../../middlewares/authenticate';
import { validate } from '../../middlewares/validate';
import { CreateMenuCategorySchema, UpdateMenuCategorySchema } from './menus.schema';

const router = Router();

router.get('/', menuCategoriesController.list.bind(menuCategoriesController));
router.get('/:id', menuCategoriesController.get.bind(menuCategoriesController));

router.post('/', authenticate, authorize('admin'), validate(CreateMenuCategorySchema), menuCategoriesController.create.bind(menuCategoriesController));
router.put('/:id', authenticate, authorize('admin'), validate(UpdateMenuCategorySchema), menuCategoriesController.update.bind(menuCategoriesController));
router.delete('/:id', authenticate, authorize('admin'), menuCategoriesController.remove.bind(menuCategoriesController));

export default router;
