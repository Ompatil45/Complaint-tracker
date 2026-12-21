import { ApiError } from '../api/http';
export function ErrorState({ error, retry }: { error: unknown; retry?: () => void }) {
  return <div role="alert" className="rounded-panel border border-red-700 bg-red-50 p-4 text-red-900">
    <p>{error instanceof Error ? error.message : 'Something went wrong.'}</p>
    {error instanceof ApiError && error.fieldErrors && <ul className="mt-2 list-disc pl-5">{Object.entries(error.fieldErrors).map(([field, messages]) => <li key={field}>{field}: {messages.join(', ')}</li>)}</ul>}
    {retry && <button className="btn-secondary mt-3" onClick={retry}>Try again</button>}
  </div>;
}