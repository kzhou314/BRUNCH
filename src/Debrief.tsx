import { actions, lessonFor, outcomeFor, queue, type Change, type Decision } from './gate.ts';
import { PullRequestStateBadge } from './review-ui.tsx';

type OpenEvidence = (caseId: number, target: string) => void;

type CaseResult = {
  change: Change;
  record?: Decision;
  outcome: ReturnType<typeof outcomeFor>;
};

export function ResultRow({
  change, record, outcome, initiallyOpen, onEvidence,
}: CaseResult & {
  initiallyOpen?: boolean;
  onEvidence: OpenEvidence;
}) {
  const recommendation = change.truth.recommendedAction;
  const suggestedReview = recommendation === 'approve' ? 'Approve' : actions[recommendation].label;
  const lesson = lessonFor(change, record);
  const missing = change.truth.missingCheck;

  return (
    <li className="outcome">
      <details open={initiallyOpen || undefined}>
        <summary className="result-row">
          <span className="result-chevron" aria-hidden="true" />
          <span className="result-name">
            <strong>{change.title}</strong>
            <span className="pr-number">#{change.id}</span>
            {outcome.concern && <span className="result-concern">{outcome.concern}</span>}
          </span>
          <span className="result-state">
            <small>State</small>
            <PullRequestStateBadge state={outcome.state} />
          </span>
          <span className="result-review">
            <small>Your review</small>
            <span>{record ? actions[record.action].review : 'Not reviewed'}</span>
          </span>
          {record ? <span className="result-recommendation">
            <small>Suggested review</small>
            <strong>{suggestedReview}</strong>
          </span> : <span className="result-recommendation result-unavailable" aria-hidden="true">—</span>}
        </summary>
        <div className="outcome-detail">
          <p className="outcome-consequence">{outcome.consequence}</p>
          {record && <div className="outcome-feedback">
            <p><strong>Reviewed by</strong> {record.actor.name}</p>
            {record.note && <p><strong>Their note</strong> “{record.note}”</p>}
            {record.uncertainty && <p><strong>Still unsure about</strong> {record.uncertainty}</p>}
            {lesson && <p className="outcome-lesson">{lesson}</p>}
            <p><strong>Why this suggestion</strong> {change.truth.finding}</p>
            <p><strong>What to check</strong> {change.truth.followUp}</p>
            {missing && <div className="missing-check">
              <p><strong>A check this PR didn’t include</strong> <span className="subtle">Scripted result for this scenario. Brunch didn’t write or run it.</span></p>
              <p>{missing.title} · <span className="check-fail">{missing.result}</span></p>
            </div>}
            <div className="feedback-citations">
              {record.evidence.length > 0 ? <>
                <strong>Cited evidence</strong>
                <ul role="list">
                  {record.evidence.map((item) => (
                    <li key={item.id}>
                      <button type="button" className="text-button" onClick={() => onEvidence(change.id, item.id)}>
                        {item.label}
                      </button>
                    </li>
                  ))}
                </ul>
              </> : <span>No evidence cited.</span>}
            </div>
          </div>}
        </div>
      </details>
    </li>
  );
}

export function Limits() {
  return (
    <section className="panel limits" aria-labelledby="limits-title">
      <h2 id="limits-title">What Brunch did and didn’t do</h2>
      <ul>
        <li>Every merge needed your approval. No flag, check, or deadline could approve a change for you.</li>
        <li>Flags pointed to code worth a closer look. They didn’t decide whether a change was safe, and no flag didn’t mean safe.</li>
        <li>Your record shows what you cited and why. It makes a decision traceable, not correct.</li>
        <li>These are scripted cases for a fictional shop. They show how a decision leads to a consequence, not how often real reviews go wrong.</li>
      </ul>
    </section>
  );
}

export function Debrief({
  records, onEvidence,
}: {
  records: readonly Decision[];
  onEvidence: OpenEvidence;
}) {
  const results = queue.map((change) => {
    const record = records.find((item) => item.caseId === change.id);
    return { change, record, outcome: outcomeFor(change, record) };
  });
  const reviewed = records.map((record) => results.find(({ change }) => change.id === record.caseId)!);
  const waiting = results.filter(({ record }) => !record);
  const firstConcern = reviewed.find(({ outcome }) => outcome.concern);
  const urgentOpen = results.find(({ change, outcome }) => change.urgency && outcome.state === 'Open');

  return (
    <div className="debrief">
      <section className="panel round-summary" aria-labelledby="round-summary-title">
        <header>
          <h2 id="round-summary-title">Round summary</h2>
          <span>{records.length} of {queue.length} reviewed</span>
        </header>
        <dl>
          <div><dt>Merged</dt><dd>{reviewed.filter(({ outcome }) => outcome.state === 'Merged').length}</dd></div>
          <div><dt>Changes requested</dt><dd>{records.filter(({ action }) => action === 'revise').length}</dd></div>
          <div><dt>Awaiting information</dt><dd>{records.filter(({ action }) => action === 'inquire').length}</dd></div>
          <div><dt>Unreviewed</dt><dd>{waiting.length}</dd></div>
        </dl>
        {urgentOpen && <p className="round-attention">
          <strong>Shop impact</strong> {urgentOpen.change.urgency}{' '}
          <span className="pr-number">#{urgentOpen.change.id}</span>
        </p>}
      </section>

      <section className="panel result-group" aria-labelledby="results-title">
        <header className="result-group-header">
          <h2 id="results-title">Pull requests</h2>
          <span className="result-state" aria-hidden="true">State</span>
          <span className="result-review" aria-hidden="true">Your review</span>
          <span className="result-recommendation" aria-hidden="true">Suggested review</span>
        </header>
        <section aria-labelledby="outcomes-title">
          <h3 id="outcomes-title" className="result-subheading">Reviewed this round</h3>
          <ul>
            {reviewed.map((row) => (
              <ResultRow key={row.change.id} {...row} onEvidence={onEvidence}
                initiallyOpen={row.change.id === firstConcern?.change.id} />
            ))}
          </ul>
        </section>
        <section aria-labelledby="waiting-title">
          <h3 id="waiting-title" className="result-subheading">Unreviewed this round</h3>
          <ul>
            {waiting.map((row) => <ResultRow key={row.change.id} {...row} onEvidence={onEvidence} />)}
          </ul>
        </section>
      </section>

      <Limits />
    </div>
  );
}
