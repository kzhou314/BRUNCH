import { useRef, useState, type FormEvent } from 'react';
import { createRoot } from 'react-dom/client';
import {
  actions, decide, decisionLimit, emptyDraft, outcomeFor, queue, rules,
  type Decision, type Draft, type View,
} from './gate.ts';
import { Queue, Review, type EvidenceSection } from './PullRequests.tsx';
import { Badge, viewNames } from './review-ui.tsx';

type Page = 'queue' | 'review' | 'log' | 'debrief';

const reviewActivity = {
  approve: { label: 'approved and merged', marker: '✓' },
  revise: { label: 'requested changes for', marker: '↺' },
  inquire: { label: 'asked for information about', marker: '?' },
} as const;

function Help({ dialogRef }: { dialogRef: React.RefObject<HTMLDialogElement | null> }) {
  return (
    <dialog ref={dialogRef} aria-labelledby="help-title" className="help-dialog">
      <div className="help-top">
        <h2 id="help-title">How Brunch works</h2>
        <form method="dialog"><button className="button" autoFocus>Close</button></form>
      </div>
      <p>Choose three changes to review for a fictional shop. A change goes live when you approve it. After your third decision, see what each change would do.</p>
      <h3>Why Brunch flags a change</h3>
      <ul>
        {Object.values(rules).map((rule) => <li key={rule.label}><strong>{rule.label}.</strong> {rule.explanation}</li>)}
      </ul>
      <p>Flags point you to evidence. A passing test only tells you how the code behaved in the situation it tested.</p>
      <h3>Review terms</h3>
      <dl>
        <dt>Pull request (PR)</dt><dd>A proposed change for someone to review.</dd>
        <dt>Diff</dt><dd>The lines removed (−), added (+), or left in place.</dd>
        <dt>Merge</dt><dd>Accept a change into the shared code. In this exercise, it goes live in the shop.</dd>
      </dl>
      <p>Guided view adds plain-language notes. Compact view shows the same evidence and uses the same decision rules. The example code and check results are prepared for this exercise.</p>
    </dialog>
  );
}

function DecisionLog({
  records, onEvidence, onReview, onReturn,
}: {
  records: readonly Decision[];
  onEvidence: (caseId: number, target: string) => void;
  onReview: (caseId: number) => void;
  onReturn: () => void;
}) {
  if (records.length === 0) {
    return (
      <section className="panel empty-log">
        <h2>No decisions recorded yet</h2>
        <p>After you act on a pull request, its reviewer, decision, and any cited evidence appear here.</p>
        <button className="button primary" onClick={onReturn}>Back to pull requests</button>
      </section>
    );
  }
  return (
    <ol className="log-grid" aria-label="Recorded decisions">
      {records.map((record) => {
        const change = queue.find((item) => item.id === record.caseId)!;
        const activity = reviewActivity[record.action];
        return (
          <li className="log-card" key={record.caseId}>
            <div className="log-heading">
              <span className={`log-marker log-marker-${record.action}`} aria-hidden="true">{activity.marker}</span>
              <p><strong>{record.actor.name}</strong> {activity.label} <span className="pr-number">#{record.caseId}</span></p>
              <button className="text-button" onClick={() => onReview(record.caseId)}>View reviewed change</button>
            </div>
            <article className="panel log-detail">
              <header><h2>{change.title}</h2><span>{viewNames[record.view]} view</span></header>
              <dl className="record-fields">
                <div>
                  <dt>Cited evidence</dt>
                  <dd>
                    {record.evidence.length ? <ul className="citations">{record.evidence.map((item) => (
                      <li key={item.id}>
                        <button className="text-button evidence-link" onClick={() => onEvidence(record.caseId, item.id)}>{item.label} <span aria-hidden="true">↗</span></button>
                        <small>{item.excerpt}</small>
                      </li>
                    ))}</ul> : 'None cited'}
                  </dd>
                </div>
                {record.note && <div><dt>Reviewer note</dt><dd className="saved-note">{record.note}</dd></div>}
                {record.uncertainty && <div><dt>Uncertainty</dt><dd className="saved-note">{record.uncertainty}</dd></div>}
              </dl>
              <details className="shown-evidence">
                <summary>Flags and test results shown</summary>
                <dl className="record-fields">
                  <div><dt>Flags</dt><dd>{record.flags.length ? [...new Set(record.flags.map(({ rule }) => rules[rule].label))].join(' · ') : 'No flags'}</dd></div>
                  <div><dt>Test results</dt><dd>{record.checks.map((check) => `${check.title} (${check.status === 'pass' ? 'passed' : 'failed'})`).join(' · ')}</dd></div>
                </dl>
              </details>
            </article>
          </li>
        );
      })}
    </ol>
  );
}

function Debrief({ records }: { records: readonly Decision[] }) {
  const waiting = queue.filter((change) => !records.some((record) => record.caseId === change.id));
  return (
    <div className="debrief">
      <section aria-labelledby="outcomes-title">
        <h2 id="outcomes-title">Your decisions</h2>
        {records.map((record) => {
          const change = queue.find((item) => item.id === record.caseId)!;
          const outcome = outcomeFor(change, record);
          return (
            <article key={change.id} className="panel outcome">
              <div className="outcome-top">
                <h3>{change.title}</h3>
                <Badge tone={outcome.tone}>{outcome.label}</Badge>
              </div>
              <p>{record.actor.name} chose <strong>{actions[record.action].label}</strong>. {outcome.consequence}</p>
              <div className="recommendation">
                <h4>Recommended action <strong>{actions[change.truth.recommendedAction].label}</strong></h4>
                <p>{change.truth.finding}</p>
              </div>
              <details open={record.action === 'approve' && change.truth.problem ? true : undefined}>
                <summary>Evidence and follow-up</summary>
                {record.evidence.length > 0 && <div className="cited-summary">
                  <strong>You cited</strong>
                  <ul>{record.evidence.map((item) => <li key={item.id}>{item.label}</li>)}</ul>
                </div>}
                <p><strong>What to check</strong> · {change.truth.followUp}</p>
              </details>
            </article>
          );
        })}
      </section>
      <section aria-labelledby="waiting-title">
        <h2 id="waiting-title">Still awaiting review</h2>
        <ul className="panel waiting-list">
          {waiting.map((change) => (
            <li className="outcome waiting-outcome" key={change.id}>
              <details>
                <summary>
                  <span>{change.title}</span>
                  <small className="waiting-action">Recommended · {actions[change.truth.recommendedAction].label}</small>
                  {change.urgency && <small className="waiting-urgency">Checkout is still blocked</small>}
                </summary>
                <p>{change.truth.finding}</p>
                <p><strong>What to check</strong> · {change.truth.followUp}</p>
              </details>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

function App() {
  const [page, setPage] = useState<Page>('queue');
  const [view, setView] = useState<View>('guided');
  const [current, setCurrent] = useState(queue[0].id);
  const [section, setSection] = useState<EvidenceSection>('overview');
  const [reviewer, setReviewer] = useState('Dana');
  const [records, setRecords] = useState<Decision[]>([]);
  const [drafts, setDrafts] = useState<Partial<Record<number, Draft>>>({});
  const [error, setError] = useState('');
  const [announcement, setAnnouncement] = useState('');
  const [highlighted, setHighlighted] = useState('');
  const help = useRef<HTMLDialogElement>(null);
  const change = queue.find((item) => item.id === current)!;
  const draft = drafts[current] ?? emptyDraft;
  const record = records.find((item) => item.caseId === current);
  const closed = records.length === decisionLimit;

  function navigate(next: Exclude<Page, 'review'>) {
    setPage(next);
    requestAnimationFrame(() => {
      document.getElementById('page-title')?.focus({ preventScroll: true });
      window.scrollTo(0, 0);
    });
  }

  function chooseCase(id: number) {
    setCurrent(id);
    setSection('overview');
    setError('');
    setHighlighted('');
    setPage('review');
    requestAnimationFrame(() => {
      document.getElementById('change-title')?.focus({ preventScroll: true });
      window.scrollTo(0, 0);
    });
  }

  function openCitation(caseId: number, target: string) {
    const item = queue.find((entry) => entry.id === caseId)!;
    const targetSection = item.checks.some((check) => check.id === target) ? 'checks' : 'files';
    if (page !== 'review' || caseId !== current || (section !== 'overview' && section !== targetSection)) {
      setSection(targetSection);
    }
    setCurrent(caseId);
    setError('');
    setHighlighted(target);
    setPage('review');
    requestAnimationFrame(() => {
      const citation = document.getElementById(`evidence-${target}`);
      citation?.focus();
      citation?.scrollIntoView({ block: 'center' });
    });
  }

  function saveDecision(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = decide(records, current, reviewer, view, draft);
    if ('error' in result) {
      setError(result.error);
      return;
    }
    const next = [...records, result.record];
    setRecords(next);
    setAnnouncement(`#${change.id} · ${actions[result.record.action].status} by ${result.record.actor.name}`);
    if (next.length === decisionLimit) {
      navigate('debrief');
    } else {
      requestAnimationFrame(() => document.getElementById('recorded-title')?.focus());
    }
  }

  function replay() {
    setRecords([]);
    setDrafts({});
    setView('guided');
    setCurrent(queue[0].id);
    setSection('overview');
    setError('');
    setAnnouncement('');
    setHighlighted('');
    setReviewer('Dana');
    navigate('queue');
  }

  const roundPanel = !closed && (
    <div className="round-panel">
      <label className="reviewer-field">Reviewing as <input aria-label="Reviewer name" value={reviewer} maxLength={40}
        onChange={(event) => { setReviewer(event.target.value); setError(''); }} /></label>
      <span className="round-progress"><strong>{records.length} of {decisionLimit}</strong> decisions</span>
    </div>
  );

  return (
    <>
      <header className="site-header">
        <div className="site-inner">
          <button className="brand" onClick={() => navigate(closed ? 'debrief' : 'queue')} aria-label="Brunch practice workspace">Brunch</button>
          <nav aria-label="Workspace">
            <button className="nav-button" aria-current={page === 'queue' || page === 'review' ? 'page' : undefined} onClick={() => navigate('queue')}>Pull requests</button>
            <button className="nav-button" aria-current={page === 'log' ? 'page' : undefined} onClick={() => navigate('log')}>Decision log</button>
            {closed && <button className="nav-button" aria-current={page === 'debrief' ? 'page' : undefined} onClick={() => navigate('debrief')}>Debrief</button>}
          </nav>
          <button className="nav-button help-button" onClick={() => help.current?.showModal()}>How it works</button>
        </div>
      </header>
      <main className="container">
        {page !== 'review' && <div className="intro">
          <div>
            <h1 id="page-title" tabIndex={-1}>{page === 'queue' ? 'Pull requests' : page === 'log' ? 'Decision log' : 'Round debrief'}</h1>
            <p>{page === 'queue'
              ? closed
                ? 'Your round is complete. You can still open any pull request and inspect its evidence.'
                : 'Choose three AI-written changes for a fictional shop. Every change needs human approval.'
              : page === 'log'
                ? 'See who made each decision, what they cited, and what they were still unsure about.'
                : 'See what happened and what we recommend for each change in this round.'}</p>
          </div>
          {page === 'queue' && roundPanel}
          {page === 'debrief' && <div className="intro-actions">
            <button className="button" onClick={replay}>Play again</button>
            <button className="button primary" onClick={() => navigate('log')}>View decision log</button>
          </div>}
        </div>}
        <div className="sr-only" role="status">{announcement}</div>
        {page === 'queue' && <Queue records={records} onChoose={chooseCase} />}
        {page === 'review' && (
          <>
            <div className="review-navigation">
              <button className="text-button" onClick={() => navigate('queue')}><span aria-hidden="true">← </span>All pull requests</button>
              {roundPanel}
              {closed && <button className="text-button" onClick={() => navigate('debrief')}>Back to debrief</button>}
            </div>
            <Review change={change} record={record} view={view} onView={setView} draft={draft}
              section={section} onSection={setSection} onEvidence={(target) => openCitation(current, target)}
              onDraft={(next) => { setDrafts((previous) => ({ ...previous, [current]: next })); setError(''); }}
              onSubmit={saveDecision} onChooseNext={() => navigate('queue')} error={error} closed={closed} highlighted={highlighted} />
          </>
        )}
        {page === 'log' && <DecisionLog records={records} onEvidence={openCitation} onReview={chooseCase} onReturn={() => navigate('queue')} />}
        {page === 'debrief' && <Debrief records={records} />}
        <footer className="footer"><span>Brunch · EPIC Group 4</span><span>Progress resets when you reload</span></footer>
      </main>
      <Help dialogRef={help} />
    </>
  );
}

createRoot(document.getElementById('root')!).render(<App />);
