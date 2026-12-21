import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { AuthProvider } from '../features/auth/AuthProvider';
const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
export function Providers({ children }: { children: ReactNode }) {
  return <QueryClientProvider client={client}><AuthProvider>{children}</AuthProvider></QueryClientProvider>;
}