import { request } from '../../api/http';
export const categories = ['PLUMBING', 'ELECTRICAL', 'CLEANING', 'FURNITURE', 'OTHER'] as const;
export const statuses = ['OPEN', 'IN_PROGRESS', 'RESOLVED'] as const;
export const priorities = ['LOW', 'MEDIUM', 'HIGH'] as const;
export type Category = typeof categories[number];
export type Status = typeof statuses[number];
export type Priority = typeof priorities[number];
export interface ComplaintInput { title: string; description: string; category: Category; location: string; communitySummary?: string }
export interface History { id: string; fromStatus: Status | null; toStatus: Status; note: string | null; createdAt: string; actor?: { name: string; role: string } }
export interface Complaint extends Omit<ComplaintInput, 'communitySummary'> {
  communitySummary?: string | null;
  id: string; residentFirstName?: string; roomNumberSnapshot: string; status: Status; priority: Priority; version: number;
  createdAt: string; updatedAt: string; resolvedAt: string | null; isOverdue: boolean;
  history?: History[]; resident?: { name: string; email: string; roomNumber: string | null };
}
export interface CommunityComplaint {
  id: string; category: Category; status: Status; priority: Priority; createdAt: string;
  communitySummary: string | null; isMine: boolean; isOverdue: boolean;
}
export const label = (value: string) => value.replaceAll('_', ' ').toLowerCase().replace(/^./, c => c.toUpperCase());
export const formatDate = (value: string) => new Date(value).toLocaleString();
export const complaintApi = {
  summary: () => request<{ data: Record<Status | 'total' | 'overdue', number>; meta: { serverNow: string } }>('/complaints/summary'),
  list: (params: URLSearchParams) => request<{ data: Complaint[]; meta: { page: number; pageSize: number; total: number; serverNow: string } }>(`/complaints?${params}`),
  community: (params: URLSearchParams) => request<{ data: CommunityComplaint[]; meta: { page: number; pageSize: number; total: number; serverNow: string } }>(`/complaints/community?${params}`),
  detail: (id: string) => request<{ data: Complaint }>(`/complaints/${id}`),
  create: (input: ComplaintInput, token: string) => request<{ data: Complaint }>('/complaints', { method: 'POST', headers: { 'X-CSRF-Token': token }, body: JSON.stringify(input) }),
  update: (id: string, field: 'priority' | 'status', input: { expectedVersion: number; priority?: Priority; status?: Status; note?: string }, token: string) => request<{ data: Complaint }>(`/complaints/${id}/${field}`, { method: 'PATCH', headers: { 'X-CSRF-Token': token }, body: JSON.stringify(input) }),
};
