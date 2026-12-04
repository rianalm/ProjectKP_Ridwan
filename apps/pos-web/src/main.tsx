import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import './index.css';

import LoginPage from './pages/LoginPage';
import AppLayout from './components/layout/AppLayout';
import ProtectedRoute from './components/layout/ProtectedRoute';

import KasirPage from './pages/kasir/KasirPage';
import KitchenPage from './pages/kitchen/KitchenPage';
import MenusAdminPage from './pages/admin/MenusAdminPage';
import TablesAdminPage from './pages/admin/TablesAdminPage';
import ReportsPage from './pages/admin/ReportsPage';
import UsersPage from './pages/admin/UsersPage';
import SettingsPage from './pages/admin/SettingsPage';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <BrowserRouter>
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 3000,
          style: { borderRadius: '12px', fontSize: '14px' },
        }}
      />
      <Routes>
        {/* Public */}
        <Route path="/login" element={<LoginPage />} />
        <Route path="/" element={<Navigate to="/kasir" replace />} />

        {/* Protected — kasir + admin */}
        <Route element={<ProtectedRoute allowedRoles={['admin', 'kasir']} />}>
          <Route element={<AppLayout />}>
            <Route path="/kasir" element={<KasirPage />} />
            <Route path="/admin/tables" element={<TablesAdminPage />} />
          </Route>
        </Route>

        {/* Protected — dapur only */}
        <Route element={<ProtectedRoute allowedRoles={['admin', 'kasir', 'dapur']} />}>
          <Route element={<AppLayout />}>
            <Route path="/kitchen" element={<KitchenPage />} />
          </Route>
        </Route>

        {/* Protected — admin only */}
        <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
          <Route element={<AppLayout />}>
            <Route path="/admin/menus" element={<MenusAdminPage />} />
            <Route path="/admin/reports" element={<ReportsPage />} />
            <Route path="/admin/users" element={<UsersPage />} />
            <Route path="/admin/settings" element={<SettingsPage />} />
          </Route>
        </Route>

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/kasir" replace />} />
      </Routes>
    </BrowserRouter>
  </React.StrictMode>,
);
