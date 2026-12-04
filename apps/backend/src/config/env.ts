import dotenv from 'dotenv';
import path from 'path';

// Load .env from backend root
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

function requireEnv(key: string): string {
  const value = process.env[key];
  if (!value) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
  return value;
}

export const env = {
  NODE_ENV: process.env.NODE_ENV ?? 'development',
  PORT: parseInt(process.env.PORT ?? '5000', 10),

  DATABASE_URL: requireEnv('DATABASE_URL'),

  JWT_SECRET: requireEnv('JWT_SECRET'),
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN ?? '24h',

  MIDTRANS_IS_PRODUCTION: process.env.MIDTRANS_IS_PRODUCTION === 'true',
  MIDTRANS_SERVER_KEY: process.env.MIDTRANS_SERVER_KEY ?? 'SB-Mid-server-CHANGEME',
  MIDTRANS_CLIENT_KEY: process.env.MIDTRANS_CLIENT_KEY ?? 'SB-Mid-client-CHANGEME',

  APP_URL: process.env.APP_URL ?? 'http://localhost:5000',
  CUSTOMER_APP_URL: process.env.CUSTOMER_APP_URL ?? 'http://localhost:5173',
  POS_APP_URL: process.env.POS_APP_URL ?? 'http://localhost:5174',

  UPLOAD_MAX_SIZE_MB: parseInt(process.env.UPLOAD_MAX_SIZE_MB ?? '5', 10),

  isDev(): boolean {
    return this.NODE_ENV === 'development';
  },
  isProd(): boolean {
    return this.NODE_ENV === 'production';
  },
};
