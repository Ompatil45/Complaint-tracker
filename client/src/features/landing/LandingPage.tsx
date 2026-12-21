import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../auth/AuthProvider';
import { label, statuses, type Status } from '../complaints/complaintApi';
import { StatusBadge } from '../complaints/components/StatusBadge';

const benefits = [
  ['Report it in minutes', 'Describe an issue, choose a category and add its exact location. Keep everything your caretaker needs in one request.'],
  ['Know what is happening', 'Follow each complaint through Open, In progress and Resolved, with dates and a full status history.'],
  ['Prioritize the right work', 'Caretakers can search the complaint queue, assign priorities and see which unresolved issues are overdue.'],
];
const roleDetails = {
  resident: {
    title: 'Your room. Your peace of mind.',
    description: 'From a leaking tap to a broken fan, report everyday problems without chasing updates.',
    points: ['Submit complaints with your room and exact location.', 'See your recent complaints and their current priority.', 'Track every status change and resolution note.'],
    action: 'Create resident account',
  },
  caretaker: {
    title: 'A clearer view of your hostel.',
    description: 'Bring every incoming complaint into a single organized workspace and give residents clear updates.',
    points: ['Review new complaints across all rooms.', 'Filter and search by category, status or room.', 'Assign priority and document completed repairs.'],
    action: 'Create caretaker account',
  },
};
const faqs = [
  ['Who can use Hostel Buddy?', 'Residents can submit and track their own complaints. Authorized caretakers can review and manage complaints across the hostel.'],
  ['What kinds of issues can I report?', 'You can report plumbing, electrical, cleaning, furniture and other hostel maintenance concerns.'],
  ['How will I know when an issue is resolved?', 'Open your complaint to see the current status, its history, and the caretaker’s resolution note.'],
  ['How do caretakers join?', 'Choose Caretaker during sign-up and enter the invitation code provided by your hostel administrator.'],
];

export function LandingPage() {
  const { session } = useAuth();
  const [role, setRole] = useState<'resident' | 'caretaker'>('resident');
  const [previewStatus, setPreviewStatus] = useState<Status>('IN_PROGRESS');
  const detail = roleDetails[role];
  return <>
    <a href="#main-content" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 z-50 btn-secondary">Skip to main content</a>
    <header className="border-b border-line bg-surface">
      <div className="shell flex flex-wrap items-center justify-between gap-x-5 gap-y-2 py-4">
        <Link to="/" className="brand !text-2xl">Hostel Buddy<span aria-hidden="true" className="ml-1 text-muted">.</span></Link>
        <nav aria-label="Main navigation" className="order-3 flex w-full flex-wrap gap-1 md:order-0 md:w-auto"><a href="#how-it-works">How it works</a><a href="#roles">For residents & caretakers</a><a href="#faq">FAQ</a></nav>
        <div className="flex flex-wrap gap-2">{session ? <Link className="btn-primary" to="/dashboard">Dashboard</Link> : <><Link className="btn-secondary" to="/login">Log in</Link><Link className="btn-primary" to="/register">Sign up</Link></>}</div>
      </div>
    </header>
    <main id="main-content" tabIndex={-1}>
      <section className="shell grid items-center gap-10 pt-8 pb-14 sm:pt-12 sm:pb-20 lg:grid-cols-[1fr_1.1fr] lg:pt-14 lg:pb-24">
        <div className="space-y-6">
          <p className="text-sm font-medium tracking-wide text-muted">Hostel maintenance, simplified.</p>
          <h1 className="!text-5xl !leading-[1.08] sm:!text-6xl lg:!text-7xl">A better place to live, together.</h1>
          <p className="max-w-lg text-lg leading-relaxed text-muted">Report hostel problems, follow their progress, and get things fixed. One simple workspace for residents and caretakers.</p>
          <div className="flex flex-wrap gap-3"><Link to={session ? '/dashboard' : '/register'} className="btn-primary !px-6 !py-3">{session ? 'Open dashboard' : 'Get started'} <span aria-hidden="true" className="ml-2">→</span></Link><a href="#how-it-works" className="btn-secondary !px-6 !py-3">See how it works</a></div>
        </div>
        <section className="rounded-panel border border-ink bg-surface p-5 shadow-lg sm:p-8 space-y-6" aria-labelledby="preview-heading">
          <div><p className="text-sm font-medium text-muted">Interactive example</p><h2 id="preview-heading" className="mt-2 !text-3xl">Track a complaint</h2></div>
          <div className="flex flex-wrap gap-2" aria-label="Preview complaint status">
            {statuses.map(status => <button key={status} type="button" className={previewStatus === status ? 'btn-primary' : 'btn-secondary'} aria-pressed={previewStatus === status} onClick={() => setPreviewStatus(status)}>{label(status)}</button>)}
          </div>
          <div className="rounded-panel border-2 border-ink bg-page p-5 space-y-4" aria-live="polite">
            <div className="flex flex-wrap items-center justify-between gap-2"><span className="text-xs font-medium text-muted">Plumbing · Medium priority</span><StatusBadge status={previewStatus} /></div>
            <h3 className="font-heading text-2xl font-semibold">Bathroom tap leaking</h3>
            <p className="text-sm leading-relaxed text-muted">The bathroom tap keeps dripping after it is turned off.</p>
            <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted"><span>Asha</span><span>Room A-204</span><span>20 Dec 2026</span></div>
            <div className="h-2 rounded-full bg-stone-200"><div className="h-full rounded-full bg-ink motion-safe:transition-all" style={{ width: previewStatus === 'OPEN' ? '33%' : previewStatus === 'IN_PROGRESS' ? '66%' : '100%' }} /></div>
            <p className="text-sm font-medium">{previewStatus === 'OPEN' ? 'Complaint submitted. Awaiting review.' : previewStatus === 'IN_PROGRESS' ? 'The caretaker is working on the issue.' : 'The tap has been repaired. Complaint resolved.'}</p>
          </div>
          <p className="text-sm text-muted">Select a status to see how residents follow a complaint from submission to resolution.</p>
        </section>
      </section>
      <section id="how-it-works" className="border-y border-line bg-surface py-16 sm:py-24">
        <div className="shell space-y-10"><div className="max-w-2xl space-y-3"><h2 className="!text-4xl sm:!text-5xl">From problem to progress.</h2><p className="text-lg text-muted">Everything you need to report, manage and resolve a hostel complaint, in three straightforward steps.</p></div>
          <div className="grid gap-4 md:grid-cols-3">{benefits.map(([title, description], index) => <article className="card space-y-4" key={title}><span className="font-heading text-4xl text-muted">{index + 1}</span><h3 className="font-heading text-2xl font-semibold">{title}</h3><p className="leading-relaxed text-muted">{description}</p></article>)}</div>
        </div>
      </section>
      <section id="roles" className="shell space-y-8 py-16 sm:py-24">
        <div className="page-heading"><div className="space-y-3"><h2 className="!text-4xl sm:!text-5xl">Two roles. One connected hostel.</h2><p className="text-muted">Explore what Hostel Buddy can do for you.</p></div><div className="flex flex-wrap gap-2" aria-label="Choose role preview"><button className={role === 'resident' ? 'btn-primary' : 'btn-secondary'} aria-pressed={role === 'resident'} onClick={() => setRole('resident')}>Resident</button><button className={role === 'caretaker' ? 'btn-primary' : 'btn-secondary'} aria-pressed={role === 'caretaker'} onClick={() => setRole('caretaker')}>Caretaker</button></div></div>
        <div className="card grid items-center gap-8 !p-6 sm:!p-10 lg:grid-cols-2">
          <div className="space-y-5"><h3 className="font-heading text-3xl font-semibold">{detail.title}</h3><p className="leading-relaxed text-muted">{detail.description}</p><ul className="space-y-3">{detail.points.map(point => <li className="flex gap-3" key={point}><span aria-hidden="true" className="font-semibold">✓</span><span>{point}</span></li>)}</ul><Link to={`/register?role=${role}`} className="btn-primary">{detail.action}</Link></div>
          <div className="rounded-panel border border-line bg-page p-4 sm:p-6 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="font-heading text-xl font-semibold">Complaint overview</h3><span className="text-xs text-muted">Example</span></div>
            {role === 'resident' ? <><div className="rounded-control border border-line bg-surface p-4"><p className="font-semibold">Broken ceiling fan</p><p className="mt-1 text-sm text-muted">Room A-204 · Electrical</p><span className="badge mt-3 bg-green-50 text-green-900">Resolved</span></div><div className="rounded-control border border-line bg-surface p-4"><p className="font-semibold">Leaking tap</p><p className="mt-1 text-sm text-muted">Room A-204 · Plumbing</p><span className="badge mt-3 bg-amber-50 text-amber-900">In progress</span></div></> : <><div className="rounded-control border border-line bg-surface p-4"><p className="font-semibold">Power socket not working</p><p className="mt-1 text-sm text-muted">Aarav · Room B-105</p><span className="badge mt-3 bg-red-50 text-red-900">High priority</span></div><div className="rounded-control border border-line bg-surface p-4"><p className="font-semibold">Hallway cleaning</p><p className="mt-1 text-sm text-muted">Meera · Room A-302</p><span className="badge mt-3 bg-stone-100 text-ink">Open</span></div></>}
          </div>
        </div>
      </section>
      <section className="border-y border-line bg-surface py-16 sm:py-24">
        <div className="shell grid gap-8 lg:grid-cols-[1fr_1.1fr]"><div className="space-y-4"><h2 className="!text-4xl sm:!text-5xl">Small issues deserve attention, too.</h2><p className="text-lg text-muted">Everyday maintenance adds up. Send the right information to the right person without keeping track of scattered messages.</p></div><div className="grid gap-3 sm:grid-cols-2">{[['Plumbing','Leaks, taps and bathroom issues'],['Electrical','Lights, fans and power sockets'],['Cleaning','Shared spaces and upkeep'],['Furniture','Beds, desks and damaged fixtures']].map(([title, text]) => <div className="card !p-5" key={title}><h3 className="font-heading text-xl font-semibold">{title}</h3><p className="mt-2 text-sm text-muted">{text}</p></div>)}</div></div>
      </section>
      <section id="faq" className="shell grid gap-8 py-16 sm:py-24 lg:grid-cols-[1fr_1.4fr]"><div><h2 className="!text-4xl sm:!text-5xl">Frequently asked questions</h2><p className="mt-3 text-muted">A few things to know before you get started.</p></div><div className="divide-y divide-line border-y border-line">{faqs.map(([question, answer]) => <details className="py-3" key={question}><summary className="min-h-11 cursor-pointer py-3 font-semibold">{question}</summary><p className="pb-4 leading-relaxed text-muted">{answer}</p></details>)}</div></section>
      <section className="shell pb-16"><div className="rounded-panel bg-ink px-6 py-14 text-center text-white sm:py-20 space-y-5"><h2 className="!text-4xl sm:!text-5xl">Make hostel life a little easier.</h2><p className="mx-auto max-w-xl text-stone-200">Get started with Hostel Buddy and bring maintenance requests together in one place.</p><div className="flex flex-wrap justify-center gap-3"><Link to={session ? '/dashboard' : '/register'} className="btn-secondary focus-visible:outline-white">{session ? 'Open dashboard' : 'Create your account'} <span aria-hidden="true" className="ml-2">→</span></Link>{!session && <Link to="/login" className="btn-primary !border-white focus-visible:outline-white">Log in</Link>}</div></div></section>
    </main>
    <footer className="border-t border-line bg-surface"><div className="shell flex flex-wrap items-center justify-between gap-4 py-6"><Link to="/" className="brand">Hostel Buddy</Link><p className="text-sm text-muted">A shared space for better hostel living.</p><a href="#main-content" className="text-sm">Back to top ↑</a></div></footer>
  </>;
}
