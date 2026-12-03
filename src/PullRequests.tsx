import { useState, type FormEvent, type KeyboardEvent } from 'react';
import {
  actions, evidenceFor, flagsFor, pullRequestState, queue, rules,
  type Action, type Change, type Decision, type Draft, type View,
} from './gate.ts';
import { ActionStatus, Badge, PullRequestStateBadge, viewNames } from './review-ui.tsx';

const evidenceTabs = [
  { id: 'overview', title: 'Overview' },
  { id: 'files', title: 'Files changed' },
  { id: 'checks', title: 'Checks' },
] as const;

export type EvidenceSection = (typeof evidenceTabs)[number]['id'];

const diffMarks = { add: '+', remove: '−', context: ' ' };

type Line = Change['files'][number]['lines'][number];

// Highlight the characters that differ between a removed line and the added
// line that replaces it, as ordinary diff viewers do. Applies to every PR alike.
function LineText({ line, lines }: { line: Line; lines: readonly Line[] }) {
  const partner = line.kind !== 'context'
    && lines.find((other) => other.number === line.number && other.kind === (line.kind === 'add' ? 'remove' : 'add'));
  if (!partner) return <code>{line.text}</code>;
  const [text, other] = [line.text, partner.text];
  let start = 0;
  while (start < text.length && start < other.length && text[start] === other[start]) start++;
  let end = 0;
  while (end < text.length - start && end < other.length - start && text.at(-1 - end) === other.at(-1 - end)) end++;
  // Widen to whole words so 900 → 1000 highlights both numbers, not just 9 → 10.
  const word = (char?: string) => !!char && /\w/.test(char);
  let stop = text.length - end;
  while (start > 0 && word(text[start - 1]) && word(text[start])) start--;
  while (stop < text.length && word(text[stop - 1]) && word(text[stop])) stop++;
  const changed = text.slice(start, stop);
  if (!changed) return <code>{text}</code>;
  return <code>{text.slice(0, start)}<mark className="intraline">{changed}</mark>{text.slice(stop)}</code>;
}

function Cite({ id, label, checked, locked, onChange }: {
  id: string; label: string; checked: boolean; locked: boolean; onChange: () => void;
}) {
  if (locked && !checked) return <span />;
  return (
    <span className={`cite${checked ? ' on' : ''}`}>
      <input type="checkbox" id={locked ? undefined : `evidence-${id}`} checked={checked} disabled={locked}
        onChange={onChange} aria-label={`Cite ${label}`} />
      <span aria-hidden="true">{checked ? '✓ Cited' : '+ Cite'}</span>
    </span>
  );
}

function CheckSummary({ checks }: Pick<Change, 'checks'>) {
  const failed = checks.filter((check) => check.status === 'fail').length;
  const count = failed || checks.length;
  return failed > 0
    ? <span className="check-summary check-fail"><span aria-hidden="true">×</span> {count} {count === 1 ? 'check' : 'checks'} failed</span>
    : <span className="check-summary check-pass"><span aria-hidden="true">✓</span> {count} {count === 1 ? 'check' : 'checks'} passed</span>;
}

export function Queue({
  records, onChoose,
}: {
  records: readonly Decision[]; onChoose: (id: number) => void;
}) {
  const [showReviewed, setShowReviewed] = useState(false);
  const waiting = queue.filter((change) => !records.some((record) => record.caseId === change.id));
  const flagged = waiting.filter((change) => flagsFor(change).length);
  const other = waiting.filter((change) => !flagsFor(change).length);

  function row(change: Change, record?: Decision) {
    const flag = flagsFor(change)[0];
    return (
      <li key={change.id}>
        <button type="button" className="queue-row" onClick={() => onChoose(change.id)}>
          <span className="queue-title">
            <strong>{change.title}</strong>
            <small className="pr-number">#{change.id}</small>
          </span>
          <span className="queue-labels">
            {record
              ? <ActionStatus record={record} />
              : <>
                {flag && <Badge tone="amber">{rules[flag.rule].label}</Badge>}
                {change.urgency && <Badge tone="amber">Urgent · Checkout blocked</Badge>}
              </>}
          </span>
          <CheckSummary checks={change.checks} />
          <span className="queue-arrow" aria-hidden="true">›</span>
        </button>
      </li>
    );
  }

  return (
    <section className="panel queue" aria-label="Pull request list">
      <div className="queue-toolbar" role="group" aria-label="Filter pull requests">
        <button type="button" aria-pressed={!showReviewed} onClick={() => setShowReviewed(false)}>
          Awaiting review <span className="count">{waiting.length}</span>
        </button>
        <button type="button" aria-pressed={showReviewed} onClick={() => setShowReviewed(true)}>
          Reviewed <span className="count">{records.length}</span>
        </button>
      </div>
      {showReviewed
        ? records.length > 0
          ? <ul>{records.map((record) => row(queue.find((change) => change.id === record.caseId)!, record))}</ul>
          : <p className="queue-empty">Reviewed pull requests will appear here as you submit decisions.</p>
        : <>
          {flagged.length > 0 && <>
            <h2 className="queue-group">Flagged for attention</h2>
            <ul>{flagged.map((change) => row(change))}</ul>
          </>}
          {other.length > 0 && <>
            <h2 className="queue-group">Other changes</h2>
            <ul>{other.map((change) => row(change))}</ul>
          </>}
        </>}
    </section>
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

function EvidenceTabs({
  change, section, onSection,
}: {
  change: Change; section: EvidenceSection; onSection: (section: EvidenceSection) => void;
}) {
  function moveTab(event: KeyboardEvent) {
    const active = evidenceTabs.findIndex((tab) => tab.id === section);
    const last = evidenceTabs.length - 1;
    let next: number;
    switch (event.key) {
      case 'ArrowLeft': next = active === 0 ? last : active - 1; break;
      case 'ArrowRight': next = active === last ? 0 : active + 1; break;
      case 'Home': next = 0; break;
      case 'End': next = last; break;
      default: return;
    }
    event.preventDefault();
    const id = evidenceTabs[next].id;
    onSection(id);
    document.getElementById(`review-tab-${id}`)?.focus();
  }

  return (
    <div className="evidence-tabs" role="tablist" aria-label="Pull request evidence" onKeyDown={moveTab}>
      {evidenceTabs.map(({ id, title }) => (
        <button key={id} type="button" role="tab" id={`review-tab-${id}`} aria-selected={section === id}
          aria-controls="review-evidence" tabIndex={section === id ? 0 : -1} onClick={() => onSection(id)}>
          {title}
          {id !== 'overview' && <span className="count" aria-hidden="true">{id === 'files' ? change.files.length : change.checks.length}</span>}
        </button>
      ))}
    </div>
  );
}

export function Review({
  change, record, view, onView, section, onSection, draft, onDraft, onSubmit, onChooseNext,
  onEvidence, error, closed, highlighted, headingLevel: Title = 'h1', showTabs = true, originalEvidenceOnly = false,
}: {
  change: Change;
  record?: Decision;
  view: View;
  onView: (view: View) => void;
  section: EvidenceSection;
  onSection: (section: EvidenceSection) => void;
  draft: Draft;
  onDraft: (draft: Draft) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onChooseNext?: () => void;
  onEvidence: (id: string) => void;
  error: string;
  closed: boolean;
  highlighted: string;
  headingLevel?: 'h1' | 'h2';
  showTabs?: boolean;
  originalEvidenceOnly?: boolean;
}) {
  const flags = flagsFor(change);
  const evidence = evidenceFor(change);
  const locked = !!record || closed;
  const isFlaggedApproval = flags.length > 0 && draft.action === 'approve';
  const selected = originalEvidenceOnly ? [] : record ? record.evidence.map((item) => item.id) : draft.evidence;
  const EvidenceRow = originalEvidenceOnly ? 'div' : 'label';

  const actionsBar = !originalEvidenceOnly && (
    <div className="toolbar-actions">
      <ViewControl view={view} onView={onView} />
      {!locked && <button type="button" className="button" onClick={() => document.getElementById('review-form-title')?.focus()}>
        Review changes
      </button>}
    </div>
  );

  function changeEvidence(id: string) {
    const next = selected.includes(id) ? selected.filter((item) => item !== id) : [...selected, id];
    onDraft({ ...draft, evidence: next });
  }

  return (
    <article className={originalEvidenceOnly ? 'review original-evidence' : 'review'} aria-labelledby="change-title">
      <header className="review-top">
        <div className="case-heading">
          <Title id="change-title" tabIndex={-1}>{change.title} <span className="pr-number">#{change.id}</span></Title>
        </div>
        <div className="review-status">
          <PullRequestStateBadge state={pullRequestState(record)} />
          <span className="review-author">Proposed by an AI coding agent</span>
          {record && record.action !== 'approve' && <span className="review-author">· {actions[record.action].status}</span>}
          {change.urgency && record?.action !== 'approve' && <Badge tone="amber">Urgent · Checkout blocked</Badge>}
          {!showTabs && actionsBar}
        </div>
        <p className="request">{change.request}</p>
      </header>

      {showTabs && <div className="review-toolbar">
        <EvidenceTabs change={change} section={section} onSection={onSection} />
        {actionsBar}
      </div>}

      <div id="review-evidence" className="review-evidence" {...(showTabs ? { role: 'tabpanel', tabIndex: 0, 'aria-labelledby': `review-tab-${section}` } : {})}>
        {!originalEvidenceOnly && flags.length === 0 && <p className="flag-none">No rule flagged this change. Brunch checks a short list of signals, so other issues can still be present.</p>}
        {!originalEvidenceOnly && flags.length > 0 && (
          <section className="flag-list" aria-label="Review flags">
            {flags.map((flag) => (
              <div className="flag" key={`${flag.rule}-${flag.target}`}>
                <p className="flag-copy">
                  <strong>{rules[flag.rule].label}</strong> <span>{rules[flag.rule].explanation}</span>{' '}
                  <span className="flag-caveat">A flag marks where to look. It isn’t a verdict on the change.</span>
                </p>
                <button type="button" className="text-button" onClick={() => onEvidence(flag.target)}>
                  View evidence <span aria-hidden="true">↓</span>
                </button>
              </div>
            ))}
          </section>
        )}

        <div className={`evidence-layout${section === 'overview' ? ' evidence-overview' : ''}`}>
          {section !== 'checks' && (
            <section className="evidence-section" aria-labelledby="diff-title">
              <h2 id="diff-title">Files changed</h2>
              {!originalEvidenceOnly && view === 'guided' && <p className="section-description">{change.annotation}</p>}
              {change.files.map((file) => {
                const added = file.lines.filter((line) => line.kind === 'add').length;
                const removed = file.lines.filter((line) => line.kind === 'remove').length;
                return (
                  <div className="diff" key={file.path}>
                    <div className="file-label">
                      <code>{file.path}</code>
                      <span className="diff-count" role="img" aria-label={`${added} added, ${removed} removed`}>
                        <span className="check-pass">+{added}</span>
                        <span className="check-fail">−{removed}</span>
                      </span>
                    </div>
                    {file.lines.map((line) => {
                      const item = evidence.find((entry) => entry.id === line.id);
                      return (
                        <EvidenceRow key={line.id}
                          className={`diff-line diff-${line.kind}${selected.includes(line.id) ? ' cited' : ''}${highlighted === line.id ? ' highlighted' : ''}`}
                          id={locked ? `evidence-${line.id}` : undefined} tabIndex={locked ? -1 : undefined}>
                          {!originalEvidenceOnly && <input type="checkbox" id={locked ? undefined : `evidence-${line.id}`} checked={selected.includes(line.id)} disabled={locked}
                            onChange={() => changeEvidence(line.id)} aria-label={`Cite ${item?.label}`} />}
                          <span className="line-number" aria-hidden="true">{line.number}</span>
                          <span className="line-mark" aria-hidden="true">{diffMarks[line.kind]}</span>
                          <LineText line={line} lines={file.lines} />
                        </EvidenceRow>
                      );
                    })}
                  </div>
                );
              })}
            </section>
          )}

          {section !== 'files' && (
            <section className="evidence-section" aria-labelledby="checks-title">
              <div className="section-title"><h2 id="checks-title">Checks</h2><CheckSummary checks={change.checks} /></div>
              <div className="check-list">
                {change.checks.map((check) => (
                  <EvidenceRow key={check.id} className={`check-row${selected.includes(check.id) ? ' cited' : ''}${highlighted === check.id ? ' highlighted' : ''}`}
                    id={locked ? `evidence-${check.id}` : undefined} tabIndex={locked ? -1 : undefined}>
                    <span><strong>{check.title}</strong><small>{check.detail}</small></span>
                    <span className={`check-result check-${check.status}`}>{check.status === 'pass' ? 'Passed' : 'Failed'}</span>
                    {!originalEvidenceOnly && <Cite id={check.id} label={check.title} checked={selected.includes(check.id)} locked={locked} onChange={() => changeEvidence(check.id)} />}
                  </EvidenceRow>
                ))}
              </div>
              {!originalEvidenceOnly && <p className="check-footnote">Passing checks only cover the situations they test.</p>}
            </section>
          )}
        </div>
      </div>

      {originalEvidenceOnly ? null : record ? (
        <div className="panel recorded-review">
          <div>
            <h2 id="recorded-title" tabIndex={-1}>Decision recorded</h2>
            <p>{actions[record.action].status} by {record.actor.name}.</p>
            {record.note && <p className="saved-note">{record.note}</p>}
            {record.uncertainty && <p className="saved-note"><strong>Uncertainty</strong> · {record.uncertainty}</p>}
          </div>
          {!closed && onChooseNext && <button type="button" className="button" onClick={onChooseNext}>Choose another change</button>}
        </div>
      ) : closed ? <p className="panel recorded-review">The round ended before this change received a decision.</p> : (
        <form className="panel decision-form" aria-labelledby="review-form-title" onSubmit={onSubmit}>
          <h2 id="review-form-title" tabIndex={-1}>Submit a review</h2>
          <div className="cited-summary" aria-live="polite">
            {selected.length > 0
              ? <><span className="subtle">Citing</span>{evidence.filter((item) => selected.includes(item.id)).map((item) => <span className="cited-chip" key={item.id}>{item.label}</span>)}</>
              : <span className="subtle">Tick a code line or use <strong>+ Cite</strong> on a check above to cite it as evidence.</span>}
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
              {isFlaggedApproval && <ul className="requirements" aria-label="Needed to approve a flagged change">
                {([['Evidence cited', selected.length > 0], ['Explanation', !!draft.note.trim()], ['Uncertainty stated', !!draft.uncertainty.trim()]] as const).map(([name, met]) => (
                  <li key={name} className={met ? 'met' : undefined}><span aria-hidden="true">{met ? '✓' : '○'}</span>{name}<span className="sr-only">{met ? ', done' : ', needed'}</span></li>
                ))}
              </ul>}
              {draft.action === 'approve' && !isFlaggedApproval && <p className="section-description">Submitting this approval sends the change live in the practice shop.</p>}
              <label htmlFor="review-note">
                {draft.action === 'inquire' ? 'What information would help?' : isFlaggedApproval ? 'What did you check, and why approve?' : 'Review note'}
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
            <button type="submit" className="button primary" disabled={!draft.action}>Submit review</button>
          </div>
        </form>
      )}
    </article>
  );
}
