import { Server as HttpServer } from 'http';
import { Server as SocketServer, Socket } from 'socket.io';
import { env } from '../config/env';
import { logger } from '../utils/logger';
import { SOCKET_EVENTS, ROOMS } from '../config/constants';

let io: SocketServer;

/**
 * Initialise Socket.io and attach to the HTTP server.
 * Called once in server.ts at startup.
 */
export function initSocket(httpServer: HttpServer): SocketServer {
  io = new SocketServer(httpServer, {
    cors: {
      origin: [env.CUSTOMER_APP_URL, env.POS_APP_URL],
      methods: ['GET', 'POST'],
      credentials: true,
    },
  });

  io.on('connection', (socket: Socket) => {
    logger.debug({ socketId: socket.id }, 'Client connected');

    // Client requests to join a room (kasir, kitchen, admin, or table-specific)
    socket.on(SOCKET_EVENTS.JOIN_ROOM, (room: string) => {
      socket.join(room);
      logger.debug({ socketId: socket.id, room }, 'Client joined room');
    });

    socket.on('disconnect', () => {
      logger.debug({ socketId: socket.id }, 'Client disconnected');
    });
  });

  return io;
}

/**
 * Returns the Socket.io instance.
 * Used by service layer to broadcast events.
 */
export function getIo(): SocketServer {
  if (!io) {
    throw new Error('Socket.io not initialised — call initSocket() first');
  }
  return io;
}

/**
 * Broadcast helpers — used by order/payment services.
 */
export const SocketEmitter = {
  /** Notify kasir & kitchen rooms of a new order */
  newOrder(order: unknown): void {
    io.to(ROOMS.KASIR).to(ROOMS.KITCHEN).emit(SOCKET_EVENTS.ORDER_NEW, { order });
  },

  /** Broadcast order status change to all relevant rooms */
  orderStatusUpdate(orderId: string, status: string, tableId?: string): void {
    io.to(ROOMS.KASIR).to(ROOMS.KITCHEN).emit(SOCKET_EVENTS.ORDER_STATUS_UPDATE, {
      orderId,
      status,
    });

    // Also notify the customer's table room if applicable
    if (tableId) {
      io.to(ROOMS.TABLE(tableId)).emit(SOCKET_EVENTS.ORDER_STATUS_UPDATE, {
        orderId,
        status,
      });
    }
  },

  /** Notify customer that payment was confirmed */
  paymentConfirmed(orderId: string, tableId?: string): void {
    io.to(ROOMS.KASIR).emit(SOCKET_EVENTS.PAYMENT_CONFIRMED, { orderId });
    if (tableId) {
      io.to(ROOMS.TABLE(tableId)).emit(SOCKET_EVENTS.PAYMENT_CONFIRMED, { orderId });
    }
  },

  /** Kitchen marks order as ready — notify kasir */
  kitchenOrderReady(orderId: string): void {
    io.to(ROOMS.KASIR).emit(SOCKET_EVENTS.KITCHEN_ORDER_READY, { orderId });
  },
};
