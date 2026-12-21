import { useState, type FormEvent } from 'react';
import { Link, Navigate, useSearchParams } from 'react-router-dom';
import { useAuth } from './AuthProvider';
import type { Role } from './authApi';
import { ErrorState } from '../../components/ErrorState';
import { LoadingState } from '../../components/LoadingState';

export function LoginPage() {
  const auth = useAuth();
  const [params] = useSearchParams();
  const [role, setRole] = useState<Role>(params.get('role') === 'caretaker' ? 'CARETAKER' : 'RESIDENT');
  const [error, setError] = useState<unknown>();
  const [busy, setBusy] = useState(false);
  if (auth.loading) return <main tabIndex={-1} className="auth-shell"><LoadingState /></main>;
  if (auth.session) return <Navigate to="/dashboard" replace />;
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setBusy(true); setError(undefined);
    try { await auth.login(String(data.get('email')), String(data.get('password')), role); }
    catch (e) { setError(e); } finally { setBusy(false); }
  }
  return <main tabIndex={-1} className="auth-shell"><Link to="/" className="brand mb-4">Hostel Buddy</Link><div className="card space-y-6"><div><h1>Sign in</h1><p className="text-muted mt-2">Welcome back to Hostel Buddy.</p></div>
    <form className="space-y-4" onSubmit={submit}>
      {error !== undefined && <ErrorState error={error} />}
      <label>Account role<select value={role} onChange={e => setRole(e.target.value as Role)}><option value="RESIDENT">Resident</option><option value="CARETAKER">Caretaker</option></select></label>
      <label>Email<input name="email" type="email" autoComplete="email" required maxLength={254} /></label>
      <label>Password<input name="password" type="password" autoComplete="current-password" required maxLength={128} /></label>
      <button className="btn-primary w-full" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
    </form><p className="text-muted text-sm">New to Hostel Buddy? <Link to={`/register?role=${role.toLowerCase()}`}>Create an account</Link></p>
  </div></main>;
}