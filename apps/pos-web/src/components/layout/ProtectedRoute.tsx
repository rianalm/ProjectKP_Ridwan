import { Navigate, Outlet } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore';
import type { UserRole } from '../../types';

interface ProtectedRouteProps {
  allowedRoles?: UserRole[];
}

/**
 * Guards a route subtree.
 *  - Unauthenticated → redirect to /login
 *  - Authenticated but wrong role → redirect to role's default page
 */
export default function ProtectedRoute({ allowedRoles }: ProtectedRouteProps) {
  const { token, user } = useAuthStore();

  if (!token || !user) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    // Redirect each role to their home page
    const home: Record<UserRole, string> = {
      admin: '/kasir',
      kasir: '/kasir',
      dapur: '/kitchen',
    };
    return <Navigate to={home[user.role]} replace />;
  }

  return <Outlet />;
}
