/**
 * Application constants — backend-local copy.
 * Shared types are in packages/shared for frontend consumption.
 */

export const ORDER_STATUS_FLOW: Record<string, string[]> = {
  pending: ['confirmed', 'cancelled'],
  confirmed: ['preparing', 'cancelled'],
  preparing: ['ready'],
  ready: ['completed'],
  completed: [],
  cancelled: [],
};

export const TAX_RATE = 0.11;

export const QR_SESSION_EXPIRE_HOURS = 24 * 365; // 1 tahun — QR permanen sampai di-rotate manual

export const SOCKET_EVENTS = {
  ORDER_NEW: 'order:new',
  ORDER_STATUS_UPDATE: 'order:status_update',
  PAYMENT_CONFIRMED: 'payment:confirmed',
  KITCHEN_ORDER_READY: 'kitchen:order_ready',
  JOIN_ROOM: 'join:room',
} as const;

export const ROOMS = {
  KASIR: 'room:kasir',
  KITCHEN: 'room:kitchen',
  ADMIN: 'room:admin',
  TABLE: (tableId: string) => `room:table:${tableId}`,
} as const;
