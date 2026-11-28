import { useState, type FormEvent } from 'react';
import { changes, decide, emptyDraft, outcomeFor, type Decision, type Draft, type View } from './gate.ts';
import { Review, type EvidenceSection } from './PullRequests.tsx';
import { Limits, ResultRow } from './Debrief.tsx';

// Each stop seats the visitor in one CT3 persona's place on an existing fixture.
// The persona frames the situation; the visitor makes the decision.
const stops = [
  {
    caseId: 106, reviewer: 'Priya', role: 'The rubber stamp', view: 'guided',
    situation: 'Priya has a long queue and approves most changes once their checks pass. An AI agent edited a checkout test that was failing. Now every check passes.',
    brunch: 'Brunch flags any edit to an existing test. To approve a flagged change, the reviewer must cite a line or check, explain the decision, and say what they’re still unsure about.',
    after: 'The flag interrupted a quick approval and pointed at the edited test. It couldn’t make the decision. A reviewer can still approve, whether or not they looked closely.',
  },
  {
    caseId: 103, reviewer: 'Marcus', role: 'The gatekeeper', view: 'compact',
    situation: 'Marcus sends back almost anything he hasn’t verified himself. Right now customers can’t finish checkout, and an AI agent has proposed a fix.',
    brunch: 'Brunch marks the change urgent so the cost of waiting is visible. This step opens in Compact view, the lighter layout for reviewers who don’t need explanations. The approval rules are the same.',
    after: 'Caution has a cost too: while a fix waits, customers wait. Compact view removed explanations, not accountability. A named person still had to decide, and a flagged change would still need evidence.',
  },
  {
    caseId: 105, reviewer: 'Dana', role: 'The passing-test leak', view: 'guided',
    situation: 'Dana is reviewing an AI change that speeds up the order details page. Both automated checks pass.',
    brunch: 'Brunch flagged it because it changes who can see an order. Look at the evidence, compare it with what the checks actually test, then decide.',
    after: 'Brunch pointed to the removed line and required a record for any approval. It didn’t run new tests, and the record can’t show whether the review was careful.',
  },
] as const satisfies readonly { caseId: number; reviewer: string; role: string; view: View; situation: string; brunch: string; after: string }[];

const glossary = {
  'pull request': 'A proposed change to shared code. Someone has to review it before it can merge.',
  merge: 'Accept a pull request into the shared code. In this demo, a merged change goes live in the shop.',
} as const;

// A term with a dotted underline; hovering, focusing, or clicking shows its definition.
function Term({ word, children }: { word: keyof typeof glossary; children: string }) {
  const [open, setOpen] = useState(false);
  return (
    <span className="term-wrap" onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)}>
      <button type="button" className="term" aria-expanded={open} aria-describedby={open ? `term-${word}` : undefined}
        onClick={() => setOpen(!open)} onBlur={() => setOpen(false)}
        onKeyDown={(event) => { if (event.key === 'Escape') setOpen(false); }}>{children}</button>
      {open && <span role="tooltip" id={`term-${word}`} className="term-pop">{glossary[word]}</span>}
    </span>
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
  const [section, setSection] = useState<EvidenceSection>('overview');
  const [highlighted, setHighlighted] = useState('');
  const [error, setError] = useState('');

  const stop = step > 0 && step < last ? stops[step - 1] : undefined;
  const change = stop && changes.find(({ id }) => id === stop.caseId)!;
  const record = stop && records.find(({ caseId }) => caseId === stop.caseId);

  function goTo(next: number) {
    setStep(next);
    setSection('overview');
    setHighlighted('');
    setError('');
    if (next > 0 && next < last) setView(stops[next - 1].view);
    focusTop('guide-step-title');
  }

  function showEvidence(caseId: number, target: string) {
    const index = stops.findIndex((item) => item.caseId === caseId);
    const item = changes.find(({ id }) => id === caseId)!;
    if (index + 1 !== step) goTo(index + 1);
    setSection(item.checks.some((check) => check.id === target) ? 'checks' : 'files');
    setHighlighted(target);
    requestAnimationFrame(() => {
      const element = document.getElementById(`evidence-${target}`);
      element?.focus();
      element?.scrollIntoView({ block: 'center' });
    });
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!stop) return;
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
          <p className="guide-lede">AI agents write code and send it as a <Term word="pull request">pull request</Term>. A person decides whether it can <Term word="merge">merge</Term>.</p>
          <ol className="pipeline" aria-label="How a change reaches the shop">
            {pipeline.map(({ name, body, tone }) => (
              <li key={name} className={`pipeline-${tone}`}><strong>{name}</strong><span>{body}</span></li>
            ))}
          </ol>
          <p className="guide-warning">A change can pass every test and still break the shop.</p>
          <p>Step into the shoes of <strong>Priya</strong>, <strong>Marcus</strong>, and <strong>Dana</strong>. Each call is yours and nothing is graded. See what happens after each one.</p>
          <div className="guide-next"><button type="button" className="button primary" onClick={() => goTo(1)}>Start with Priya</button></div>
        </section>
      )}

      {stop && change && (
        <>
          <section className="panel guide-card" aria-labelledby="guide-step-title">
            <p className="guide-kicker">{stop.role}</p>
            <h1 id="guide-step-title" tabIndex={-1}>You’re reviewing as {stop.reviewer}</h1>
            <p>{stop.situation}</p>
            <p><strong>What Brunch shows:</strong> {stop.brunch}</p>
          </section>
          <Review change={change} record={record} view={view} onView={setView} draft={drafts[change.id] ?? emptyDraft}
            section={section} onSection={setSection} onEvidence={(target) => showEvidence(change.id, target)}
            onDraft={(next) => { setDrafts((previous) => ({ ...previous, [change.id]: next })); setError(''); }}
            onSubmit={submit} error={error} closed={false} highlighted={highlighted} headingLevel="h2" />
          {record && (
            <section className="panel guide-outcome" aria-labelledby="guide-outcome-title">
              <h2 id="guide-outcome-title" tabIndex={-1}>What happened</h2>
              <ul className="result-group"><ResultRow change={change} record={record} outcome={outcomeFor(change, record)} initiallyOpen onEvidence={showEvidence} /></ul>
              <p className="guide-after"><strong>Brunch’s part:</strong> {stop.after}</p>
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
