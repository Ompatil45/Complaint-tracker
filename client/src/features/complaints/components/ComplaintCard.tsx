import { Link } from 'react-router-dom';
import { label, type Complaint, type CommunityComplaint } from '../complaintApi';
import { StatusBadge } from './StatusBadge';

type Props = { complaint: Complaint; firstName: string } | { complaint: CommunityComplaint; firstName?: never };

export function ComplaintCard({ complaint, firstName }: Props) {
  const community = 'isMine' in complaint;
  const canViewDetails = !community || complaint.isMine;
  const content = <>
    <div className="min-w-0 flex-1 space-y-2">
      <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-muted">
        <span className="rounded-control bg-stone-100 px-2 py-1">{label(complaint.category)}</span>
        <StatusBadge status={complaint.status} />
        {complaint.isOverdue && <span className="badge bg-red-50 text-red-900">Overdue</span>}
        {community && complaint.isMine && <span className="badge bg-stone-100 text-ink">Your complaint</span>}
      </div>
      <h3 className="font-heading text-xl font-semibold break-words">{community ? `${label(complaint.category)} complaint` : complaint.title}</h3>
      {community ? complaint.communitySummary && <p className="text-sm leading-relaxed text-muted break-words whitespace-pre-wrap">{complaint.communitySummary}</p> : <p className="line-clamp-2 text-sm leading-relaxed text-muted break-words">{complaint.description}</p>}
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted">
        {!community && <><span><strong className="text-ink font-medium">{firstName}</strong></span><span>Room {complaint.roomNumberSnapshot}</span></>}
        <time dateTime={complaint.createdAt}>{new Date(complaint.createdAt).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })}</time>
      </div>
    </div>
    <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 sm:flex-col sm:items-end sm:justify-center">
      <span className={`badge ${complaint.priority === 'HIGH' ? 'bg-red-50 text-red-900' : complaint.priority === 'MEDIUM' ? 'bg-amber-50 text-amber-900' : 'bg-stone-100 text-ink'}`}>{label(complaint.priority)} priority</span>
      {canViewDetails && <span className="text-sm font-semibold">View details <span aria-hidden="true" className="inline-block transition-transform group-hover:translate-x-1">→</span></span>}
    </div>
  </>;
  return canViewDetails ? <Link to={`/complaints/${complaint.id}`} className="complaint-card group">{content}</Link> : <article className="complaint-card">{content}</article>;
}
