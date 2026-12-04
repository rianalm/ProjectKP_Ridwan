// ============================================================
// Shared Constants
// ============================================================

export const ORDER_STATUS_FLOW: Record<string, string[]> = {
  pending: ['confirmed', 'cancelled'],
  confirmed: ['preparing', 'cancelled'],
  preparing: ['ready'],
  ready: ['completed'],
  completed: [],
  cancelled: [],
};

export const TAX_RATE = 0.11; // PPN 11% — configurable via admin settings

export const QR_SESSION_EXPIRE_HOURS = 8; // session expires after 8 hours of inactivity

export const ORDER_NUMBER_PREFIX = 'ORD';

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
