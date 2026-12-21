import type { FormEvent } from 'react';
import { categories, label, type ComplaintInput, type Category } from '../complaintApi';
export function ComplaintForm({ onSubmit, busy }: { onSubmit: (input: ComplaintInput) => void; busy: boolean }) {
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const communitySummary = String(data.get('communitySummary')).trim();
    onSubmit({ title: String(data.get('title')), category: String(data.get('category')) as Category, location: String(data.get('location')), description: String(data.get('description')), ...(communitySummary ? { communitySummary } : {}) });
  }
  return <form className="card space-y-5" onSubmit={submit}>
    <label>Title<input name="title" required minLength={5} maxLength={120} /></label>
    <label>Category<select name="category" required>{categories.map(item => <option key={item} value={item}>{label(item)}</option>)}</select></label>
    <label>Location<input name="location" required minLength={2} maxLength={120} /></label>
    <label>Description<textarea name="description" required minLength={10} maxLength={3000} rows={6} /></label>
    <div><label>Community summary (optional)<textarea name="communitySummary" maxLength={240} rows={3} aria-describedby="community-summary-hint" /></label><p id="community-summary-hint" className="mt-1 text-sm text-muted">Visible to signed-in residents. Leave out names, room numbers and other private details. Your original title and description are private.</p></div>
    <button className="btn-primary" disabled={busy}>{busy ? 'Submitting…' : 'Submit complaint'}</button>
  </form>;
}
