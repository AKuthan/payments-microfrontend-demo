import { Navigate, Outlet } from 'react-router';
import { useAppSelector } from '../store/hooks';

/** Route guard: renders the child routes for a signed-in user, otherwise redirects to /login. */
export function RequireAuth() {
  const user = useAppSelector((state) => state.auth.user);

  if (!user) {
    return <Navigate to="/login" replace />;
  }
  return <Outlet />;
}
