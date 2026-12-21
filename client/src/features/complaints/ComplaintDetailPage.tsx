import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useParams } from 'react-router-dom';
import { useEffect, useRef } from 'react';
import { useAuth } from '../auth/AuthProvider';
import { complaintApi, formatDate, label, priorities, type Priority, type Status } from './complaintApi';
import { queryKeys } from './queryKeys';
import { LoadingState } from '../../components/LoadingState';
import { ErrorState } from '../../components/ErrorState';
import { StatusBadge } from './components/StatusBadge';
import { StatusHistory } from './components/StatusHistory';
export function ComplaintDetailPage() {
  const { id = '' } = useParams();
  const { session } = useAuth();
  const client = useQueryClient();
  const updateStatus = useRef<HTMLParagraphElement>(null);
  const priorityButton = useRef<HTMLButtonElement>(null);
  const statusButton = useRef<HTMLButtonElement>(null);
  const query = useQuery({ queryKey: queryKeys.detail(id), queryFn: () => complaintApi.detail(id) });
  const mutation = useMutation({
    mutationFn: (input: { priority: Priority } | { status: Status; note: string }) => complaintApi.update(id, 'priority' in input ? 'priority' : 'status', { ...input, expectedVersion: query.data!.data.version }, session!.csrfToken),
    onSuccess: async result => { client.setQueryData(queryKeys.detail(id), result); await client.invalidateQueries({ queryKey: queryKeys.all }); },
  });
  useEffect(() => {
    if ((!mutation.isSuccess && !mutation.isError) || !mutation.variables) return;
    if ('priority' in mutation.variables) priorityButton.current?.focus();
    else if (mutation.isSuccess) updateStatus.current?.focus();
    else statusButton.current?.focus();
  }, [mutation.isSuccess, mutation.isError, mutation.variables]);
  if (query.isPending) return <LoadingState />;
  if (query.isError) return <ErrorState error={query.error} retry={() => void query.refetch()} />;
  const row = query.data.data;
  return <><div className="page-heading"><h1>{row.title}</h1><div className="flex flex-wrap gap-2"><StatusBadge status={row.status} />{row.isOverdue && <span className="badge bg-red-50 text-red-900">Overdue</span>}</div></div>
    <div className="grid gap-6 lg:grid-cols-[2fr_1fr]"><section className="card space-y-6"><h2>Complaint details</h2><dl className="grid gap-4 sm:grid-cols-2">{Object.entries({ Category: label(row.category), Location: row.location, Room: row.roomNumberSnapshot, Priority: label(row.priority), Submitted: formatDate(row.createdAt), ...(row.resident ? { Resident: row.resident.name, Email: row.resident.email } : {}) }).map(([key,value]) => <div key={key}><dt className="text-sm text-muted">{key}</dt><dd className="mt-1 break-words">{value}</dd></div>)}</dl><div><h2 className="!text-xl mb-2">Description</h2><p className="whitespace-pre-wrap break-words">{row.description}</p></div></section><StatusHistory history={row.history || []} /></div>
    {session?.user.role === 'CARETAKER' && <section className="card space-y-5"><h2>Manage complaint</h2><p ref={updateStatus} tabIndex={-1} role="status" className={mutation.isSuccess ? 'text-green-900' : 'sr-only'}>{mutation.isSuccess ? 'Complaint updated.' : ''}</p>{mutation.isError && <ErrorState error={mutation.error} retry={() => void query.refetch()} />}
      <form className="flex flex-wrap items-end gap-3" onSubmit={event => { event.preventDefault(); mutation.mutate({ priority: new FormData(event.currentTarget).get('priority') as Priority }); }}><label className="grow">Priority<select key={row.version} name="priority" defaultValue={row.priority}>{priorities.map(item => <option key={item} value={item}>{label(item)}</option>)}</select></label><button ref={priorityButton} className="btn-secondary" disabled={mutation.isPending}>Save priority</button></form>
      {row.status !== 'RESOLVED' && <form key={row.status} className="space-y-3" onSubmit={event => { event.preventDefault(); mutation.mutate({ status: row.status === 'OPEN' ? 'IN_PROGRESS' : 'RESOLVED', note: String(new FormData(event.currentTarget).get('note')) }); }}><label>{row.status === 'OPEN' ? 'Note (optional)' : 'Resolution note'}<textarea name="note" rows={3} required={row.status === 'IN_PROGRESS'} maxLength={2000} /></label><button ref={statusButton} className="btn-primary" disabled={mutation.isPending}>{row.status === 'OPEN' ? 'Mark in progress' : 'Resolve complaint'}</button></form>}
    </section>}
  </>;
}