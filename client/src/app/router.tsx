import { createBrowserRouter, Navigate, Outlet, useLocation, useMatches } from 'react-router-dom';
import { useEffect, useRef } from 'react';
import { ProtectedRoute } from '../components/ProtectedRoute';
import { AppLayout } from '../components/AppLayout';
import { LoginPage } from '../features/auth/LoginPage';
import { RegisterPage } from '../features/auth/RegisterPage';
import { DashboardPage } from '../features/complaints/DashboardPage';
import { MyComplaintsPage } from '../features/complaints/MyComplaintsPage';
import { NewComplaintPage } from '../features/complaints/NewComplaintPage';
import { ComplaintDetailPage } from '../features/complaints/ComplaintDetailPage';
import { CaretakerComplaintsPage } from '../features/complaints/CaretakerComplaintsPage';
import { LandingPage } from '../features/landing/LandingPage';

function RouteAccessibility() {
  const { pathname } = useLocation();
  const previousPath = useRef(pathname);
  const matches = useMatches();
  const title = (matches.at(-1)?.handle as { title?: string } | undefined)?.title;

  useEffect(() => {
    document.title = title ? title + ' | Hostel Buddy' : 'Hostel Buddy';
    if (previousPath.current !== pathname) {
      document.querySelector('main')?.focus();
      previousPath.current = pathname;
    }
  }, [pathname, title]);

  return <Outlet />;
}

export const router = createBrowserRouter([{ element: <RouteAccessibility />, children: [
  { index: true, handle: { title: 'Home' }, element: <LandingPage /> },
  { path: '/login', handle: { title: 'Sign in' }, element: <LoginPage /> }, { path: '/register', handle: { title: 'Create an account' }, element: <RegisterPage /> },
  { element: <ProtectedRoute />, children: [{ element: <AppLayout />, children: [
    { path: 'dashboard', handle: { title: 'Dashboard' }, element: <DashboardPage /> }, { path: 'complaints/:id', handle: { title: 'Complaint details' }, element: <ComplaintDetailPage /> },
    { element: <ProtectedRoute role="RESIDENT" />, children: [{ path: 'my-complaints', handle: { title: 'My complaints' }, element: <MyComplaintsPage /> }, { path: 'complaints/new', handle: { title: 'New complaint' }, element: <NewComplaintPage /> }] },
    { element: <ProtectedRoute role="CARETAKER" />, children: [{ path: 'caretaker/complaints', handle: { title: 'Complaints' }, element: <CaretakerComplaintsPage /> }] },
  ] }] }, { path: '*', element: <Navigate to="/" replace /> },
] }]);
