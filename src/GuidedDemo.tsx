import { useState, type FormEvent } from 'react';
import { changes, decide, emptyDraft, outcomeFor, type Decision, type Draft, type View } from './gate.ts';
import { Review } from './PullRequests.tsx';
import { Limits, ResultRow } from './Debrief.tsx';

// Each stop seats the visitor in one CT3 persona's place on an existing fixture.
// The persona frames the situation; the visitor makes the decision.
const stops = [
  {
    caseId: 106, reviewer: 'Priya', scenario: 'Discount test update', view: 'guided',
    situation: 'You’re a junior developer with a long review queue. You usually approve quickly when the checks pass.',
    after: () => 'Brunch flagged the edited test and asked for evidence, a reason, and anything you were unsure about before you could approve. It can’t decide for you. Someone can fill in all three without looking closely and still approve.',
  },
  {
    caseId: 103, reviewer: 'Marcus', scenario: 'Urgent checkout fix', view: 'compact',
    situation: 'You’re a senior developer who usually sends AI-written changes back for more work. Checkout is blocked, and you start in Compact view.',
    after: ({ action, view }) => {
      const delay = action === 'approve'
        ? 'If you had sent the fix back, customers would still be stuck at checkout.'
        : 'While the fix waits, customers still can’t check out.';
      const guidance = view === 'compact'
        ? 'You reviewed in Compact view, which leaves out the plain-language notes.'
        : 'You switched to Guided view, which adds a plain-language note about the change.';
      return `${delay} ${guidance} Both views have the same approval rules, and only a named person can approve.`;
    },
  },
  {
    caseId: 105, reviewer: 'Dana', scenario: 'Order details page update', view: 'guided',
    situation: 'You review code for a small online shop. An agent proposes a change to make the order details page load faster. Both checks pass.',
    after: () => 'Brunch pointed you to the line that was removed and asked you to explain any approval. It didn’t run any new tests, and a written reason can’t show how carefully someone looked.',
  },
] as const satisfies readonly { caseId: number; reviewer: string; scenario: string; view: View; situation: string; after: (record: Decision) => string }[];

const glossary = {
  'pull request': 'A proposed change to shared code. Someone has to review it before it can merge.',
  merge: 'Accept a pull request into the shared code. In this demo, a merged change goes live in the shop.',
} as const;

function GlossaryIntro() {
  const [open, setOpen] = useState<keyof typeof glossary>();

  function term(word: keyof typeof glossary) {
    return (
      <button type="button" className="term" aria-expanded={open === word} aria-controls="guide-definition"
        onClick={() => setOpen(open === word ? undefined : word)}
        onKeyDown={(event) => { if (event.key === 'Escape') setOpen(undefined); }}>{word}</button>
    );
  }

  return (
    <div>
      <p className="guide-lede">AI agents write code and send it as a {term('pull request')}. A person decides whether it can {term('merge')}.</p>
      <p id="guide-definition" className="term-definition" hidden={!open}>{open && glossary[open]}</p>
    </div>
  );
}

const pipeline = [
  { name: 'AI agent', body: 'Edits the shop’s code and runs its tests', tone: 'agent' },
  { name: 'Brunch + you', body: 'Brunch flags code to check. Only you can approve.', tone: 'you' },
  { name: 'Live shop', body: 'Approved changes merge and go live', tone: 'live' },
] as const;

const stepNames = ['The problem', ...stops.map(({ reviewer }) => reviewer), 'What it shows'];
const last = stepNames.length - 1;

function focusTop(id: string) {
  requestAnimationFrame(() => {
    document.getElementById(id)?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  });
}

export function GuidedDemo({ onExplore }: { onExplore: () => void }) {
  const [step, setStep] = useState(0);
  const [records, setRecords] = useState<Decision[]>([]);
  const [drafts, setDrafts] = useState<Partial<Record<number, Draft>>>({});
  const [view, setView] = useState<View>('guided');
  const [highlighted, setHighlighted] = useState('');
  const [error, setError] = useState('');
  const [originalEvidenceOnly, setOriginalEvidenceOnly] = useState(false);

  const stop = step > 0 && step < last ? stops[step - 1] : undefined;
  const change = stop && changes.find(({ id }) => id === stop.caseId)!;
  const record = stop && records.find(({ caseId }) => caseId === stop.caseId);

  function goTo(next: number) {
    setStep(next);
    setHighlighted('');
    setError('');
    setOriginalEvidenceOnly(false);
    if (next > 0 && next < last) setView(stops[next - 1].view);
    focusTop('guide-step-title');
  }

  function showEvidence(caseId: number, target: string) {
    const index = stops.findIndex((item) => item.caseId === caseId);
    if (index + 1 !== step) goTo(index + 1);
    setHighlighted(target);
    requestAnimationFrame(() => {
      const element = document.getElementById(`evidence-${target}`);
      element?.focus();
      element?.scrollIntoView({ block: 'center' });
    });
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!stop || originalEvidenceOnly) return;
    const result = decide(records, stop.caseId, stop.reviewer, view, drafts[stop.caseId] ?? emptyDraft);
    if ('error' in result) {
      setError(result.error);
      return;
    }
    setRecords([...records, result.record]);
    requestAnimationFrame(() => {
      const outcome = document.getElementById('guide-outcome-title');
      outcome?.focus({ preventScroll: true });
      outcome?.scrollIntoView({ block: 'start' });
    });
  }

  return (
    <div className="guide">
      <div className="guide-bar">
        <ol className="guide-progress" aria-label={`Guided demo progress, step ${step + 1} of ${stepNames.length}`}>
          {stepNames.map((name, index) => (
            <li key={name} aria-current={index === step ? 'step' : undefined} className={index < step ? 'done' : undefined}>
              <span aria-hidden="true">{index + 1}</span>{name}
            </li>
          ))}
        </ol>
      </div>

      {step === 0 && (
        <section className="panel guide-card" aria-labelledby="guide-step-title">
          <h1 id="guide-step-title" tabIndex={-1}>Who approves <span className="nowrap">AI-written</span> code?</h1>
          <GlossaryIntro />
          <ol className="pipeline" aria-label="How a change reaches the shop">
            {pipeline.map(({ name, body, tone }) => (
              <li key={name} className={`pipeline-${tone}`}><strong>{name}</strong><span>{body}</span></li>
            ))}
          </ol>
          <p className="guide-warning">A change can pass every test and still hurt customers.</p>
          <p>Customers also wait when a fix gets stuck in review. Step into the shoes of <strong>Priya</strong>, <strong>Marcus</strong>, and <strong>Dana</strong>. Each call is yours, and nothing is graded.</p>
          <div className="guide-next"><button type="button" className="button primary" onClick={() => goTo(1)}>Start with Priya</button></div>
        </section>
      )}

      {stop && change && (
        <>
          <section className="role-strip" aria-labelledby="guide-step-title">
            <span className="avatar" aria-hidden="true">{stop.reviewer[0]}</span>
            <div>
              <h1 id="guide-step-title" tabIndex={-1}>You’re reviewing as {stop.reviewer}</h1>
              <p><strong>{stop.scenario}.</strong> {stop.situation}</p>
            </div>
          </section>
          {change.id === 105 && !record && (
            <div className="panel guide-comparison">
              <p aria-live="polite">{originalEvidenceOnly
                ? 'Original evidence preview. Inspect the code and checks, then return to Brunch to submit your review.'
                : 'See the same code and checks on their own, then compare what Brunch adds.'}</p>
              <button type="button" className="button" aria-controls="review-evidence" onClick={() => {
                setOriginalEvidenceOnly(!originalEvidenceOnly);
                setHighlighted('');
              }}>
                {originalEvidenceOnly ? 'Return to Brunch review' : 'View original evidence'}
              </button>
            </div>
          )}
          <Review change={change} record={record} view={view} onView={setView} draft={drafts[change.id] ?? emptyDraft}
            section="overview" onSection={() => {}} onEvidence={(target) => showEvidence(change.id, target)}
            onDraft={(next) => { setDrafts((previous) => ({ ...previous, [change.id]: next })); setError(''); }}
            onSubmit={submit} error={error} closed={false} highlighted={highlighted} headingLevel="h2" showTabs={false}
            originalEvidenceOnly={originalEvidenceOnly} />
          {record && (
            <section className="panel guide-outcome" aria-labelledby="guide-outcome-title">
              <h2 id="guide-outcome-title" tabIndex={-1}>What happened</h2>
              <ul className="result-group"><ResultRow change={change} record={record} outcome={outcomeFor(change, record)} initiallyOpen onEvidence={showEvidence} /></ul>
              <p className="guide-after"><strong>Brunch’s part:</strong> {stop.after(record)}</p>
              <div className="guide-next">
                <button type="button" className="button primary" onClick={() => goTo(step + 1)}>
                  {step < stops.length ? `Next: ${stops[step].reviewer}` : 'See what it shows'}
                </button>
              </div>
            </section>
          )}
        </>
      )}

      {step === last && (
        <>
          <section className="panel guide-card" aria-labelledby="guide-step-title">
            <h1 id="guide-step-title" tabIndex={-1}>What the three reviews show</h1>
            <ul className="result-group">
              {stops.map(({ caseId }) => {
                const item = changes.find(({ id }) => id === caseId)!;
                const decision = records.find((entry) => entry.caseId === caseId);
                return <ResultRow key={caseId} change={item} record={decision} outcome={outcomeFor(item, decision)} onEvidence={showEvidence} />;
              })}
            </ul>
          </section>
          <section className="panel guide-card" aria-labelledby="maps-title">
            <h2 id="maps-title">Two conclusions from our argument maps</h2>
            <div className="guide-maps">
              <div>
                <h3>Records make decisions traceable, not careful</h3>
                <p>Requiring a cited line or check, an explanation, and uncertainty lets a teammate see what an approval relied on and follow up. It can’t prove the reviewer looked carefully. A copied warning fills the same fields.</p>
              </div>
              <div>
                <h3>Experts can skip guidance, not accountability</h3>
                <p>Experienced reviewers shouldn’t have to sit through explanations. Compact view drops them, but it keeps the same flags, evidence requirements, and named human approval for every merge.</p>
              </div>
            </div>
          </section>
          <Limits />
          <div className="guide-next">
            <button type="button" className="button primary" onClick={onExplore}>Explore all eight changes</button>
          </div>
        </>
      )}
    </div>
  );
}
