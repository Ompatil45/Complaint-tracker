import { useSearchParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { complaintApi, categories, statuses, label } from './complaintApi';
import { queryKeys } from './queryKeys';
import { ComplaintTable } from './components/ComplaintTable';
import { LoadingState } from '../../components/LoadingState';
import { ErrorState } from '../../components/ErrorState';
export function MyComplaintsPage({ caretaker = false }: { caretaker?: boolean }) {
  const [params, setParams] = useSearchParams();
  const query = useQuery({ queryKey: queryKeys.list(params.toString()), queryFn: () => complaintApi.list(params) });
  const update = (key: string, value: string) => setParams(previous => {
    const next = new URLSearchParams(previous);
    if (key !== 'page') next.delete('page');
    if (value) next.set(key, value); else next.delete(key);
    return next;
  });
  return <><div className="page-heading"><h1>{caretaker ? 'Complaints' : 'My complaints'}</h1>{!caretaker && <Link className="btn-primary" to="/complaints/new">New complaint</Link>}</div>
    {caretaker && <div className="card grid gap-4 md:grid-cols-3"><label>Search<input type="search" maxLength={100} placeholder="Title or room number" value={params.get('q') || ''} onChange={e => update('q', e.target.value)} /></label><label>Category<select value={params.get('category') || ''} onChange={e => update('category', e.target.value)}><option value="">All categories</option>{categories.map(item => <option key={item} value={item}>{label(item)}</option>)}</select></label><label>Status<select value={params.get('status') || ''} onChange={e => update('status', e.target.value)}><option value="">All statuses</option>{statuses.map(item => <option key={item} value={item}>{label(item)}</option>)}</select></label></div>}
    {query.isPending ? <LoadingState /> : query.isError ? <ErrorState error={query.error} retry={() => void query.refetch()} /> : <><ComplaintTable rows={query.data.data} /><div className="flex flex-wrap items-center justify-between gap-3"><span role="status" className="text-muted text-sm">Page {query.data.meta.page} · {query.data.meta.total} complaints</span><div className="flex gap-2"><button className="btn-secondary" disabled={query.data.meta.page <= 1} onClick={() => update('page', String(query.data.meta.page - 1))}>Previous</button><button className="btn-secondary" disabled={query.data.meta.page * query.data.meta.pageSize >= query.data.meta.total} onClick={() => update('page', String(query.data.meta.page + 1))}>Next</button></div></div></>}
  </>;
}