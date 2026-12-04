import pino from 'pino';
import { env } from '../config/env';

/**
 * Application logger using Pino.
 * In development: pretty-printed with timestamps.
 * In production: JSON structured logs for log aggregators.
 */
export const logger = pino({
  level: env.isDev() ? 'debug' : 'info',
  transport: env.isDev()
    ? {
        target: 'pino-pretty',
        options: {
          colorize: true,
          translateTime: 'SYS:yyyy-mm-dd HH:MM:ss',
          ignore: 'pid,hostname',
        },
      }
    : undefined,
});

export default logger;
