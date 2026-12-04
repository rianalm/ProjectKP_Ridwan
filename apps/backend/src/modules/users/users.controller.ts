import { Request, Response } from 'express';
import { usersService } from './users.service';
import { sendSuccess, sendCreated, sendNotFound } from '../../utils/response';

export class UsersController {
  async list(req: Request, res: Response): Promise<void> {
    const users = await usersService.findAll();
    sendSuccess(res, users);
  }

  async get(req: Request, res: Response): Promise<void> {
    const user = await usersService.findById(req.params.id);
    sendSuccess(res, user);
  }

  async create(req: Request, res: Response): Promise<void> {
    const user = await usersService.create(req.body);
    sendCreated(res, user, 'User created');
  }

  async update(req: Request, res: Response): Promise<void> {
    const user = await usersService.update(req.params.id, req.body);
    sendSuccess(res, user, 'User updated');
  }

  async remove(req: Request, res: Response): Promise<void> {
    await usersService.delete(req.params.id);
    sendSuccess(res, null, 'User deactivated');
  }
}

export const usersController = new UsersController();
