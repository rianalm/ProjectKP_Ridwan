import { Request, Response } from 'express';
import { ordersService } from './orders.service';
import { sendSuccess, sendCreated, sendPaginated } from '../../utils/response';
import { getPaginationParams } from '../../utils/pagination';

export class OrdersController {
  async create(req: Request, res: Response): Promise<void> {
    const order = await ordersService.create(req.body, req.user?.userId);
    sendCreated(res, order, 'Order created');
  }

  async list(req: Request, res: Response): Promise<void> {
    const { page, limit, skip } = getPaginationParams(req);
    const { orders, total } = await ordersService.findAll({
      status: req.query.status as string,
      orderSource: req.query.orderSource as string,
      date: req.query.date as string,
      page,
      limit,
      skip,
    });
    sendPaginated(res, orders, total, page, limit);
  }

  async get(req: Request, res: Response): Promise<void> {
    const order = await ordersService.findById(req.params.id);
    sendSuccess(res, order);
  }

  async updateStatus(req: Request, res: Response): Promise<void> {
    const order = await ordersService.updateStatus(req.params.id, req.body);
    sendSuccess(res, order, 'Order status updated');
  }

  async getQueue(_req: Request, res: Response): Promise<void> {
    const queue = await ordersService.getQueue();
    sendSuccess(res, queue);
  }
}

export const ordersController = new OrdersController();
