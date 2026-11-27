import { useRef, useState, type FormEvent, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import {
  actions, decide, decisionLimit, emptyDraft, evidenceFor, flagsFor, outcomeFor, queue, rules,
  type Action, type Change, type Decision, type Draft, type Tone, type View,
} from './gate.ts';

type Page = 'review' | 'log' | 'debrief';

const viewNames: Record<View, string> = { guided: 'Guided', compact: 'Compact' };
const diffMarks = { add: '+', remove: '−', context: ' ' };

function Badge({ tone = 'neutral', children }: { tone?: Tone; children: ReactNode }) {
  return <span className={`badge badge-${tone}`}>{children}</span>;
}

function ActionStatus({ record }: { record: Decision }) {
  return <Badge tone={record.action === 'approve' ? 'green' : 'amber'}>{actions[record.action].status}</Badge>;
}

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

function Queue({
  current, records, onChoose,
}: {
  current: number; records: readonly Decision[]; onChoose: (id: number) => void;
}) {
  const flagged = queue.filter((change) => flagsFor(change).length);
  const other = queue.filter((change) => !flagsFor(change).length);

  function rows(changes: readonly Change[]) {
    return changes.map((change) => {
      const record = records.find((item) => item.caseId === change.id);
      const flag = flagsFor(change)[0];
      const detail = record ? actions[record.action].status : flag ? rules[flag.rule].label : change.urgency ? 'Urgent · Customers can’t check out' : '';
      return (
        <li key={change.id}>
          <button
            className="queue-row"
            aria-current={current === change.id ? 'true' : undefined}
            onClick={() => onChoose(change.id)}
          >
            <strong>{change.title}</strong>
            {detail && <small className={!record && (flag || change.urgency) ? 'flag-text' : undefined}>{detail}</small>}
          </button>
        </li>
      );
    });
  }

  return (
    <aside className="queue" aria-labelledby="queue-title">
      <h2 id="queue-title" tabIndex={-1}>Choose a change</h2>
      <h3 className="queue-group">Flagged for attention</h3>
      <ul>{rows(flagged)}</ul>
      <h3 className="queue-group">Other changes</h3>
      <ul>{rows(other)}</ul>
    </aside>
  );
}

function ViewControl({ view, onView }: { view: View; onView: (view: View) => void }) {
  return (
    <div className="view-control" role="group" aria-label="Review view">
      {(['guided', 'compact'] as const).map((item) => (
        <button key={item} type="button" aria-pressed={view === item} onClick={() => onView(item)}>{viewNames[item]}</button>
      ))}
    </div>
  );
}

function Review({
  change, record, view, onView, draft, onDraft, onSubmit, onChooseNext, error, closed, highlighted,
}: {
  change: Change;
  record?: Decision;
  view: View;
  onView: (view: View) => void;
  draft: Draft;
  onDraft: (draft: Draft) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onChooseNext: () => void;
  error: string;
  closed: boolean;
  highlighted: string;
}) {
  const flags = flagsFor(change);
  const evidence = evidenceFor(change);
  const locked = !!record || closed;
  const isFlaggedApproval = flags.length > 0 && draft.action === 'approve';
  const selected = record ? record.evidence.map((item) => item.id) : draft.evidence;

  function changeEvidence(id: string) {
    const next = selected.includes(id) ? selected.filter((item) => item !== id) : [...selected, id];
    onDraft({ ...draft, evidence: next });
  }

  function focusEvidence(id: string) {
    const target = document.getElementById(`evidence-${id}`);
    target?.focus();
    target?.scrollIntoView({ block: 'nearest' });
  }

  return (
    <article className="panel review" aria-labelledby="change-title">
      <header className="review-top">
        <div className="case-heading">
          <h2 id="change-title" tabIndex={-1}>{change.title}</h2>
          <ViewControl view={view} onView={onView} />
        </div>
        <p className="request">{change.request}</p>
        {change.urgency && record?.action !== 'approve' && <div className="review-status">
          <Badge tone="amber">Urgent · Checkout blocked</Badge>
        </div>}
      </header>

      <div className="review-body">
        {flags.length > 0 ? (
          <section className="flag-list" aria-label="Review flags">
            {flags.map((flag) => (
              <div className="flag" key={`${flag.rule}-${flag.target}`}>
                <div className="flag-copy"><strong>{rules[flag.rule].label}</strong><p>{rules[flag.rule].explanation}</p></div>
                <button className="text-button" onClick={() => focusEvidence(flag.target)}>View evidence <span aria-hidden="true">↓</span></button>
              </div>
            ))}
          </section>
        ) : <p className="no-flag">No flags for this change</p>}

        {!locked && <p className="evidence-tip">Tick any line or test you checked to cite it in your decision.</p>}

        <section className="evidence-section" aria-labelledby="checks-title">
          <h3 id="checks-title">Test results</h3>
          <div className="check-list">
            {change.checks.map((check) => (
              <label key={check.id} className={`check-row${selected.includes(check.id) ? ' cited' : ''}${highlighted === check.id ? ' highlighted' : ''}`}
                id={locked ? `evidence-${check.id}` : undefined} tabIndex={locked ? -1 : undefined}>
                <input type="checkbox" id={locked ? undefined : `evidence-${check.id}`} checked={selected.includes(check.id)} disabled={locked}
                  onChange={() => changeEvidence(check.id)} aria-label={`Cite ${check.title}`} />
                <span><strong>{check.title}</strong>{(view === 'guided' || check.status === 'fail') && <small>{check.detail}</small>}</span>
                <span className={`check-result check-${check.status}`}>{check.status === 'pass' ? 'Passed' : 'Failed'}</span>
              </label>
            ))}
          </div>
          {view === 'guided' && <p className="check-footnote">Passing tests only cover what was tested.</p>}
        </section>

        <section className="evidence-section" aria-labelledby="diff-title">
          <h3 id="diff-title">What changed</h3>
          {view === 'guided' && <p className="section-description">{change.annotation}</p>}
          {change.files.map((file) => (
            <div className="diff" key={file.path}>
              <div className="file-label"><code>{file.path}</code></div>
              {file.lines.map((line) => {
                const item = evidence.find((entry) => entry.id === line.id);
                return (
                  <label
                    key={line.id}
                    className={`diff-line diff-${line.kind}${selected.includes(line.id) ? ' cited' : ''}${highlighted === line.id ? ' highlighted' : ''}`}
                    id={locked ? `evidence-${line.id}` : undefined}
                    tabIndex={locked ? -1 : undefined}
                  >
                    <input type="checkbox" id={locked ? undefined : `evidence-${line.id}`} checked={selected.includes(line.id)} disabled={locked}
                      onChange={() => changeEvidence(line.id)} aria-label={`Cite ${item?.label}`} />
                    <span className="line-number" aria-hidden="true">{line.number}</span>
                    <span className="line-mark" aria-hidden="true">{diffMarks[line.kind]}</span>
                    <code>{line.text}</code>
                  </label>
                );
              })}
            </div>
          ))}
        </section>
      </div>

      {record ? (
        <div className="recorded-review">
          <div>
            <h3 id="recorded-title" tabIndex={-1}>Decision recorded</h3>
            <p>{actions[record.action].status} by {record.actor.name}.</p>
            {record.note && <p className="saved-note">{record.note}</p>}
            {record.uncertainty && <p className="saved-note"><strong>Uncertainty</strong> · {record.uncertainty}</p>}
          </div>
          {!closed && <button type="button" className="button" onClick={onChooseNext}>Choose another change</button>}
        </div>
      ) : closed ? <p className="recorded-review">The round ended before this change received a decision.</p> : (
        <form className="decision-form" onSubmit={onSubmit}>
          <div className="section-title">
            <h3>Make a decision</h3>
            <span className="citation-count" aria-live="polite">{selected.length > 0 && `${selected.length} cited`}</span>
          </div>
          <fieldset className="choices">
            <legend className="sr-only">Review decision</legend>
            {(Object.keys(actions) as Action[]).map((action) => (
              <label key={action} className={`choice${draft.action === action ? ' selected' : ''}`}>
                <input type="radio" name="decision" value={action} checked={draft.action === action} onChange={() => onDraft({ ...draft, action })} />
                <span>{actions[action].label}</span>
              </label>
            ))}
          </fieldset>
          {draft.action && (
            <div className="note-fields">
              {draft.action === 'approve' && <p className="section-description">
                {isFlaggedApproval
                  ? 'To approve this flagged change, cite a line or test and fill in both fields.'
                  : 'Recording this approval sends the change live in the practice shop.'}
              </p>}
              <label htmlFor="review-note">
                {draft.action === 'inquire' ? 'What information would help?' : isFlaggedApproval ? 'What did you check, and why approve?' : 'Decision note'}
                {!isFlaggedApproval && <span className="subtle"> · Optional</span>}
              </label>
              <textarea id="review-note" rows={2} aria-required={isFlaggedApproval} value={draft.note} placeholder={draft.action === 'inquire' ? 'Describe the evidence you want to see.' : 'Explain your decision in your own words.'}
                onChange={(event) => onDraft({ ...draft, note: event.target.value })} />
              {isFlaggedApproval && (
                <>
                  <label htmlFor="uncertainty">What are you still unsure about?</label>
                  <input id="uncertainty" type="text" aria-required="true" placeholder="Describe what’s unresolved, or enter “None.”" value={draft.uncertainty}
                    onChange={(event) => onDraft({ ...draft, uncertainty: event.target.value })} />
                </>
              )}
            </div>
          )}
          <div className="form-footer">
            <span className="form-error" role="alert">{error}</span>
            <button type="submit" className="button primary" disabled={!draft.action}>Record decision</button>
          </div>
        </form>
      )}
    </article>
  );
}

function DecisionLog({
  records, onEvidence, onReturn,
}: {
  records: readonly Decision[]; onEvidence: (caseId: number, target: string) => void; onReturn: () => void;
}) {
  if (records.length === 0) {
    return (
      <section className="panel empty-log">
        <h2>No decisions recorded yet</h2>
        <p>After you act on a pull request, its reviewer, decision, and any cited evidence appear here.</p>
        <button className="button primary" onClick={onReturn}>Back to review</button>
      </section>
    );
  }
  return (
    <section className="log-grid" aria-label="Recorded decisions">
      {records.map((record) => {
        const change = queue.find((item) => item.id === record.caseId)!;
        return (
          <article className="panel log-card" key={record.caseId}>
            <header className="log-heading">
              <div><span className="pr-meta">#{record.caseId}</span><h2>{change.title}</h2></div>
              <ActionStatus record={record} />
            </header>
            <p className="log-actor">Reviewed by <strong>{record.actor.name}</strong> in {viewNames[record.view].toLowerCase()} view</p>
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
                <div><dt>Flags</dt><dd>{record.flags.length ? [...new Set(record.flags.map(({ rule }) => rules[rule].label))].join(' · ') : 'No rule matched'}</dd></div>
                <div><dt>Test results</dt><dd>{record.checks.map((check) => `${check.title} (${check.status === 'pass' ? 'passed' : 'failed'})`).join(' · ')}</dd></div>
              </dl>
            </details>
          </article>
        );
      })}
    </section>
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
        <ul className="waiting-list">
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
  const [page, setPage] = useState<Page>('review');
  const [view, setView] = useState<View>('guided');
  const [current, setCurrent] = useState(queue[0].id);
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

  function navigate(next: Page) {
    setPage(next);
    requestAnimationFrame(() => {
      document.getElementById('page-title')?.focus({ preventScroll: true });
      window.scrollTo(0, 0);
    });
  }

  function chooseCase(id: number) {
    setCurrent(id);
    setError('');
    setHighlighted('');
    requestAnimationFrame(() => document.getElementById('change-title')?.focus());
  }

  function focusQueue() {
    document.getElementById('queue-title')?.focus();
  }

  function openCitation(caseId: number, target: string) {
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
    setError('');
    setAnnouncement('');
    setHighlighted('');
    setReviewer('Dana');
    navigate('review');
  }

  return (
    <>
      <header className="site-header">
        <div className="site-inner">
          <button className="brand" onClick={() => navigate(closed ? 'debrief' : 'review')} aria-label="Brunch practice workspace">Brunch</button>
          <nav aria-label="Workspace">
            <button className="nav-button" aria-current={page === (closed ? 'debrief' : 'review') ? 'page' : undefined} onClick={() => navigate(closed ? 'debrief' : 'review')}>{closed ? 'Debrief' : 'Review'}</button>
            <button className="nav-button" aria-current={page === 'log' ? 'page' : undefined} onClick={() => navigate('log')}>Decision log</button>
          </nav>
          <button className="nav-button help-button" onClick={() => help.current?.showModal()}>How it works</button>
        </div>
      </header>
      <main className="container">
        <div className="intro">
          <div>
            <h1 id="page-title" tabIndex={-1}>{page === 'review' ? 'Review queue' : page === 'log' ? 'Decision log' : 'Round debrief'}</h1>
            <p>{page === 'review'
              ? 'Choose three AI-written changes for a fictional shop. Every change needs human approval.'
              : page === 'log'
                ? 'See who made each decision, what they cited, and what they were still unsure about.'
                : 'See what happened and what we recommend for each change in this round.'}</p>
          </div>
          {!closed && page === 'review' && (
            <div className="round-panel">
              <label className="reviewer-field">Reviewing as <input aria-label="Reviewer name" value={reviewer} maxLength={40}
                onChange={(event) => { setReviewer(event.target.value); setError(''); }} /></label>
              <div className="round-progress">
                <strong>{records.length} of {decisionLimit}</strong> decisions
              </div>
            </div>
          )}
          {page === 'debrief' && <div className="intro-actions">
            <button className="button" onClick={replay}>Play again</button>
            <button className="button primary" onClick={() => navigate('log')}>View decision log</button>
          </div>}
          {closed && page === 'review' && <button className="button" onClick={() => navigate('debrief')}>Back to debrief</button>}
        </div>
        <div className="sr-only" role="status">{announcement}</div>
        {page === 'review' && (
          <div className="workspace">
            <button type="button" className="text-button mobile-queue-button" onClick={focusQueue}>See all changes ↓</button>
            <Review change={change} record={record} view={view} onView={setView} draft={draft}
              onDraft={(next) => { setDrafts((previous) => ({ ...previous, [current]: next })); setError(''); }}
              onSubmit={saveDecision} onChooseNext={focusQueue} error={error} closed={closed} highlighted={highlighted} />
            <Queue current={current} records={records} onChoose={chooseCase} />
          </div>
        )}
        {page === 'log' && <DecisionLog records={records} onEvidence={openCitation} onReturn={() => navigate(closed ? 'debrief' : 'review')} />}
        {page === 'debrief' && <Debrief records={records} />}
        <footer className="footer"><span>Brunch · EPIC Group 4</span><span>Progress resets when you reload</span></footer>
      </main>
      <Help dialogRef={help} />
    </>
  );
}

createRoot(document.getElementById('root')!).render(<App />);
