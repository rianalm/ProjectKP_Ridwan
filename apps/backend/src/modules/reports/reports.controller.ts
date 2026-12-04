import { Request, Response } from 'express';
import { reportsService } from './reports.service';
import { sendSuccess } from '../../utils/response';

export class ReportsController {
  async sales(req: Request, res: Response): Promise<void> {
    const result = await reportsService.getSalesReport({
      startDate: req.query.startDate as string,
      endDate: req.query.endDate as string,
    });
    sendSuccess(res, result);
  }

  async topMenus(req: Request, res: Response): Promise<void> {
    const result = await reportsService.getTopMenus({
      startDate: req.query.startDate as string,
      endDate: req.query.endDate as string,
      limit: req.query.limit ? parseInt(req.query.limit as string, 10) : 10,
    });
    sendSuccess(res, result);
  }

  async byChannel(req: Request, res: Response): Promise<void> {
    const result = await reportsService.getByChannel({
      startDate: req.query.startDate as string,
      endDate: req.query.endDate as string,
    });
    sendSuccess(res, result);
  }
}

export const reportsController = new ReportsController();
