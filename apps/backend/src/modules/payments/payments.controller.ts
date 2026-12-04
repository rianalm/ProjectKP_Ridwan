import { Request, Response } from 'express';
import { paymentsService } from './payments.service';
import { sendSuccess, sendError } from '../../utils/response';
import { logger } from '../../utils/logger';

export class PaymentsController {
  async initiate(req: Request, res: Response): Promise<void> {
    const result = await paymentsService.initiatePayment(req.body);
    sendSuccess(res, result, 'Payment initiated');
  }

  /**
   * Midtrans calls this endpoint when a payment status changes.
   * Must return 200 OK quickly to acknowledge receipt.
   */
  async webhook(req: Request, res: Response): Promise<void> {
    try {
      const result = await paymentsService.handleWebhook(req.body);
      sendSuccess(res, result);
    } catch (err) {
      logger.error({ err }, 'Webhook error');
      // Still return 200 to prevent Midtrans from retrying on validation errors
      sendError(res, (err as Error).message, 400);
    }
  }

  async confirmCash(req: Request, res: Response): Promise<void> {
    const result = await paymentsService.confirmCash(req.body);
    sendSuccess(res, result, 'Cash payment confirmed');
  }

  async getByOrder(req: Request, res: Response): Promise<void> {
    const payment = await paymentsService.getByOrderId(req.params.orderId);
    sendSuccess(res, payment);
  }

  /**
   * Mock payment endpoint — redirect version (untuk browser langsung)
   */
  async mockPay(req: Request, res: Response): Promise<void> {
    const { orderId } = req.params;
    try {
      await paymentsService.confirmMockPayment(orderId);
      const { env } = await import('../../config/env');
      res.redirect(`${env.CUSTOMER_APP_URL}/order/${orderId}/status`);
    } catch (err) {
      sendError(res, (err as Error).message, 400);
    }
  }

  /**
   * Mock payment endpoint — JSON version (untuk fetch dari frontend)
   */
  async mockPayJson(req: Request, res: Response): Promise<void> {
    const { orderId } = req.params;
    try {
      const result = await paymentsService.confirmMockPayment(orderId);
      sendSuccess(res, result, 'Mock payment confirmed');
    } catch (err) {
      sendError(res, (err as Error).message, 400);
    }
  }
}

export const paymentsController = new PaymentsController();
