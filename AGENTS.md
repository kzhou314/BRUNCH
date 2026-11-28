# Instructions for coding agents working on Brunch

Read this file first. The submitted CT3 alignment note is the current normative specification; the earlier PA2 automatic-merge comparison is superseded. See docs/ALIGNMENT.md, docs/SPEC.md and docs/FINAL_DEMO.md. The uploaded snapshot has been inspected; see docs/IMPLEMENTATION_AUDIT.md. Verify the current checkout before claiming any implementation status. Use Node >=22.18 and npm; the project is React/TypeScript with esbuild and a standalone Brunch.html.

## Invariants

- Human approval is mandatory for every simulated merge. No AI, passing test, rule, urgency, timeout or replay may authorize a merge. Preserve human teammate review for actual repository PRs as well; never merge your own PR or enable auto-merge.
- Risk cues advise and prioritize, never certify safety. Preserve original diff/test evidence and make warning causes visible.
- Flagged approval needs a valid evidence reference, reviewer-written explanation and explicit uncertainty. Logs establish traceability, not proof of judgment.
- Compact/guided modes share authorization and evidence requirements. No mandatory tutorials for experts.
- Feedback describes outcomes; no points, leaderboard, speed incentive, or hidden-truth leakage before decision. Synthetic results do not demonstrate real-world efficacy.

## Working method

1. Inspect git status, current branch, README, package manifests/lockfiles, source, fixtures, existing tests, and open work. Do not overwrite teammate changes. Use npm and the package.json scripts: npm ci, npm run build, npm test, npm run test:browser. Gate logic is in src/gate.ts; state/navigation in src/main.tsx; fixtures in src/cases.json; views in src/PullRequests.tsx; feedback in src/Debrief.tsx. If there are conflicting requirements or a dirty worktree, preserve existing work and surface the conflict.
2. Read the relevant repository-local skills in .skills/ (these are ordinary Markdown instructions, not guaranteed auto-discovered by every agent). Start with .agent/PLAN.md.
3. Run baseline checks; record exact results and blockers. Build a gap matrix against SPEC.md. Prefer small changes within current architecture; centralize decision invariants before UI polish.
4. Test negative paths and mode parity; verify UI in a browser if available. No new services, model API, dependencies or real repo integration unless explicitly approved.
5. Update README with actual commands and verified demo steps; distinguish existing behavior, changes, proposed work and tests not run. Keep ethical claims tied to evidence. Rebuild Brunch.html from source after code changes; do not hand-edit the bundle. Provide a reviewable diff/PR with test evidence, limitations, and any remaining gaps. A human teammate must approve.

## Writing and scope

Use plain terms, explain PR once, distinguish merge from deployment, avoid generic marketing and exaggerated guarantees. Keep the demo usable by nontechnical visitors. Use existing synthetic scenarios and team materials. Do not invent research findings, workshop feedback, actual contribution history, or user testing results. Do not add files containing personal credentials or private source-document content beyond the authorized project summary. Avoid unrelated redesigns during the final freeze.
