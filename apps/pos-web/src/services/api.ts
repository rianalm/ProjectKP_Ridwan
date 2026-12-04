import axios from 'axios';

export const api = axios.create({
  baseURL: '/api',
  headers: { 'Content-Type': 'application/json' },
});

// Attach JWT from local storage on every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('pos_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Redirect to login on 401
api.interceptors.response.use(
  (r) => r,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('pos_token');
      localStorage.removeItem('pos_user');
      window.location.href = '/login';
    }
    return Promise.reject(err);
  },
);

export const authApi = {
  login: (email: string, password: string) => api.post('/auth/login', { email, password }),
  me: () => api.get('/auth/me'),
  logout: () => api.post('/auth/logout'),
};

export const tableApi = {
  getAll: () => api.get('/tables'),
  create: (data: unknown) => api.post('/tables', data),
  update: (id: string, data: unknown) => api.put(`/tables/${id}`, data),
  delete: (id: string) => api.delete(`/tables/${id}`),
  generateQr: (id: string) => api.post(`/tables/${id}/generate-qr`),
  generateAllQr: () => api.post('/tables/generate-all-qr'),
};

export const menuApi = {
  getAll: (available?: boolean) => api.get(`/menus${available ? '?available=true' : ''}`),
  create: (data: FormData) => api.post('/menus', data, { headers: { 'Content-Type': 'multipart/form-data' } }),
  update: (id: string, data: FormData) => api.put(`/menus/${id}`, data, { headers: { 'Content-Type': 'multipart/form-data' } }),
  delete: (id: string) => api.delete(`/menus/${id}`),
};

export const categoryApi = {
  getAll: () => api.get('/menu-categories'),
  create: (data: unknown) => api.post('/menu-categories', data),
  update: (id: string, data: unknown) => api.put(`/menu-categories/${id}`, data),
  delete: (id: string) => api.delete(`/menu-categories/${id}`),
};

export const orderApi = {
  getAll: (params?: Record<string, string>) => api.get('/orders', { params }),
  getQueue: () => api.get('/orders/queue'),
  get: (id: string) => api.get(`/orders/${id}`),
  create: (data: unknown) => api.post('/orders', data),
  updateStatus: (id: string, status: string) => api.patch(`/orders/${id}/status`, { status }),
};

export const paymentApi = {
  initiate: (data: unknown) => api.post('/payments/initiate', data),
  confirmCash: (orderId: string, amountPaid?: number) => api.post('/payments/cash-confirm', { orderId, amountPaid }),
  getByOrder: (orderId: string) => api.get(`/payments/${orderId}`),
};

export const reportApi = {
  sales: (params?: Record<string, string>) => api.get('/reports/sales', { params }),
  topMenus: (params?: Record<string, string>) => api.get('/reports/top-menus', { params }),
  byChannel: (params?: Record<string, string>) => api.get('/reports/by-channel', { params }),
};

export const settingsApi = {
  getAll: () => api.get('/settings'),
  update: (settings: { key: string; value: string; label: string }[]) =>
    api.put('/settings', { settings }),
};

export const userApi = {
  getAll: () => api.get('/users'),
  create: (data: unknown) => api.post('/users', data),
  update: (id: string, data: unknown) => api.put(`/users/${id}`, data),
  delete: (id: string) => api.delete(`/users/${id}`),
};
