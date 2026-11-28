# Implementation audit — November 27, 2026

Snapshot: uploaded `BRUNCH-main.zip`, archive revision `5c4c51e3ce0bc57c78d3dc345ce8a018f40a85b3`. This is an inspection of the supplied snapshot, not a live GitHub branch or a production security assessment. Documentation changes in this handoff leave the existing source, fixtures, tests, and bundled HTML unchanged.

## Assessment against CT3

The prototype already implements the core revised alignment strategy. Do not rebuild it from scratch or reintroduce the October automatic-merge comparison.

| Commitment | Evidence in the snapshot | Status |
| --- | --- | --- |
| Human authorizes all merges | `gate.ts`: `decide`, `pullRequestState`, `outcomeFor`; `main.tsx`: `saveDecision` appends a validated decision | Verified in source and tests; initial/reset queue open |
| Risk supports attention | `flagsFor`, `queue`, `PullRequests.tsx` | Four deterministic flag reasons, urgent label; no automated approval |
| CT3 Map 1: evidence-linked records | `decide`, `evidenceFor`, `DecisionLog` | Valid citation, nonblank note and explicit uncertainty required for flagged approvals; links and actor retained |
| CT3 Map 2: experienced reviewers | `ViewControl`, shared `draft` and `saveDecision` | Same validation in both views; compact hides guidance; switching preserves citations |
| Gaming / practice | `Debrief.tsx`, `cases.json` | Counts and qualitative case feedback, no speed score or leaderboard; unreviewed cases withhold planted findings |
| Workload and consequences | `decisionLimit = 3`, eight fixtures, `outcomeFor` | Reviewed/held states and urgent delay shown; cap is a bounded practice round, not permission to merge |
| Offline demo | `scripts/build.mjs`, checked-in `Brunch.html`, bundled fonts | Self-contained HTML inspected and independently smoke-tested offline as described below |

## Important remaining gaps and recommended work

1. **Privacy-check wording.** #105 has two passing original checks. The workshop pitch described a separate cross-customer test that fails; the current fixture instead suggests that test in the debrief. Present what exists, or add a clearly labeled prewritten auxiliary check as an optional small enhancement. Never claim the app executes security tests or generated a real test. If adding it, keep the original two checks distinct and preserve the possibility of a harmful human approval. Update fixtures, flag expectations, tests and walkthrough together.
2. **Make the limits visible where decisions happen.** `Help` explains that passing tests are limited, but `PullRequests.tsx` shows the check footnote only in guided mode. Add a concise persistent line near checks/flags in both modes: “Flags point to evidence; no flag is not proof of safety.” Consider explicitly labeling the log as reviewer-reported evidence, not proof of a careful review. These are recommendations, not features implemented in this handoff.
3. **Compact evidence parity.** Passing-check detail is hidden in compact mode; users can switch back to guided. Consider a small on-demand disclosure for all check details without requiring a mode change, preserving the lighter layout and identical validation. Do not require users to read a tutorial.
4. **Evidence semantics.** `decide` filters selections to valid fixture IDs; invalid-only citations fail but mixed valid/invalid IDs are silently dropped. `evidenceFor` also includes unchanged context lines. Decide whether to reject mixed invalid IDs or keep normalization; document and test the chosen behavior. The CT3 requirement is traceability, not a guarantee that a cited item is relevant or a note truthful. Do not introduce brittle text-matching or an AI judge of review quality.
5. **Round limit.** The three-decision cap and automatic debrief are explicitly implemented and tested. It illustrates limited attention, but is arbitrary; do not imply actual review capacity is three. Retain for the short final demo unless the team wants an optional longer practice round. No need to remove the cap simply to meet CT3: no remaining item merges automatically. If changing, update the exhaustive-path test, browser suite, copy, and grader walkthrough.
6. **Reproducibility and actual visitor evidence.** A fresh build with the supported Node version, direct offline file-open test, full browser suite, and three visitor rehearsals still need to be completed or recorded by the team. Do not claim that an automated test is a usability study.

## Executed verification

| Command / exercise | Result |
| --- | --- |
| `node -v`, `npm -v` | Sandbox Node 22.16.0 and npm 10.9.2; repository requires Node >=22.18 |
| `npm test` | Blocked by the older runtime's `.ts` import handling (`ERR_UNKNOWN_FILE_EXTENSION`) |
| `node --experimental-strip-types --test tests/gate.test.mjs` | PASS — 5/5 test groups including 9,072 ordered full paths, flagged approval validation, named reviewer, review cap, and outcomes |
| `npm ci --offline --no-audit --no-fund` | Blocked: dependency tarballs not cached; runtime engine warning |
| `npm run build`, `npm run test:browser` | Not run; clean dependency installation unavailable |
| Independent Chromium smoke test using Python Playwright, offline, shipped `Brunch.html` loaded with `page.set_content` | PASS: eight open PRs; missing flagged citation blocked; selected evidence persists in compact; deliberate harmful privacy approval; harmless typo returned for rework; unreviewed urgent checkout impact; three named log records; replay resets; zero page errors and zero HTTP(S) requests |
| Direct `file://` navigation | Sandbox browser policy blocks local file navigation (`ERR_BLOCKED_BY_ADMINISTRATOR`); independent smoke loaded the unchanged HTML content, not the file URL. Verify direct file open on demo laptop |
| Three independent visitors | Not performed in this handoff; collect actual observations |

The smoke test exercises a shipped artifact; it does not establish that a fresh build matches the artifact. Do not edit bundled HTML directly. Rebuild on the supported runtime after changing source. A team member must review all changes before merge.
