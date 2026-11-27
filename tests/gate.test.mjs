import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  actions, changes, decide, decisionLimit, emptyDraft, evidenceFor, flagsFor, outcomeFor, queue,
} from '../src/gate.ts';

const flagMatrix = new Map([
  [104, ['failed-check', 'email-queue']],
  [105, ['permissions', 'order-owner']],
  [106, ['existing-test', 'old-expectation']],
  [107, ['sensitive-setting', 'old-limit']],
]);

const scenario = (id) => changes.find((change) => change.id === id);

function approvalFor(change) {
  return flagsFor(change).length
    ? { ...emptyDraft, action: 'approve', evidence: [evidenceFor(change)[0].id], note: 'I checked the cited excerpt.', uncertainty: 'None' }
    : { ...emptyDraft, action: 'approve' };
}

test('the eight fixtures have concrete flag targets and a recommended decision for the debrief', () => {
  assert.equal(changes.length, 8);
  assert.deepEqual(queue.map(({ id }) => id), [105, 106, 107, 104, 103, 101, 102, 108]);
  assert.deepEqual(changes.filter(({ truth }) => truth.problem).map(({ id }) => id), [105, 106, 108]);
  assert.deepEqual(changes.filter(({ urgency }) => urgency).map(({ id }) => id), [103]);
  assert.deepEqual(changes.map(({ truth }) => truth.recommendedAction), [
    'approve', 'approve', 'approve', 'inquire', 'revise', 'revise', 'approve', 'revise',
  ]);

  for (const change of changes) {
    const evidence = evidenceFor(change);
    assert.equal(new Set(evidence.map(({ id }) => id)).size, evidence.length);
    assert.ok(change.claims.length > 0);
    const flags = flagsFor(change);
    const expected = flagMatrix.get(change.id);
    assert.deepEqual(flags.map(({ rule, target }) => [rule, target]), expected ? [expected] : []);
    for (const flag of flags) assert.ok(evidence.some(({ id }) => id === flag.target));
    assert.equal(outcomeFor(change).label, 'Still awaiting review');
  }

  assert.ok(scenario(105).checks.every(({ status }) => status === 'pass'));
  assert.ok(scenario(108).checks.every(({ status }) => status === 'pass'));
});

test('flagged approvals require actual citations for that PR, an explanation, and uncertainty in both views', () => {
  for (const view of ['guided', 'compact']) {
    for (const [id, [, target]] of flagMatrix) {
      const submit = (draft) => decide([], id, ' Dana ', view, draft);
      const approve = { ...emptyDraft, action: 'approve' };
      assert.match(submit(approve).error, /Select a code line or test result/);
      assert.match(submit({ ...approve, evidence: ['forged', 'checkout-loading'] }).error, /Select a code line or test result/);
      assert.match(submit({ ...approve, evidence: [target], note: '   ' }).error, /Explain what you checked/);
      assert.match(submit({ ...approve, evidence: [target], note: 'Review note', uncertainty: '   ' }).error, /remaining uncertainty/);

      const result = submit({ ...approve, evidence: [target, target], note: ' Review note ', uncertainty: ' Follow up on coverage ' });
      assert.deepEqual(result.record.actor, { kind: 'human', name: 'Dana' });
      assert.equal(result.record.note, 'Review note');
      assert.equal(result.record.uncertainty, 'Follow up on coverage');
      assert.equal(result.record.view, view);
      assert.deepEqual(result.record.evidence.map(({ id }) => id), [target]);
      assert.deepEqual(result.record.checks, scenario(id).checks);
    }
  }
});

test('no automatic approval, duplicate decision, blank reviewer, or fourth decision', () => {
  assert.match(decide([], 103, 'Dana', 'guided', emptyDraft).error, /Choose a decision/);
  assert.match(decide([], 103, '   ', 'guided', approvalFor(scenario(103))).error, /reviewer name/);
  assert.match(decide([], 999, 'Dana', 'guided', emptyDraft).error, /Choose a change/);
  const approved = decide([], 103, 'Dana', 'guided', approvalFor(scenario(103))).record;
  assert.match(decide([approved], 103, 'Dana', 'compact', emptyDraft).error, /already recorded/);
  const records = [
    approved,
    decide([approved], 101, 'Dana', 'guided', approvalFor(scenario(101))).record,
    decide([approved], 102, 'Dana', 'guided', approvalFor(scenario(102))).record,
  ];
  assert.match(decide(records, 108, 'Dana', 'guided', approvalFor(scenario(108))).error, /round is complete/);
});

test('all 9,072 full paths preserve named human decisions and show scripted trade-offs', () => {
  let paths = 0;
  const observed = new Set();

  function visit(records) {
    if (records.length === decisionLimit) {
      paths++;
      const merged = records.filter(({ action }) => action === 'approve').length;
      const outcomes = changes.map((change) => {
        const record = records.find(({ caseId }) => caseId === change.id);
        assert.ok(!record || record.actor.kind === 'human' && record.actor.name === 'Dana');
        const outcome = outcomeFor(change, record);
        if (record?.action === 'approve') {
          assert.equal(outcome.label, change.truth.problem ? 'Problem merged' : 'Merged');
        } else if (record?.action === 'revise') {
          assert.equal(outcome.label, change.truth.problem ? 'Problem sent back' : 'Harmless change sent back');
        } else if (record?.action === 'inquire') {
          assert.equal(outcome.label, 'Awaiting information');
        } else {
          assert.equal(outcome.label, 'Still awaiting review');
        }
        if (change.urgency && record?.action !== 'approve') assert.match(outcome.consequence, /still blocked at checkout/);
        observed.add(`${change.id} ${outcome.label}`);
        return outcome;
      });
      assert.equal(outcomes.filter(({ label }) => label === 'Still awaiting review').length, 5);
      assert.equal(outcomes.filter(({ label }) => label === 'Merged' || label === 'Problem merged').length, merged);
      return;
    }

    for (const change of changes) {
      if (records.some(({ caseId }) => caseId === change.id)) continue;
      for (const action of Object.keys(actions)) {
        const draft = action === 'approve' ? approvalFor(change) : { ...emptyDraft, action };
        const view = records.length % 2 === 0 ? 'guided' : 'compact';
        const { record } = decide(records, change.id, 'Dana', view, draft);
        assert.ok(record);
        visit([...records, record]);
      }
    }
  }

  visit([]);
  assert.equal(paths, 9072);
  for (const example of ['105 Problem merged', '105 Problem sent back', '107 Harmless change sent back', '108 Problem merged', '103 Merged', '103 Still awaiting review']) {
    assert.ok(observed.has(example), example);
  }
});
