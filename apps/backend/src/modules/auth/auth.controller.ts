import { Request, Response } from 'express';
import { authService } from './auth.service';
import { sendSuccess, sendError } from '../../utils/response';

export class AuthController {
  async login(req: Request, res: Response): Promise<void> {
    try {
      const result = await authService.login(req.body);
      sendSuccess(res, result, 'Login successful');
    } catch (err) {
      sendError(res, (err as Error).message, 401);
    }
  }

  async me(req: Request, res: Response): Promise<void> {
    const profile = await authService.getProfile(req.user!.userId);
    sendSuccess(res, profile);
  }

  logout(_req: Request, res: Response): void {
    // JWT is stateless — client drops the token.
    // In a production system you'd blacklist the token in Redis.
    sendSuccess(res, null, 'Logged out successfully');
  }
}

export const authController = new AuthController();
