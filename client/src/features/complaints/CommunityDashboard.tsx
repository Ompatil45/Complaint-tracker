import { useState } from 'react';
import { useInfiniteQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { complaintApi, label } from './complaintApi';
import { queryKeys } from './queryKeys';
import { LoadingState } from '../../components/LoadingState';
import { EmptyState } from '../../components/EmptyState';
import { ErrorState } from '../../components/ErrorState';
import { ComplaintCard } from './components/ComplaintCard';

const filters = ['All', 'OPEN', 'IN_PROGRESS', 'RESOLVED', 'overdue'] as const;
type Filter = typeof filters[number];

export function CommunityDashboard() {
  const [filter, setFilter] = useState<Filter>('All');
  const feed = useInfiniteQuery({
    queryKey: queryKeys.community(filter),
    initialPageParam: 1,
    queryFn: ({ pageParam }) => {
      const params = new URLSearchParams({ page: String(pageParam), pageSize: '20' });
      if (filter === 'overdue') params.set('overdue', 'true');
      else if (filter !== 'All') params.set('status', filter);
      return complaintApi.community(params);
    },
    getNextPageParam: ({ meta }) => meta.page * meta.pageSize < meta.total ? meta.page + 1 : undefined,
    refetchInterval: 10_000,
  });
  const rows = [...new Map(feed.data?.pages.flatMap(page => page.data.map(row => [row.id, row] as const))).values()];

  return <section className="mx-auto max-w-5xl space-y-5 pb-24">
    <div className="page-heading">
      <div className="space-y-2"><h1>Community complaints</h1><p className="text-muted">Follow maintenance issues across the hostel. Newest complaints first.</p></div>
      <Link to="/my-complaints" className="btn-secondary">My complaints</Link>
    </div>
    <div className="flex flex-wrap gap-2" aria-label="Filter community complaints">
      {filters.map(item => <button type="button" key={item} aria-pressed={filter === item} className={filter === item ? 'btn-primary' : 'btn-secondary'} onClick={() => setFilter(item)}>{item === 'All' ? 'All' : label(item)}</button>)}
    </div>
    {feed.isPending ? <LoadingState /> : feed.isError && !feed.data ? <ErrorState error={feed.error} retry={() => void feed.refetch()} /> : <>
      {rows.length ? <div className="grid gap-4">{rows.map(row => <ComplaintCard complaint={row} key={row.id} />)}</div> : <EmptyState message={filter === 'All' ? 'No community complaints have been submitted yet.' : 'No complaints match this filter.'} />}
      {feed.isFetchNextPageError && <ErrorState error={feed.error} retry={() => void feed.fetchNextPage()} />}
      {feed.hasNextPage && <button type="button" className="btn-secondary w-full" disabled={feed.isFetchingNextPage} onClick={() => void feed.fetchNextPage()}>{feed.isFetchingNextPage ? 'Loading…' : 'Load more complaints'}</button>}
    </>}
    <Link to="/complaints/new" aria-label="Add a complaint" className="btn-primary group fixed bottom-6 right-6 z-30 !h-14 !w-14 !rounded-full !p-0 !text-3xl sm:bottom-8 sm:right-10">
      <span aria-hidden="true" className="-translate-y-px">+</span>
      <span aria-hidden="true" className="pointer-events-none absolute right-full mr-3 whitespace-nowrap rounded-control bg-ink px-3 py-2 text-sm font-medium text-white opacity-0 shadow-lg transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">Add a complaint</span>
    </Link>
  </section>;
}
