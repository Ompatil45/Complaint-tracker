import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { useAuth } from '../auth/AuthProvider';
import { complaintApi, label } from './complaintApi';
import { queryKeys } from './queryKeys';
import { LoadingState } from '../../components/LoadingState';
import { EmptyState } from '../../components/EmptyState';
import { ErrorState } from '../../components/ErrorState';
import { ComplaintCard } from './components/ComplaintCard';
import { CommunityDashboard } from './CommunityDashboard';

const filters = ['All', 'OPEN', 'IN_PROGRESS', 'RESOLVED', 'overdue'] as const;
type Filter = typeof filters[number];
const params = new URLSearchParams({ pageSize: '20' });

export function DashboardPage() {
  const { session } = useAuth();
  return session?.user.role === 'RESIDENT' ? <CommunityDashboard /> : <CaretakerDashboard />;
}

function CaretakerDashboard() {
  const { session } = useAuth();
  const [filter, setFilter] = useState<Filter>('All');
  const firstName = session?.user.name.trim().split(/\s+/)[0] || 'there';
  const listPath = '/caretaker/complaints';
  const summary = useQuery({ queryKey: queryKeys.summary, queryFn: complaintApi.summary, refetchInterval: 10_000 });
  const recent = useQuery({ queryKey: queryKeys.list(params.toString()), queryFn: () => complaintApi.list(params), refetchInterval: 10_000 });
  const rows = recent.data?.data.filter(row => filter === 'All' || (filter === 'overdue' ? row.isOverdue : row.status === filter)) ?? [];
  const numbers = summary.data?.data;

  return <>
    <section className="dashboard-intro">
      <div className="min-w-0 space-y-2">
        <p className="text-sm font-medium text-muted">Caretaker dashboard</p>
        <h1>Dashboard</h1>
        <p className="text-muted">Welcome, {firstName}. Review incoming complaints and keep your hostel running smoothly.</p>
      </div>
      <Link className="btn-primary shrink-0" to={listPath}>Manage complaints <span aria-hidden="true" className="ml-2">→</span></Link>
    </section>
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(260px,320px)]">
      <section className="min-w-0 space-y-4" aria-labelledby="recent-heading">
        <div className="page-heading"><div><h2 id="recent-heading">Incoming complaints</h2><p className="mt-1 text-sm text-muted">Newest first · refreshes automatically</p></div><Link className="btn-secondary" to={listPath}>View all</Link></div>
        <div className="flex flex-wrap gap-2" aria-label="Filter recent complaints">
          {filters.map(item => <button type="button" key={item} aria-pressed={filter === item} className={filter === item ? 'btn-primary' : 'btn-secondary'} onClick={() => setFilter(item)}>{item === 'All' ? 'All' : label(item)}</button>)}
        </div>
        {recent.isPending ? <LoadingState /> : recent.isError ? <ErrorState error={recent.error} retry={() => void recent.refetch()} /> : rows.length ? <div className="grid gap-3">{rows.map(row => <ComplaintCard key={row.id} complaint={row} firstName={row.residentFirstName || 'Resident'} />)}</div> : <EmptyState message={filter === 'All' ? 'No complaints have been submitted yet.' : 'No recent complaints match this filter.'} />}
      </section>
      <aside className="min-w-0 space-y-4" aria-label="Complaint overview">
        <section className="card space-y-5">
          <h2 className="!text-xl">Overview</h2>
          {summary.isPending ? <LoadingState /> : summary.isError ? <ErrorState error={summary.error} retry={() => void summary.refetch()} /> : <>
            <div className="rounded-panel bg-ink p-5 text-white"><p className="text-sm">Total complaints</p><p className="mt-1 font-heading text-5xl tabular-nums">{numbers?.total}</p></div>
            <div className="grid grid-cols-2 gap-3">
              {(['OPEN', 'IN_PROGRESS', 'RESOLVED', 'overdue'] as const).map(key => <button key={key} type="button" aria-pressed={filter === key} onClick={() => setFilter(key)} className="stat-tile"><span className="text-xs font-medium text-muted">{label(key)}</span><span className="font-heading text-3xl tabular-nums">{numbers?.[key]}</span></button>)}
            </div>
            <div className="space-y-2"><div className="flex justify-between gap-2 text-sm"><span>Resolution rate</span><strong>{numbers?.total ? Math.round(numbers.RESOLVED / numbers.total * 100) : 0}%</strong></div><div className="h-2 rounded-full bg-stone-200"><div className="h-full rounded-full bg-ink" style={{ width: `${numbers?.total ? numbers.RESOLVED / numbers.total * 100 : 0}%` }} /></div></div>
          </>}
        </section>
        <section className="card space-y-3"><h2 className="!text-xl">Keep things moving</h2><p className="text-sm leading-relaxed text-muted">Open any complaint card to review the full details, assign a priority, and update its status.</p><Link to={listPath} className="btn-secondary w-full">Open complaint queue</Link></section>
      </aside>
    </div>
  </>;
}