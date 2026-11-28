import fixtures from './cases.json' with { type: 'json' };

export const decisionLimit = 3;

type Area = 'general' | 'permissions' | 'existing-test' | 'sensitive-setting';

type DiffLine = {
  id: string;
  number: number;
  kind: 'add' | 'remove' | 'context';
  text: string;
};

type Check = {
  id: string;
  title: string;
  status: 'pass' | 'fail';
  detail: string;
};

export type Change = {
  id: number;
  title: string;
  request: string;
  urgency?: string;
  files: readonly { path: string; area: Area; lines: readonly DiffLine[] }[];
  annotation: string;
  checks: readonly Check[];
  truth: {
    problem: boolean;
    recommendedAction: Action;
    finding: string;
    followUp: string;
    mergedImpact?: string;
    mergedConcern?: string;
    heldImpact?: string;
    missingCheck?: { title: string; result: string };
  };
  claims: readonly string[];
};

export const changes = fixtures as readonly Change[];

export const rules = {
  permissions: {
    label: 'Permissions changed',
    explanation: 'This edit touches code that decides who can see or do something.',
  },
  'existing-test': {
    label: 'Existing test edited',
    explanation: 'This edit changes or removes part of an existing automated test.',
  },
  'sensitive-setting': {
    label: 'Sensitive setting changed',
    explanation: 'This edit changes a setting that affects the shop’s operation.',
  },
  'failed-check': {
    label: 'Automated check failed',
    explanation: 'At least one automated check reported a failure.',
  },
} as const;

type Rule = keyof typeof rules;
type Flag = { rule: Rule; target: string };

const areas = ['permissions', 'existing-test', 'sensitive-setting'] as const;

export function flagsFor(change: Change): Flag[] {
  const flags: Flag[] = [];
  for (const area of areas) {
    for (const file of change.files.filter((item) => item.area === area)) {
      const editedLine = file.lines.find((line) => line.kind !== 'context');
      if (editedLine) flags.push({ rule: area, target: editedLine.id });
    }
  }
  for (const check of change.checks.filter((item) => item.status === 'fail')) {
    flags.push({ rule: 'failed-check', target: check.id });
  }
  return flags;
}

export const queue = [...changes].sort((left, right) => {
  const priority = (change: Change) => {
    const firstFlag = flagsFor(change)[0];
    if (firstFlag) return Object.keys(rules).indexOf(firstFlag.rule);
    return change.urgency ? 4 : 5;
  };
  return priority(left) - priority(right) || left.id - right.id;
});

export type Evidence = { id: string; label: string; excerpt: string };

export function evidenceFor(change: Change): Evidence[] {
  const lines = change.files.flatMap((file) => file.lines.map((line) => ({
    id: line.id,
    label: `${file.path} · line ${line.number} (${line.kind === 'context' ? 'unchanged' : line.kind === 'add' ? 'added' : 'removed'})`,
    excerpt: line.text,
  })));
  return lines.concat(change.checks.map((check) => ({
    id: check.id,
    label: `${check.title} · ${check.status === 'pass' ? 'Passed' : 'Failed'}`,
    excerpt: check.detail,
  })));
}

export const actions = {
  approve: { label: 'Approve & merge', review: 'Approved', status: 'Merged' },
  revise: { label: 'Request changes', review: 'Changes requested', status: 'Changes requested' },
  inquire: { label: 'Ask for information', review: 'Information requested', status: 'Awaiting information' },
} as const;

export type Action = keyof typeof actions;
export type View = 'guided' | 'compact';

export type Draft = {
  action: Action | '';
  evidence: readonly string[];
  note: string;
  uncertainty: string;
};

export const emptyDraft: Draft = { action: '', evidence: [], note: '', uncertainty: '' };

export type Decision = {
  caseId: number;
  actor: { kind: 'human'; name: string };
  action: Action;
  view: View;
  flags: readonly Flag[];
  checks: readonly Check[];
  evidence: readonly Evidence[];
  note: string;
  uncertainty: string;
};

type DecisionResult = { error: string } | { record: Decision };

export function decide(
  records: readonly Decision[],
  caseId: number,
  name: string,
  view: View,
  draft: Draft,
): DecisionResult {
  const change = changes.find((item) => item.id === caseId);
  if (!change) return { error: 'Choose a change from the queue.' };
  if (records.length >= decisionLimit) return { error: 'This practice round is complete.' };
  if (records.some((record) => record.caseId === caseId)) {
    return { error: 'You already recorded a decision for this change.' };
  }
  const reviewer = name.trim();
  if (!reviewer) return { error: 'Enter a reviewer name to record your decision.' };
  const { action } = draft;
  if (!Object.hasOwn(actions, action)) return { error: 'Choose a decision to record.' };
  const evidence = evidenceFor(change).filter((item) => draft.evidence.includes(item.id));
  const flags = flagsFor(change);
  const note = draft.note.trim();
  const uncertainty = draft.uncertainty.trim();
  if (action === 'approve' && flags.length) {
    if (evidence.length === 0) return { error: 'Select a code line or test result as evidence.' };
    if (note.length === 0) return { error: 'Explain what you checked and why you’re approving.' };
    if (uncertainty.length === 0) return { error: 'Add any remaining uncertainty, or enter “None.”' };
  }
  return {
    record: { caseId, actor: { kind: 'human', name: reviewer }, action: action as Action, view, flags, checks: change.checks, evidence, note, uncertainty },
  };
}

export type Tone = 'neutral' | 'amber' | 'green' | 'red' | 'plum';
export type PullRequestState = 'Open' | 'Merged';

export function pullRequestState(decision?: Decision): PullRequestState {
  return decision?.action === 'approve' ? 'Merged' : 'Open';
}

// Debrief-only explanation of what a completed record does and does not establish.
export function lessonFor(change: Change, decision?: Decision): string | undefined {
  if (decision?.action !== 'approve' || !change.truth.problem) return undefined;
  if (flagsFor(change).length) {
    return 'Your approval met every requirement: cited evidence, an explanation, and your uncertainty. The record shows what you relied on, so a teammate can follow up. It can’t show that the review was enough.';
  }
  return 'No rule flagged this change, and its checks passed. Neither meant it was safe.';
}

export function outcomeFor(change: Change, decision?: Decision): { state: PullRequestState; consequence: string; concern?: string } {
  const state = pullRequestState(decision);
  if (state === 'Merged') {
    const concern = change.truth.problem
      ? change.truth.mergedConcern ?? 'Problem went live'
      : decision?.checks.some((check) => check.status === 'fail') ? 'Merged with a failed check' : undefined;
    return { state, consequence: change.truth.mergedImpact ?? 'The change went live in the shop.', concern };
  }

  const disposition = decision?.action === 'revise'
    ? change.truth.problem ? 'The proposed change was sent back for revision.' : 'A working change was sent back for rework.'
    : decision?.action === 'inquire'
      ? 'The change stayed on hold while the reviewer waited for an answer.'
      : 'The change stayed open at the end of the round.';
  const impact = decision ? change.truth.heldImpact : change.urgency;
  return { state, consequence: [disposition, impact].filter(Boolean).join(' ') };
}
