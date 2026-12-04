import { Request, Response } from 'express';
import path from 'path';
import { menusService } from './menus.service';
import { menuCategoriesService } from './menuCategories.service';
import { sendSuccess, sendCreated } from '../../utils/response';
import { env } from '../../config/env';

export class MenusController {
  async list(req: Request, res: Response): Promise<void> {
    const onlyAvailable = req.query.available === 'true';
    const menus = await menusService.findAll(onlyAvailable);
    sendSuccess(res, menus);
  }

  async get(req: Request, res: Response): Promise<void> {
    const menu = await menusService.findById(req.params.id);
    sendSuccess(res, menu);
  }

  async create(req: Request, res: Response): Promise<void> {
    const imageUrl = req.file
      ? `${env.APP_URL}/uploads/menus/${req.file.filename}`
      : undefined;

    // Parse price to number (comes as string from multipart form)
    const body = {
      ...req.body,
      price: parseFloat(req.body.price),
      stockCount: req.body.stockCount ? parseInt(req.body.stockCount, 10) : null,
      isAvailable: req.body.isAvailable !== 'false',
    };

    const menu = await menusService.create(body, imageUrl);
    sendCreated(res, menu, 'Menu item created');
  }

  async update(req: Request, res: Response): Promise<void> {
    const imageUrl = req.file
      ? `${env.APP_URL}/uploads/menus/${req.file.filename}`
      : undefined;

    const body = { ...req.body };
    if (body.price) body.price = parseFloat(body.price);
    if (body.stockCount !== undefined) body.stockCount = body.stockCount ? parseInt(body.stockCount, 10) : null;

    const menu = await menusService.update(req.params.id, body, imageUrl);
    sendSuccess(res, menu, 'Menu item updated');
  }

  async remove(req: Request, res: Response): Promise<void> {
    await menusService.delete(req.params.id);
    sendSuccess(res, null, 'Menu item deleted');
  }
}

export class MenuCategoriesController {
  async list(req: Request, res: Response): Promise<void> {
    const onlyActive = req.query.active === 'true';
    const cats = await menuCategoriesService.findAll(onlyActive);
    sendSuccess(res, cats);
  }

  async get(req: Request, res: Response): Promise<void> {
    const cat = await menuCategoriesService.findById(req.params.id);
    sendSuccess(res, cat);
  }

  async create(req: Request, res: Response): Promise<void> {
    const cat = await menuCategoriesService.create(req.body);
    sendCreated(res, cat, 'Category created');
  }

  async update(req: Request, res: Response): Promise<void> {
    const cat = await menuCategoriesService.update(req.params.id, req.body);
    sendSuccess(res, cat, 'Category updated');
  }

  async remove(req: Request, res: Response): Promise<void> {
    await menuCategoriesService.delete(req.params.id);
    sendSuccess(res, null, 'Category deleted');
  }
}

export const menusController = new MenusController();
export const menuCategoriesController = new MenuCategoriesController();
