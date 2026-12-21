import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { authApi, type Role } from './authApi';
import { ErrorState } from '../../components/ErrorState';

export function RegisterPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [role, setRole] = useState<Role>(params.get('role') === 'caretaker' ? 'CARETAKER' : 'RESIDENT');
  const [error, setError] = useState<unknown>();
  const [busy, setBusy] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const fields = { name: String(data.get('name')), email: String(data.get('email')), password: String(data.get('password')) };
    setBusy(true); setError(undefined);
    try {
      await authApi.register(role === 'CARETAKER'
        ? { ...fields, role, inviteCode: String(data.get('inviteCode')) }
        : { ...fields, role, roomNumber: String(data.get('roomNumber')) });
      navigate(`/login?role=${role.toLowerCase()}`, { replace: true });
    } catch (e) { setError(e); } finally { setBusy(false); }
  }
  return <main tabIndex={-1} className="auth-shell"><Link to="/" className="brand mb-4">Hostel Buddy</Link><div className="card space-y-6"><div><h1>Create an account</h1><p className="text-muted mt-2">Choose the role that matches your hostel.</p></div>
    <form className="space-y-4" onSubmit={submit}>
      {error !== undefined && <ErrorState error={error} />}
      <label>Account role<select value={role} onChange={e => setRole(e.target.value as Role)}><option value="RESIDENT">Resident</option><option value="CARETAKER">Caretaker</option></select></label>
      <label>Name<input name="name" autoComplete="name" required minLength={2} maxLength={80} /></label>
      <label>Email<input name="email" type="email" autoComplete="email" required maxLength={254} /></label>
      {role === 'RESIDENT' ? <label>Room number<input name="roomNumber" required maxLength={20} /></label> : <div><label>Caretaker invitation code<input name="inviteCode" type="password" autoComplete="off" required maxLength={128} aria-describedby="invite-hint" /></label><p id="invite-hint" className="text-sm text-muted mt-1">Ask your hostel administrator for the invitation code.</p></div>}
      <div><label>Password<input name="password" type="password" autoComplete="new-password" required minLength={12} maxLength={128} aria-describedby="password-hint" /></label><p id="password-hint" className="text-sm text-muted mt-1">At least 12 characters.</p></div>
      <button className="btn-primary w-full" disabled={busy}>{busy ? 'Creating account…' : 'Create account'}</button>
    </form><p className="text-muted text-sm">Already registered? <Link to={`/login?role=${role.toLowerCase()}`}>Sign in</Link></p>
  </div></main>;
}