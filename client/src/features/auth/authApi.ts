import { request } from '../../api/http';

export type Role = 'RESIDENT' | 'CARETAKER';
export interface User { id: string; name: string; email: string; roomNumber: string | null; role: Role }
export interface Session { user: User; csrfToken: string }
type Registration = { name: string; email: string; password: string } & (
  { role: 'RESIDENT'; roomNumber: string } | { role: 'CARETAKER'; inviteCode: string }
);
export const authApi = {
  me: () => request<{ data: Session }>('/auth/me'),
  login: (input: { email: string; password: string; role?: Role }) => request<{ data: Session }>('/auth/login', { method: 'POST', body: JSON.stringify(input) }),
  register: (input: Registration) => request<{ data: User }>('/auth/register', { method: 'POST', body: JSON.stringify(input) }),
  logout: (token: string) => request<void>('/auth/logout', { method: 'POST', headers: { 'X-CSRF-Token': token }, body: '{}' }),
};