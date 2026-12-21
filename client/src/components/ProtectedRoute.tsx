import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../features/auth/AuthProvider';
import { LoadingState } from './LoadingState';
import { ErrorState } from './ErrorState';
export function ProtectedRoute({ role }: { role?: 'RESIDENT' | 'CARETAKER' }) {
  const { session, loading, error, retry } = useAuth();
  if (loading) return <main tabIndex={-1} className="shell py-8"><LoadingState /></main>;
  if (error) return <main tabIndex={-1} className="shell py-8"><ErrorState error={error} retry={retry} /></main>;
  if (!session) return <Navigate to="/login" replace />;
  if (role && session.user.role !== role) return <Navigate to="/dashboard" replace />;
  return <Outlet />;
}
