import { formatDate, type History } from '../complaintApi';
import { StatusBadge } from './StatusBadge';
export function StatusHistory({ history }: { history: History[] }) {
  return <section className="card space-y-4"><h2>Status history</h2><ol className="divide-y divide-line">{history.map(item => <li key={item.id} className="space-y-2 py-4"><div className="flex flex-wrap items-center gap-2">{item.fromStatus && <><StatusBadge status={item.fromStatus} /><span aria-hidden="true">→</span></>}<StatusBadge status={item.toStatus} /></div><p className="text-sm text-muted">{formatDate(item.createdAt)}{item.actor && ` · ${item.actor.name}`}</p>{item.note && <p className="whitespace-pre-wrap break-words">{item.note}</p>}</li>)}</ol></section>;
}