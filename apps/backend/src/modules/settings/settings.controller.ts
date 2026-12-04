import { Request, Response } from 'express';
import { settingsService } from './settings.service';
import { sendSuccess } from '../../utils/response';

export class SettingsController {
  async list(_req: Request, res: Response): Promise<void> {
    const settings = await settingsService.findAll();
    sendSuccess(res, settings);
  }

  async updateMany(req: Request, res: Response): Promise<void> {
    const updated = await settingsService.updateMany(req.body.settings);
    sendSuccess(res, updated, 'Settings updated');
  }
}

export const settingsController = new SettingsController();
