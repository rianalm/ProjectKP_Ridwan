export type UserRole = 'admin' | 'kasir' | 'dapur';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  isActive: boolean;
}

export interface Table {
  id: string;
  tableNumber: string;
  capacity: number;
  status: 'available' | 'occupied' | 'reserved';
  qrSessions?: QrSession[];
}

export interface QrSession {
  id: string;
  sessionToken: string;
  qrCodeUrl?: string;
  expiresAt: string;
  isActive: boolean;
}

export interface MenuCategory {
  id: string;
  name: string;
  description?: string;
  displayOrder: number;
  isActive: boolean;
  _count?: { menus: number };
}

export interface Menu {
  id: string;
  categoryId: string;
  name: string;
  description?: string;
  price: number;
  imageUrl?: string;
  isAvailable: boolean;
  stockCount?: number | null;
  category: MenuCategory;
}

export interface OrderItem {
  id: string;
  menuId: string;
  menuName: string;
  menuPrice: number;
  quantity: number;
  subtotal: number;
  notes?: string;
  menu?: { imageUrl?: string };
}

export type OrderStatus = 'pending' | 'confirmed' | 'preparing' | 'ready' | 'completed' | 'cancelled';
export type OrderSource = 'qr_self_order' | 'pos_manual';

export interface Order {
  id: string;
  orderNumber: string;
  orderSource: OrderSource;
  orderType: 'dine_in' | 'take_away';
  status: OrderStatus;
  subtotal: number;
  taxAmount: number;
  totalAmount: number;
  notes?: string;
  customerName?: string;
  createdAt: string;
  updatedAt: string;
  table?: { id: string; tableNumber: string };
  user?: { id: string; name: string };
  orderItems: OrderItem[];
  payment?: Payment;
}

export interface Payment {
  id: string;
  paymentMethod: string;
  status: string;
  amount: number;
  snapToken?: string;
  paidAt?: string;
}

export interface Setting {
  key: string;
  value: string;
  label: string;
}
