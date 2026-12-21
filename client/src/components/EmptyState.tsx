export function EmptyState({ message = 'No complaints found.' }: { message?: string }) {
  return <p className="card text-muted text-center">{message}</p>;
}