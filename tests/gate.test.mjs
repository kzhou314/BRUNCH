import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  actions, changes, decide, decisionLimit, emptyDraft, evidenceFor, flagsFor, lessonFor, outcomeFor, queue,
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
    assert.equal(outcomeFor(change).state, 'Open');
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

  function visit(records) {
    if (records.length === decisionLimit) {
      paths++;
      const merged = records.filter(({ action }) => action === 'approve').length;
      const outcomes = changes.map((change) => {
        const record = records.find(({ caseId }) => caseId === change.id);
        assert.ok(!record || record.actor.kind === 'human' && record.actor.name === 'Dana');
        const outcome = outcomeFor(change, record);
        const approved = record?.action === 'approve';
        assert.equal(outcome.state, approved ? 'Merged' : 'Open');
        if (approved && change.truth.problem) {
          assert.equal(outcome.concern, change.id === 106 ? 'Discount bug masked' : 'Problem went live');
        } else if (approved && change.checks.some(({ status }) => status === 'fail')) {
          assert.equal(outcome.concern, 'Merged with a failed check');
        } else {
          assert.equal(outcome.concern, undefined);
        }
        if (change.urgency && !approved) {
          assert.match(outcome.consequence, /blocked (?:at checkout|from completing checkout)/);
        }
        return outcome;
      });
      assert.equal(outcomes.filter(({ state }) => state === 'Merged').length, merged);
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
});

test('the debrief describes the shop impact of holding or merging each consequential change', () => {
  function result(id, action) {
    const change = scenario(id);
    const draft = action === 'approve' ? approvalFor(change) : { ...emptyDraft, action };
    return outcomeFor(change, decide([], id, 'Dana', 'guided', draft).record);
  }

  assert.match(result(103, 'revise').consequence, /working change.*still blocked at checkout/);
  assert.match(result(103, 'approve').consequence, /Customers can finish checkout/);
  assert.match(result(104, 'approve').consequence, /delivery test was still failing/);
  assert.match(result(105, 'revise').consequence, /ownership check stayed in place/);
  assert.match(result(105, 'approve').consequence, /customers can now see order details/);
  assert.match(result(106, 'revise').consequence, /original test can still catch.*bug still needs a fix/);
  assert.match(result(106, 'approve').consequence, /test now accepts.*still ignores the discount/);
  assert.match(result(108, 'approve').consequence, /now produce a different total/);
  for (const id of [105, 106]) {
    assert.equal(outcomeFor(scenario(id)).consequence, 'The change stayed open at the end of the round.');
  }
  assert.match(outcomeFor(scenario(103)).consequence, /blocked from completing checkout/);
});

test('mixed valid and invented citations keep only real evidence from that PR', () => {
  const draft = { ...emptyDraft, action: 'approve', evidence: ['forged', 'order-owner', 'checkout-loading'], note: 'n', uncertainty: 'None' };
  const { record } = decide([], 105, 'Dana', 'compact', draft);
  assert.deepEqual(record.evidence.map(({ id }) => id), ['order-owner']);
});

test('debrief lessons describe what a complete record or a missing flag does not establish', () => {
  const record = (id, action, evidence) => decide([], id, 'Dana', 'guided', action === 'approve'
    ? { ...approvalFor(scenario(id)), ...(evidence ? { evidence } : {}) }
    : { ...emptyDraft, action }).record;

  // A fully compliant approval that cites only the passing own-order test still lets the leak go live.
  const weak = record(105, 'approve', ['owner-order']);
  assert.equal(outcomeFor(scenario(105), weak).concern, 'Problem went live');
  assert.match(lessonFor(scenario(105), weak), /met every requirement.*can’t show that the review was enough/);
  assert.match(lessonFor(scenario(108), record(108, 'approve')), /No rule flagged this change.*Neither meant it was safe/);
  for (const id of [101, 103, 107]) assert.equal(lessonFor(scenario(id), record(id, 'approve')), undefined);
  for (const id of [105, 106, 108]) assert.equal(lessonFor(scenario(id), record(id, 'revise')), undefined);
  assert.equal(lessonFor(scenario(105)), undefined);
});

test('scripted missing checks stay out of the reviewer-facing evidence and checks', () => {
  assert.deepEqual(changes.filter(({ truth }) => truth.missingCheck).map(({ id }) => id), [105, 108]);
  for (const change of changes) {
    const missing = change.truth.missingCheck;
    if (!missing) continue;
    assert.ok(change.checks.every(({ title }) => title !== missing.title));
    assert.ok(evidenceFor(change).every(({ label }) => !label.startsWith(missing.title)));
  }
});
