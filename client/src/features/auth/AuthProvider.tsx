import { createContext, useContext, type ReactNode } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { authApi, type Role, type Session } from './authApi';
import { ApiError } from '../../api/http';

const AuthContext = createContext<{
  session: Session | null; loading: boolean; error: Error | null; retry: () => void;
  login: (email: string, password: string, role?: Role) => Promise<void>; logout: () => Promise<void>;
} | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const client = useQueryClient();
  const query = useQuery({ queryKey: ['session'], queryFn: async () => {
    try { return (await authApi.me()).data; }
    catch (error) { if (error instanceof ApiError && error.status === 401) return null; throw error; }
  }, retry: false });
  return <AuthContext.Provider value={{
    session: query.data ?? null, loading: query.isPending, error: query.error, retry: () => { void query.refetch(); },
    login: async (email, password, role) => {
      const { data } = await authApi.login({ email, password, role });
      await client.cancelQueries();
      client.removeQueries({ queryKey: ['complaints'] });
      client.setQueryData(['session'], data);
    },
    logout: async () => {
      if (query.data) await authApi.logout(query.data.csrfToken);
      await client.cancelQueries();
      client.removeQueries({ queryKey: ['complaints'] });
      client.setQueryData(['session'], null);
    },
  }}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const auth = useContext(AuthContext);
  if (!auth) throw new Error('AuthProvider is required.');
  return auth;
}
