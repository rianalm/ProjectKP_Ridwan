import axios from 'axios';

export const api = axios.create({
  baseURL: '/api',
  headers: { 'Content-Type': 'application/json' },
});

// ---- Menu ----
export const menuApi = {
  getAll: () => api.get('/menus?available=true'),
  getCategories: () => api.get('/menu-categories?active=true'),
};

// ---- QR Session ----
export const qrApi = {
  validate: (token: string) => api.get(`/qr-sessions/validate/${token}`),
};

// ---- Orders ----
export const orderApi = {
  create: (data: unknown) => api.post('/orders', data),
  get: (id: string) => api.get(`/orders/${id}`),
};

// ---- Payments ----
export const paymentApi = {
  initiate: (data: unknown) => api.post('/payments/initiate', data),
  getByOrder: (orderId: string) => api.get(`/payments/${orderId}`),
};

// ---- Settings ----
export const settingsApi = {
  getAll: () => api.get('/settings'),
};
