import { create } from 'zustand';
import type { Menu } from '../types';

export interface PosCartItem {
  menuId: string;
  name: string;
  price: number;
  quantity: number;
  notes?: string;
  imageUrl?: string;
}

interface PosCartStore {
  items: PosCartItem[];
  selectedTableId: string | null;
  orderType: 'dine_in' | 'take_away';
  customerName: string;
  notes: string;
  addItem: (menu: Menu) => void;
  removeItem: (menuId: string) => void;
  updateQty: (menuId: string, qty: number) => void;
  setTableId: (id: string | null) => void;
  setOrderType: (t: 'dine_in' | 'take_away') => void;
  setCustomerName: (n: string) => void;
  setNotes: (n: string) => void;
  clearCart: () => void;
  getSubtotal: () => number;
  getItemCount: () => number;
}

export const usePosCartStore = create<PosCartStore>((set, get) => ({
  items: [],
  selectedTableId: null,
  orderType: 'dine_in',
  customerName: '',
  notes: '',

  addItem: (menu) => {
    set((s) => {
      const existing = s.items.find((i) => i.menuId === menu.id);
      if (existing) {
        return { items: s.items.map((i) => i.menuId === menu.id ? { ...i, quantity: i.quantity + 1 } : i) };
      }
      return { items: [...s.items, { menuId: menu.id, name: menu.name, price: Number(menu.price), quantity: 1, imageUrl: menu.imageUrl }] };
    });
  },
  removeItem: (menuId) => set((s) => ({ items: s.items.filter((i) => i.menuId !== menuId) })),
  updateQty: (menuId, qty) => {
    if (qty <= 0) { get().removeItem(menuId); return; }
    set((s) => ({ items: s.items.map((i) => i.menuId === menuId ? { ...i, quantity: qty } : i) }));
  },
  setTableId: (id) => set({ selectedTableId: id }),
  setOrderType: (t) => set({ orderType: t }),
  setCustomerName: (n) => set({ customerName: n }),
  setNotes: (n) => set({ notes: n }),
  clearCart: () => set({ items: [], selectedTableId: null, customerName: '', notes: '', orderType: 'dine_in' }),
  getSubtotal: () => get().items.reduce((s, i) => s + i.price * i.quantity, 0),
  getItemCount: () => get().items.reduce((s, i) => s + i.quantity, 0),
}));
