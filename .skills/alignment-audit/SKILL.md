---
name: alignment-audit
description: Inspect and improve Brunch's state transitions, evidence-linked approval history, and ethical traceability after CT3.
---

# Alignment audit

Read AGENTS.md, docs/IMPLEMENTATION_AUDIT.md, docs/ALIGNMENT.md, docs/SPEC.md. Locate state reducers/handlers and fixture definitions from the actual repo. Trace every path capable of transitioning a PR to merged, including initialization, policy switches, simulated checks, replay/reset and keyboard actions. Assert that every path requires a human approval event and valid flagged evidence where applicable. Check that UI restrictions are enforced in the state layer. Audit existing logs: actor, action, PR ID, evidence reference, explanation, uncertainty, and accurate outcome; distinguish reviewer's assertion from proof of reading. Ensure no truth label or result is exposed before a decision. Use negative-path tests H1–H10 and document actual commands/results. Reuse existing code and test framework. Do not create live integrations or make real safety claims. Return a concise gap matrix and targeted diff for human review.

Start from the existing implementation and `.agent/PLAN.md`. Inspect actual code and regression tests before changing behavior.
