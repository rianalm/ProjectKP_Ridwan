import { Router } from 'express';
import { usersController } from './users.controller';
import { authenticate, authorize } from '../../middlewares/authenticate';
import { validate } from '../../middlewares/validate';
import { CreateUserSchema, UpdateUserSchema } from './users.schema';

const router = Router();

router.use(authenticate, authorize('admin'));

router.get('/', usersController.list.bind(usersController));
router.get('/:id', usersController.get.bind(usersController));
router.post('/', validate(CreateUserSchema), usersController.create.bind(usersController));
router.put('/:id', validate(UpdateUserSchema), usersController.update.bind(usersController));
router.delete('/:id', usersController.remove.bind(usersController));

export default router;
