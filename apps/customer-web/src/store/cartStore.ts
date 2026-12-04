import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { CartItem } from '../types';

interface CartStore {
  items: CartItem[];
  sessionToken: string | null;
  sessionTableNumber: string | null;
  sessionTableId: string | null;
  /** Riwayat orderId dalam sesi QR ini */
  orderHistory: string[];
  addItem: (item: Omit<CartItem, 'quantity'> & { quantity?: number }) => void;
  removeItem: (menuId: string) => void;
  updateQuantity: (menuId: string, quantity: number) => void;
  clearCart: () => void;
  setSession: (token: string, tableNumber: string, tableId: string) => void;
  /** Tambah orderId ke history setelah order berhasil dibuat */
  addOrderToHistory: (orderId: string) => void;
  /** Hapus history (dipanggil saat sesi QR berubah / meja baru) */
  clearHistory: () => void;
  getTotal: () => number;
  getItemCount: () => number;
}

export const useCartStore = create<CartStore>()(
  persist(
    (set, get) => ({
      items: [],
      sessionToken: null,
      sessionTableNumber: null,
      sessionTableId: null,
      orderHistory: [],

      addItem: (item) => {
        set((state) => {
          const existing = state.items.find((i) => i.menuId === item.menuId);
          if (existing) {
            return {
              items: state.items.map((i) =>
                i.menuId === item.menuId
                  ? { ...i, quantity: i.quantity + (item.quantity ?? 1) }
                  : i,
              ),
            };
          }
          return { items: [...state.items, { ...item, quantity: item.quantity ?? 1 }] };
        });
      },

      removeItem: (menuId) =>
        set((state) => ({ items: state.items.filter((i) => i.menuId !== menuId) })),

      updateQuantity: (menuId, quantity) => {
        if (quantity <= 0) {
          get().removeItem(menuId);
          return;
        }
        set((state) => ({
          items: state.items.map((i) =>
            i.menuId === menuId ? { ...i, quantity } : i,
          ),
        }));
      },

      clearCart: () => set({ items: [] }),

      setSession: (token, tableNumber, tableId) => {
        const prev = get().sessionToken;
        // Kalau token berubah (scan QR baru / meja baru) — reset history juga
        if (prev && prev !== token) {
          set({ sessionToken: token, sessionTableNumber: tableNumber, sessionTableId: tableId, orderHistory: [], items: [] });
        } else {
          set({ sessionToken: token, sessionTableNumber: tableNumber, sessionTableId: tableId });
        }
      },

      addOrderToHistory: (orderId) =>
        set((state) => ({
          orderHistory: state.orderHistory.includes(orderId)
            ? state.orderHistory
            : [...state.orderHistory, orderId],
        })),

      clearHistory: () => set({ orderHistory: [] }),

      getTotal: () =>
        get().items.reduce((sum, item) => sum + item.price * item.quantity, 0),

      getItemCount: () =>
        get().items.reduce((sum, item) => sum + item.quantity, 0),
    }),
    { name: 'kp-cart' },
  ),
);
