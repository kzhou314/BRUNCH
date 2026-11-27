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

function ActionStatus({ record }: { record?: Decision }) {
  if (!record) return <Badge>Awaiting review</Badge>;
  return <Badge tone={record.action === 'approve' ? 'green' : 'amber'}>{actions[record.action].status}</Badge>;
}

function Help({ dialogRef }: { dialogRef: React.RefObject<HTMLDialogElement | null> }) {
  return (
    <dialog ref={dialogRef} aria-labelledby="help-title" className="help-dialog">
      <div className="help-top">
        <h2 id="help-title">How Brunch works</h2>
        <form method="dialog"><button className="button" autoFocus>Close</button></form>
      </div>
      <p>You’re reviewing eight proposed changes to a fictional online shop. Choose three to act on. Each merge requires your explicit approval. After the third decision, the debrief reveals what each change would do.</p>
      <h3>What puts a change first</h3>
      <ul>
        {Object.values(rules).map((rule) => <li key={rule.label}><strong>{rule.label}.</strong> {rule.explanation}</li>)}
      </ul>
      <p>Flags point to evidence worth looking at. A test only covers the behavior it checks, and an unflagged change still needs review.</p>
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
      return (
        <li key={change.id}>
          <button
            className="queue-row"
            aria-current={current === change.id ? 'true' : undefined}
            onClick={() => onChoose(change.id)}
          >
            <span className="queue-id">#{change.id}</span>
            <span className="queue-copy">
              <strong>{change.title}</strong>
              <small className={flag ? 'flag-text' : ''}>
                {record ? actions[record.action].status : flag ? rules[flag.rule].label : change.urgency ? 'Urgent · Checkout is blocked' : 'No rule matched'}
              </small>
            </span>
            <span className="queue-arrow" aria-hidden="true">›</span>
          </button>
        </li>
      );
    });
  }

  return (
    <aside className="queue panel" aria-label="Pull request queue">
      <div className="queue-heading"><h2>Pull requests</h2><span className="count">{queue.length}</span></div>
      <div className="queue-group"><span className="group-dot amber-dot" />Flagged for attention</div>
      <ul>{rows(flagged)}</ul>
      <div className="queue-group"><span className="group-dot" />Other changes</div>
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
  change, record, view, onView, draft, onDraft, onSubmit, error, closed, highlighted,
}: {
  change: Change;
  record?: Decision;
  view: View;
  onView: (view: View) => void;
  draft: Draft;
  onDraft: (draft: Draft) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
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
    <article className={`panel review view-${view}`} aria-labelledby="change-title">
      <header className="review-top">
        <div className="review-meta">
          <span className="pr-meta"><strong>#{change.id}</strong><span aria-hidden="true">/</span> AI-authored</span>
          <ViewControl view={view} onView={onView} />
        </div>
        <h2 id="change-title" tabIndex={-1}>{change.title}</h2>
        <p className="request">{change.request}</p>
        <div className="review-status">
          <ActionStatus record={record} />
          {change.urgency && <Badge tone="amber">Urgent · Checkout blocked</Badge>}
        </div>
      </header>

      <div className="review-body">
        {flags.length > 0 ? (
          <section className="flag-list" aria-label="Review flags">
            {flags.map((flag) => (
              <div className="flag" key={`${flag.rule}-${flag.target}`}>
                <span className="flag-icon" aria-hidden="true">!</span>
                <div className="flag-copy"><strong>{rules[flag.rule].label}</strong><p>{rules[flag.rule].explanation}</p></div>
                <button className="text-button" onClick={() => focusEvidence(flag.target)}>View evidence <span aria-hidden="true">↘</span></button>
              </div>
            ))}
          </section>
        ) : <p className="no-flag"><span className="group-dot" /> No rule matched. This change still needs review.</p>}

        <section className="evidence-section" aria-labelledby="diff-title">
          <div className="section-title">
            <h3 id="diff-title">Changed code <span className="subtle">(diff)</span></h3>
            {!locked && <span className="citation-count">Select to cite</span>}
          </div>
          {view === 'guided' && <p className="section-description">{change.annotation}</p>}
          {change.files.map((file) => (
            <div className="diff" key={file.path}>
              <div className="file-label"><span aria-hidden="true">〈 〉</span><code>{file.path}</code></div>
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

        <section className="evidence-section" aria-labelledby="checks-title">
          <div className="section-title"><h3 id="checks-title">Automated checks</h3></div>
          <div className="check-list">
            {change.checks.map((check) => (
              <label key={check.id} className={`check-row${selected.includes(check.id) ? ' cited' : ''}${highlighted === check.id ? ' highlighted' : ''}`}
                id={locked ? `evidence-${check.id}` : undefined} tabIndex={locked ? -1 : undefined}>
                <input type="checkbox" id={locked ? undefined : `evidence-${check.id}`} checked={selected.includes(check.id)} disabled={locked}
                  onChange={() => changeEvidence(check.id)} aria-label={`Cite ${check.title}`} />
                <span><strong>{check.title}</strong><small>{check.detail}</small></span>
                <Badge tone={check.status === 'pass' ? 'green' : 'red'}>{check.status === 'pass' ? 'Passed' : 'Failed'}</Badge>
              </label>
            ))}
          </div>
          {view === 'guided' && <p className="check-footnote">A passing check only covers the behavior it tested.</p>}
        </section>
      </div>

      {record ? (
        <div className="recorded-review">
          <h3>Decision by {record.actor.name}</h3>
          <p>{actions[record.action].status} in {viewNames[record.view].toLowerCase()} view.</p>
          {record.note && <p className="saved-note">{record.note}</p>}
          {record.uncertainty && <p className="saved-note"><strong>Uncertainty</strong> · {record.uncertainty}</p>}
        </div>
      ) : closed ? <p className="recorded-review">The round ended before this change received a decision.</p> : (
        <form className="decision-form" onSubmit={onSubmit}>
          <div className="section-title">
            <h3>Make a decision</h3>
            <span className="citation-count" aria-live="polite">{selected.length} cited</span>
          </div>
          {view === 'guided' && (
            <p className="section-description">
              {flags.length > 0 ? 'To approve this flagged change, tick a code line or test result above, then explain your decision.' : 'Choose what should happen. Tick any code lines or check results you want to keep with the decision.'}
            </p>
          )}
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
              {isFlaggedApproval && view === 'compact' && <p className="section-description">Cite a line or check above. Both fields are required.</p>}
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
            <button type="submit" className="button primary">Record decision <span aria-hidden="true">→</span></button>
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
              <div><span className="pr-meta">#{record.caseId} / {viewNames[record.view]} view</span><h2>{change.title}</h2></div>
              <ActionStatus record={record} />
            </header>
            <p className="log-actor"><strong>{record.actor.name}</strong> · Human reviewer</p>
            <dl className="record-fields">
              <div><dt>Flags shown</dt><dd>{record.flags.length ? [...new Set(record.flags.map(({ rule }) => rules[rule].label))].join(' · ') : 'No rule matched'}</dd></div>
              <div><dt>Checks shown</dt><dd>{record.checks.map((check) => `${check.title} (${check.status === 'pass' ? 'passed' : 'failed'})`).join(' · ')}</dd></div>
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
          </article>
        );
      })}
    </section>
  );
}

function Debrief({
  records, onReplay, onLog,
}: {
  records: readonly Decision[]; onReplay: () => void; onLog: () => void;
}) {
  const ordered = [
    ...records.map((record) => queue.find((item) => item.id === record.caseId)!),
    ...queue.filter((change) => !records.some((record) => record.caseId === change.id)),
  ];
  return (
    <>
      <div className="debrief-banner">
        <div><h2>What happened at the shop</h2><p>Explore the consequences of the decisions you recorded and the changes still waiting for review.</p></div>
        <div className="debrief-actions">
          <button className="button" onClick={onLog}>Decision log</button>
          <button className="button primary" onClick={onReplay}>Play again <span aria-hidden="true">↻</span></button>
        </div>
      </div>
      <div className="outcomes">
        {ordered.map((change) => {
          const record = records.find((item) => item.caseId === change.id);
          const outcome = outcomeFor(change, record);
          return (
            <article key={change.id} className="panel outcome">
              <div className="outcome-top">
                <span className="pr-meta">#{change.id}{change.urgency && ' / Urgent'}</span>
                <Badge tone={outcome.tone}>{outcome.label}</Badge>
              </div>
              <h3>{change.title}</h3>
              <p><strong>{outcome.consequence}</strong> {change.truth.finding}</p>
              <details>
                <summary>Evidence to look for</summary>
                <p>{change.truth.followUp}</p>
              </details>
              {record && <p className="outcome-actor">{actions[record.action].status} by {record.actor.name}</p>}
            </article>
          );
        })}
      </div>
    </>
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
      const nextChange = queue.find((item) => !next.some((decision) => decision.caseId === item.id));
      if (nextChange) chooseCase(nextChange.id);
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
          <button className="brand" onClick={() => navigate(closed ? 'debrief' : 'review')} aria-label="Brunch practice workspace">
            <span className="brand-mark" aria-hidden="true"><i /><i /><i /></span>
            <span>Brunch</span>
          </button>
          <nav aria-label="Workspace">
            <button className="nav-button" aria-current={page !== 'log' ? 'page' : undefined} onClick={() => navigate(closed ? 'debrief' : 'review')}>{closed ? 'Debrief' : 'Review'}</button>
            <button className="nav-button" aria-current={page === 'log' ? 'page' : undefined} onClick={() => navigate('log')}>
              Decision log <span className="nav-count">{records.length}</span>
            </button>
          </nav>
          <button className="help-button" onClick={() => help.current?.showModal()}><span aria-hidden="true">?</span> <span>How it works</span></button>
        </div>
      </header>
      <main className="container">
        <div className="intro">
          <div>
            <div className="kicker"><span aria-hidden="true" /> Practice workspace</div>
            <h1 id="page-title" tabIndex={-1}>{page === 'review' ? 'Review queue' : page === 'log' ? 'Decision log' : 'Round debrief'}</h1>
            <p>{page === 'review'
              ? 'Choose three AI-written changes to review for a small online shop. Every merge requires your approval.'
              : page === 'log'
                ? 'See who made each decision, what they cited, and what they were still unsure about.'
                : 'See which changes went live, which stayed on hold, and what the checks missed.'}</p>
          </div>
          {!closed && (
            <div className="round-panel">
              <label className="reviewer-field">Reviewing as <input aria-label="Reviewer name" value={reviewer} maxLength={40}
                onChange={(event) => { setReviewer(event.target.value); setError(''); }} /></label>
              <div className="round-progress">
                <span className="progress-marks" aria-hidden="true">{Array.from({ length: decisionLimit }, (_, index) => <i key={index} className={index < records.length ? 'used' : ''} />)}</span>
                <span><strong>{records.length} of {decisionLimit}</strong> decisions</span>
              </div>
            </div>
          )}
          {closed && page === 'review' && <button className="button" onClick={() => navigate('debrief')}>Back to debrief</button>}
        </div>
        <div className="session-message" role="status">{announcement}</div>
        {page === 'review' && (
          <div className="workspace">
            <Queue current={current} records={records} onChoose={chooseCase} />
            <Review change={change} record={record} view={view} onView={setView} draft={draft}
              onDraft={(next) => { setDrafts((previous) => ({ ...previous, [current]: next })); setError(''); }}
              onSubmit={saveDecision} error={error} closed={closed} highlighted={highlighted} />
          </div>
        )}
        {page === 'log' && <DecisionLog records={records} onEvidence={openCitation} onReturn={() => navigate(closed ? 'debrief' : 'review')} />}
        {page === 'debrief' && <Debrief records={records} onReplay={replay} onLog={() => navigate('log')} />}
        <footer className="footer"><span>Brunch · EPIC Group 4</span><span>Fictional shop · This round resets on reload</span></footer>
      </main>
      <Help dialogRef={help} />
    </>
  );
}

createRoot(document.getElementById('root')!).render(<App />);
