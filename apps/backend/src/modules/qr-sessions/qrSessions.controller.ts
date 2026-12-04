import { Request, Response } from 'express';
import { qrSessionsService } from './qrSessions.service';
import { sendSuccess, sendError } from '../../utils/response';

export class QrSessionsController {
  async validate(req: Request, res: Response): Promise<void> {
    try {
      const result = await qrSessionsService.validateToken(req.params.token);
      sendSuccess(res, result, 'Session valid');
    } catch (err) {
      sendError(res, (err as Error).message, 400);
    }
  }

  async close(req: Request, res: Response): Promise<void> {
    const result = await qrSessionsService.closeSession(req.params.token);
    sendSuccess(res, result, 'Session closed');
  }
}

export const qrSessionsController = new QrSessionsController();
