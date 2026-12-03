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

## Final-week update — November 27, 2026

Branch `final-demo-polish`, based on `c258f39`. Runtime: Node 24.21.0, npm 12.0.2 (satisfies `>=22.18`), macOS, installed Chrome.

### Status of the gaps above

| Gap | Resolution |
| --- | --- |
| 1. Privacy-check wording | Kept #105's two passing original checks before the decision. Added debrief-only `truth.missingCheck` to #105 and #108, labeled “Scripted result for this scenario. Brunch didn’t write or run it.” It is not a flag, check or citable evidence. Narration is in FINAL_DEMO.md. |
| 2. Limits where decisions happen | Both views now say “A flag marks where to look. It isn’t a verdict,” or, for unflagged PRs, “no flag doesn’t mean safe,” plus “Passing checks only cover the situations they test.” The log intro now says that a record makes a decision traceable but can’t prove the review was careful. |
| 3. Compact evidence parity | Check details (what each check tested) show in both views; compact omits only the plain-language diff summary. |
| 4. Evidence semantics | Kept normalization: mixed valid/invalid IDs keep only the valid ones; invalid-only IDs are blocked. A regression test covers this. Unchanged context lines remain citable because citing what was *not* changed can be meaningful. |
| 5. Round limit | Unchanged; still three decisions. |
| 6. Reproducibility / visitors | Clean install, build, unit and browser suites run below. No visitor rehearsals were run in this pass. |

### Other changes from an independent walkthrough

- A first-time visitor saw eight PRs with no explanation of agents, PRs or why passing checks fall short unless they opened **How it works**. The queue now shows a four-point **Before you start** panel before the first decision. **Hide** dismisses it; it is not a gate and reappears on **Play again** for the next visitor.
- The CT3 map 1 lesson (a complete record ≠ an adequate review) was only in the README. The debrief now states it when a flagged harmful change is approved with all required fields, and states “no flag … didn’t mean safe” when an unflagged harmful change is approved (`lessonFor` in `gate.ts`).
- The debrief ends with **What Brunch did and didn’t do**: human authority, flags as cues, traceability not correctness, and synthetic scope.

### Guided demo mode

The landing page offers **Guided demo** and **Explore Brunch**. `src/GuidedDemo.tsx` is a five-step controller (problem, Priya #106, Marcus #103, Dana #105, takeaways) that reuses `decide`, `Review`, `ResultRow`, `outcomeFor`/`lessonFor` and `Limits`; it adds no decision logic. Persona-to-fixture mapping is our choice based on the workshop personas in SPEC.md: Priya on a green test that accepts a wrong price, Marcus on an urgent harmless fix, and Dana on the passing-test privacy leak. Restart remounts the component, so each audience group starts clean.

### Executed verification

| Command / exercise | Result |
| --- | --- |
| `npm ci` | PASS |
| `npm run build` on the unmodified base commit | PASS; the rebuilt `Brunch.html` was byte-identical to the checked-in file |
| `npm run build` after changes | PASS (type-check and bundle) |
| `npm test` | PASS — 8/8, including 9,072 ordered paths, mixed-citation normalization, debrief lessons, and missing checks kept out of reviewer evidence |
| `npm run test:browser` | PASS — guided demo (blocked flagged approval, restart clears a draft, compliant harmful approval lesson, Marcus opens in Compact, Dana evidence jump, missing check only after decision, takeaways, exit to a fresh Explore round), then two offline Explore rounds loaded from `file://` with zero page errors and zero HTTP(S) requests, including primer, compact check details, harmful compliant approval lesson, labeled missing check, limits panel, replay, and 390 px layout |
| Visitor rehearsals (H12) | Not run. Record actual observations from team rehearsals. |

## December 2 final-demo alignment check

Based on merged `main` at `a53522a`, the November 13 CT3 alignment decision, and the November 24 presentation guidance. The assignment asks visitors to experience the mechanism and compare its impact with ordinary review. The original demo showed the decisions and consequences. Dana now has an optional preview of the original code and checks, followed by the same evidence in Brunch with the flag, source link, and approval form. The preview gives visitors a concrete comparison while keeping the change, checks, and draft fixed.

| Commitment | Evidence in the demo |
| --- | --- |
| A named person authorizes each merge | The shared decision engine keeps every case open until an explicit approval. Rejections, information requests, and skipped cases stay open. |
| Evidence makes flagged approvals traceable | Approve Priya after citing the passing check. The debrief shows the citation and reason alongside the existing pricing bug that the test now masks. |
| Experienced reviewers can choose less guidance | Marcus starts in Compact. Both views show evidence and use the same approval rule. Sending an urgent fix back leaves checkout blocked. |
| Feedback describes consequences after a decision | Dana sees two passing original checks in both views. The labeled result for the missing check appears after submission. Unreviewed cases withhold the planted findings. |

### Verification

| Exercise | Result |
| --- | --- |
| H1–H6 and H9–H10 | All eight unit tests passed, including 9,072 ordered paths. The browser suite completed the three guided cases and two Explore rounds, including linked citations and reset. |
| H7–H8 | Offline Chrome verified both review views, identical original code and checks in Dana’s comparison, and draft preservation when returning. The preview has no submission controls and withholds the scripted result. |
| H11 | Clean `npm ci --offline --no-audit --no-fund` with cached packages, Node 25.2.1, and npm 11.6.2. `npm run build` reproduced the bundled HTML byte for byte. `npm run test:browser` opened it directly in offline Chrome. The comparison was also checked by keyboard at 1440 px and 390 px. |
| H12 | Three visitor rehearsals still need observed participants, including a novice. The automated walkthrough verifies behavior. |

The comparison demonstrates how the interface changes what a reviewer sees and must record. The consequences are scripted. The team’s [run of show](FINAL_DEMO.md) includes questions for observing reviewer judgment and discussing what real deployment would require.
