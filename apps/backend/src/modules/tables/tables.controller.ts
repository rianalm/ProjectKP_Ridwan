import { Request, Response } from 'express';
import { tablesService } from './tables.service';
import { sendSuccess, sendCreated, sendNotFound } from '../../utils/response';

export class TablesController {
  async list(_req: Request, res: Response): Promise<void> {
    const tables = await tablesService.findAll();
    sendSuccess(res, tables);
  }

  async get(req: Request, res: Response): Promise<void> {
    const table = await tablesService.findById(req.params.id);
    sendSuccess(res, table);
  }

  async create(req: Request, res: Response): Promise<void> {
    const table = await tablesService.create(req.body);
    sendCreated(res, table, 'Table created');
  }

  async update(req: Request, res: Response): Promise<void> {
    const table = await tablesService.update(req.params.id, req.body);
    sendSuccess(res, table, 'Table updated');
  }

  async remove(req: Request, res: Response): Promise<void> {
    await tablesService.delete(req.params.id);
    sendSuccess(res, null, 'Table deleted');
  }

  async generateQr(req: Request, res: Response): Promise<void> {
    const result = await tablesService.generateQrSession(req.params.id);
    sendSuccess(res, result, 'QR session generated');
  }

  async getActiveSession(req: Request, res: Response): Promise<void> {
    const session = await tablesService.getActiveSession(req.params.id);
    sendSuccess(res, session);
  }

  async generateAllQr(_req: Request, res: Response): Promise<void> {
    const results = await tablesService.generateAllQrSessions();
    const generated = results.filter((r) => r.status === 'generated').length;
    const skipped   = results.filter((r) => r.status === 'skipped').length;
    sendSuccess(res, results, `${generated} QR dibuat, ${skipped} sudah aktif`);
  }
}

export const tablesController = new TablesController();
