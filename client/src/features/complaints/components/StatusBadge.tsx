import { label, type Status } from '../complaintApi';
export function StatusBadge({ status }: { status: Status }) {
  return <span className={`badge ${status === 'RESOLVED' ? 'bg-green-50 text-green-900' : status === 'IN_PROGRESS' ? 'bg-amber-50 text-amber-900' : 'bg-neutral-100 text-ink'}`}>{label(status)}</span>;
}