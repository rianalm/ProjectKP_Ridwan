import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore';
import { authApi } from '../../services/api';
import {
  LayoutDashboard, ChefHat, Settings, LogOut, Coffee,
  BarChart3, Users, TableProperties, Utensils,
} from 'lucide-react';
import { clsx } from 'clsx';

interface NavItem { to: string; label: string; icon: React.ReactNode; roles: string[] }

const NAV_ITEMS: NavItem[] = [
  { to: '/kasir', label: 'Kasir', icon: <LayoutDashboard size={20} />, roles: ['admin', 'kasir'] },
  { to: '/kitchen', label: 'Dapur', icon: <ChefHat size={20} />, roles: ['admin', 'kasir', 'dapur'] },
  { to: '/admin/menus', label: 'Menu', icon: <Utensils size={20} />, roles: ['admin'] },
  { to: '/admin/tables', label: 'Meja', icon: <TableProperties size={20} />, roles: ['admin', 'kasir'] },
  { to: '/admin/reports', label: 'Laporan', icon: <BarChart3 size={20} />, roles: ['admin'] },
  { to: '/admin/users', label: 'Pengguna', icon: <Users size={20} />, roles: ['admin'] },
  { to: '/admin/settings', label: 'Pengaturan', icon: <Settings size={20} />, roles: ['admin'] },
];

export default function AppLayout() {
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();

  const handleLogout = async () => {
    try { await authApi.logout(); } catch { /* ignore */ }
    logout();
    navigate('/login');
  };

  const visibleNav = NAV_ITEMS.filter((n) => user && n.roles.includes(user.role));

  return (
    <div className="flex h-screen bg-gray-50 overflow-hidden">
      {/* Sidebar */}
      <aside className="w-60 flex flex-col shrink-0" style={{ background: 'linear-gradient(180deg, #0f2540 0%, #1e3a5f 100%)' }}>
        {/* Logo */}
        <div className="px-5 py-5 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: 'linear-gradient(135deg, #fbbf24, #f59e0b)' }}>
              <Coffee size={20} className="text-white" />
            </div>
            <div>
              <p className="font-extrabold text-sm leading-tight text-white">KopiLuvium</p>
              <p className="text-white/40 text-xs capitalize">{user?.role}</p>
            </div>
          </div>
        </div>

        {/* Nav */}
        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {visibleNav.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                clsx('flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold transition-colors', {
                  'bg-white/15 text-white border border-white/20': isActive,
                  'text-white/50 hover:bg-white/10 hover:text-white': !isActive,
                })
              }
            >
              {item.icon}
              {item.label}
            </NavLink>
          ))}
        </nav>

        {/* User + logout */}
        <div className="px-3 py-4 border-t border-white/10">
          <div className="px-3 py-2 mb-2">
            <p className="text-sm font-semibold text-white truncate">{user?.name}</p>
            <p className="text-xs text-white/40 truncate">{user?.email}</p>
          </div>
          <button
            onClick={handleLogout}
            className="flex items-center gap-3 w-full px-3 py-2.5 rounded-xl text-sm font-medium text-white/50 hover:bg-white/10 hover:text-red-400 transition-colors"
          >
            <LogOut size={20} />
            Logout
          </button>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 overflow-y-auto">
        <Outlet />
      </main>
    </div>
  );
}
