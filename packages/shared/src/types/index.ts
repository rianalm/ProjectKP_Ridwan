// ============================================================
// Shared Types — used by both frontend apps and backend
// ============================================================

export type UserRole = 'admin' | 'kasir' | 'dapur';

export type TableStatus = 'available' | 'occupied' | 'reserved';

export type OrderSource = 'qr_self_order' | 'pos_manual';

export type OrderType = 'dine_in' | 'take_away';

export type OrderStatus =
  | 'pending'
  | 'confirmed'
  | 'preparing'
  | 'ready'
  | 'completed'
  | 'cancelled';

export type PaymentMethod = 'cash' | 'qris' | 'transfer' | 'midtrans';

export type PaymentStatus =
  | 'pending'
  | 'paid'
  | 'failed'
  | 'expired'
  | 'refunded';

// ---- API Response wrapper ----
export interface ApiResponse<T = unknown> {
  success: boolean;
  data: T | null;
  message: string;
  errors?: string[];
}

// ---- Pagination ----
export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface PaginatedResponse<T> extends ApiResponse<T[]> {
  meta: PaginationMeta;
}
