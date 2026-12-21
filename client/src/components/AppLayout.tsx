import { NavLink, Outlet } from 'react-router-dom';
import { useState } from 'react';
import { useAuth } from '../features/auth/AuthProvider';
import { ErrorState } from './ErrorState';

export function AppLayout() {
  const { session, logout } = useAuth();
  const [error, setError] = useState<unknown>();
  const [busy, setBusy] = useState(false);
  const resident = session?.user.role === 'RESIDENT';
  return <>
    <a href="#main-content" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 z-50 btn-secondary">Skip to main content</a>
    <header className="border-b border-line bg-surface">
      <div className="shell flex flex-wrap items-center justify-between gap-x-3 gap-y-3 py-4 sm:gap-x-6">
        <NavLink to="/dashboard" className="brand !text-2xl">Hostel Buddy<span aria-hidden="true" className="ml-1 text-muted">.</span></NavLink>
        <nav aria-label="Main navigation" className="order-3 flex w-full flex-wrap gap-2 lg:order-0 lg:w-auto">
          <NavLink to="/dashboard" end>{resident ? 'Community complaints' : 'Dashboard'}</NavLink>
          {resident ? <><NavLink to="/my-complaints">My complaints</NavLink><NavLink to="/complaints/new">New complaint</NavLink></> : <NavLink to="/caretaker/complaints">Complaints</NavLink>}
          <NavLink to="/">Home</NavLink>
        </nav>
        <div className="flex flex-wrap items-center gap-3">
          <div className="min-w-0 text-right"><p className="text-sm font-medium break-words">{session?.user.name}</p><p className="text-xs text-muted">{resident ? 'Resident' : 'Caretaker'}</p></div>
          <button className="btn-secondary" disabled={busy} onClick={async () => { setBusy(true); setError(undefined); try { await logout(); } catch (e) { setError(e); } finally { setBusy(false); } }}>Sign out</button>
        </div>
      </div>
    </header>
    <main id="main-content" tabIndex={-1} className="shell space-y-6 py-8 sm:py-12">{error !== undefined && <ErrorState error={error} />}<Outlet /></main>
  </>;
}
