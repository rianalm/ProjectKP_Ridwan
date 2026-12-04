export interface Menu {
  id: string;
  name: string;
  description?: string;
  price: number;
  imageUrl?: string;
  isAvailable: boolean;
  stockCount?: number | null;
  category: { id: string; name: string; displayOrder: number };
}

export interface MenuCategory {
  id: string;
  name: string;
  description?: string;
  displayOrder: number;
  isActive: boolean;
}

export interface CartItem {
  menuId: string;
  name: string;
  price: number;
  quantity: number;
  imageUrl?: string;
  notes?: string;
}

export interface TableInfo {
  id: string;
  tableNumber: string;
  capacity: number;
  status: string;
}

export interface QrSessionData {
  sessionId: string;
  table: TableInfo;
  expiresAt: string;
}

export interface OrderItem {
  id: string;
  menuName: string;
  menuPrice: number;
  quantity: number;
  subtotal: number;
  notes?: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  status: string;
  subtotal: number;
  taxAmount: number;
  totalAmount: number;
  orderItems: OrderItem[];
  payment?: Payment;
}

export interface Payment {
  id: string;
  status: string;
  paymentMethod: string;
  amount: number;
  snapToken?: string;
  paymentUrl?: string;
}

export interface Setting {
  key: string;
  value: string;
  label: string;
}
