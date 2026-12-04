import 'express-async-errors';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import path from 'path';
import { env } from './config/env';
import { errorHandler } from './middlewares/errorHandler';
import { logger } from './utils/logger';

// Route imports
import authRoutes from './modules/auth/auth.routes';
import userRoutes from './modules/users/users.routes';
import tableRoutes from './modules/tables/tables.routes';
import qrSessionRoutes from './modules/qr-sessions/qrSessions.routes';
import menuCategoryRoutes from './modules/menus/menuCategories.routes';
import menuRoutes from './modules/menus/menus.routes';
import orderRoutes from './modules/orders/orders.routes';
import paymentRoutes from './modules/payments/payments.routes';
import reportRoutes from './modules/reports/reports.routes';
import settingRoutes from './modules/settings/settings.routes';

const app = express();

// ---- Security ----
app.use(helmet());
app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (Midtrans webhook, mobile apps, curl)
      if (!origin) return callback(null, true);
      const allowed = [
        env.CUSTOMER_APP_URL,
        env.POS_APP_URL,
        // Allow any ngrok domain for local development
        /\.ngrok-free\.app$/,
        /\.ngrok-free\.dev$/,
        /\.ngrok\.io$/,
        // Allow any local network IP (192.168.x.x, 10.x.x.x, 172.x.x.x)
        /^http:\/\/192\.168\.\d+\.\d+(:\d+)?$/,
        /^http:\/\/10\.\d+\.\d+\.\d+(:\d+)?$/,
        /^http:\/\/172\.(1[6-9]|2\d|3[01])\.\d+\.\d+(:\d+)?$/,
        // Allow localhost variants
        /^http:\/\/localhost(:\d+)?$/,
        /^http:\/\/127\.0\.0\.1(:\d+)?$/,
      ];
      const isAllowed = allowed.some((pattern) =>
        typeof pattern === 'string' ? pattern === origin : pattern.test(origin),
      );
      callback(isAllowed ? null : new Error(`CORS blocked: ${origin}`), isAllowed);
    },
    credentials: true,
  }),
);

// ---- Logging ----
// Bypass ngrok browser warning interstitial for API calls
app.use((_req, res, next) => {
  res.setHeader('ngrok-skip-browser-warning', 'true');
  next();
});

if (env.isDev()) {
  app.use(morgan('dev'));
} else {
  app.use(
    morgan('combined', {
      stream: { write: (msg) => logger.info(msg.trim()) },
    }),
  );
}

// ---- Body parsing ----
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ---- Static files (uploaded images) ----
app.use('/uploads', express.static(path.resolve(__dirname, '../uploads')));

// ---- Health check ----
app.get('/health', (_req, res) => {
  res.json({ success: true, data: { status: 'ok', timestamp: new Date().toISOString() }, message: 'OK' });
});

// ---- API Routes ----
const API = '/api';
app.use(`${API}/auth`, authRoutes);
app.use(`${API}/users`, userRoutes);
app.use(`${API}/tables`, tableRoutes);
app.use(`${API}/qr-sessions`, qrSessionRoutes);
app.use(`${API}/menu-categories`, menuCategoryRoutes);
app.use(`${API}/menus`, menuRoutes);
app.use(`${API}/orders`, orderRoutes);
app.use(`${API}/payments`, paymentRoutes);
app.use(`${API}/reports`, reportRoutes);
app.use(`${API}/settings`, settingRoutes);

// ---- 404 handler ----
app.use((_req, res) => {
  res.status(404).json({ success: false, data: null, message: 'Route not found' });
});

// ---- Global error handler (must be last) ----
app.use(errorHandler);

export default app;
