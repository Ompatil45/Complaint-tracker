export const queryKeys = {
  all: ['complaints'] as const,
  summary: ['complaints', 'summary'] as const,
  list: (params: string) => ['complaints', 'list', params] as const,
  community: (filter: string) => ['complaints', 'community', filter] as const,
  detail: (id: string) => ['complaints', 'detail', id] as const,
};
