# Final-week agent worklist

Start with `AGENTS.md`, `docs/SPEC.md`, `docs/ALIGNMENT.md` and `docs/IMPLEMENTATION_AUDIT.md`. The supplied snapshot already has most core CT3 behaviors. Work from actual gaps, not a generic redesign. The final demo is December 3; prioritize a small, reliable, reviewable diff.

## P0 — Protect the working implementation

- Check git status and current branch. Inspect any changes since the audited snapshot. Preserve teammate work and use a topic branch; do not auto-merge.
- Install with the locked npm dependencies on Node >=22.18. Run `npm run build`, `npm test` and `npm run test:browser`. Record exact results and blockers. The prior compatibility test passed 5/5 groups; the full clean build and browser suite remain unverified.
- Keep `gate.ts` the decision authority. Do not reimplement approval logic in UI components. Test that the same rules apply in guided and compact views. Never add a path that bypasses human approval.

## P1 — Improve clarity with small targeted changes

- Add a concise safety/uncertainty explanation beside evidence in both views; make clear flags are cues and passing tests only cover tested behavior. Clarify the approval log is reviewer-reported traceability, not proof of review quality.
- Consider exposing compact check details on demand, while retaining the same flags and citation controls. Test keyboard navigation, focus, responsive layout, and draft preservation.
- Resolve the privacy-check mismatch with the team: current #105 contains two passing checks; the slides described an additional failing check. Prefer accurate demo narration, or add explicitly labeled prewritten supplemental evidence if necessary for the final strategy. Do not silently change the current scenario or existing tests just to claim a stronger result. Preserve a path where a person approves harmful code despite evidence.
- Retain the three-decision exercise unless a longer mode is clearly needed. Explain its artificial constraint; avoid changes that jeopardize the tested debrief. If altering fixture shape, validation, or round size, update tests, docs, and HTML.

## P2 — Rehearse and freeze

- Run the two-minute walkthrough in README and the ten-minute plan in `docs/FINAL_DEMO.md`. Verify the built HTML via direct local file open offline; reset between rounds. Test the harmful approval, urgent delay, harmless flagged edit and unflagged regression.
- Record three actual visitor walkthroughs if possible, including a novice. Observe confusion and friction; never invent results or substitute automated tests for participants.
- Update the audit and README with verified status, freeze commit, commands, known limitations, and reproducible setup. Prepare actual team contribution sheet, final alignment report with >=5 citations, presentation materials and audience-note template. Do not fabricate contribution history or audience feedback.
- Open a human-reviewable PR; include what changed, why (CT3 map/rubric), tests, known limitations and screenshots if useful. Do not merge it yourself.
