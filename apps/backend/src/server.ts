import http from 'http';
import app from './app';
import { env } from './config/env';
import { prisma } from './config/database';
import { logger } from './utils/logger';
import { initSocket } from './socket';

const server = http.createServer(app);

// Attach Socket.io to HTTP server
initSocket(server);

async function startServer(): Promise<void> {
  try {
    // Verify database connection before accepting traffic
    await prisma.$connect();
    logger.info('✅ Database connected');

    server.listen(env.PORT, () => {
      logger.info(`🚀 Server running on port ${env.PORT} [${env.NODE_ENV}]`);
      logger.info(`   API:      http://localhost:${env.PORT}/api`);
      logger.info(`   Health:   http://localhost:${env.PORT}/health`);
    });
  } catch (error) {
    logger.error(error, '❌ Failed to start server');
    await prisma.$disconnect();
    process.exit(1);
  }
}

// Graceful shutdown
async function shutdown(signal: string): Promise<void> {
  logger.info(`${signal} received — shutting down gracefully`);
  server.close(async () => {
    await prisma.$disconnect();
    logger.info('Server closed');
    process.exit(0);
  });
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
process.on('unhandledRejection', (reason) => {
  logger.error({ reason }, 'Unhandled rejection');
  process.exit(1);
});

startServer();
