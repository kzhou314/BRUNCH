# Product specification and acceptance checks

The November 13 submitted CT3 note supersedes the earlier two-policy comparison. This document describes the intended final behavior and the supplied implementation snapshot. See [audit](IMPLEMENTATION_AUDIT.md) for verified results and unresolved gaps. The project is a local React/TypeScript simulation, not a production approval service.

## Required behavior

1. Every synthetic PR starts open. An explicit approval submitted by a named simulated human is the only supported action that merges a change. Risk, urgency, test results, time, view switches, and reset cannot authorize a merge. `Request changes` and `Ask for information` leave it open.
2. Four deterministic rules flag changed permission logic, edits to existing tests, sensitive settings, and failed checks. Show actual rule reasons and allow inspection of source evidence. Unflagged status does not certify safety. The checkout fix is urgent regardless of flag status.
3. Flagged approval requires at least one valid PR-specific evidence ID, a nonblank reviewer explanation, and explicit uncertainty (including “None”). Record the actor, PR, action, view, flags, checks, citations, note and uncertainty. A citation can be inadequate; never infer care or honesty from it. Nonapproval decisions can also include notes or citations.
4. Guided and compact modes share draft state, evidence IDs, flags, approval validation and decision history. Guided adds plain-language diff annotations; compact omits them. Evidence is identical in both: every check shows what it tested, and both state the limits of flags and passing checks.
5. Three submitted decisions complete a short practice round; other PRs remain open. The debrief shows reviewed cases' scripted outcomes and suggested reviews. Do not expose hidden truth or suggested decisions on the predecision screen, or award speed, points or rank. Counts are descriptive. Replay resets the session. The round cap is an exercise parameter, not a merge policy; a longer round is optional future work, not a CT3 requirement.
6. Keep the original eight synthetic cases and local fixtures. No real GitHub integration, model API, vulnerability classifier, automated test generation, or new backend. #105 and #108 carry a debrief-only `truth.missingCheck`: the check the PR did not include, with a scripted result. It is shown only after the case is reviewed, labeled “Scripted result for this scenario. Brunch didn’t write or run it.” It never appears among the PR’s checks, flags or citable evidence.

7. The landing page offers **Guided demo** and **Explore Brunch**. The guided demo seats the visitor in each workshop persona’s place on an existing fixture (Priya #106, Marcus #103 in Compact view, Dana #105). It uses the same `decide`, `Review` component, `outcomeFor`/`lessonFor` and debrief rows, with its own session state. It shows no truth before a decision, does not preselect actions, and ends with both CT3 map conclusions and the limits panel. It has a progress indicator, restart and exit to Explore.

8. Dana’s guided case offers a read-only preview of the original code and checks. Returning to Brunch shows the same evidence with the permissions flag, its source link, and the shared review form. The preview leaves the draft and pull request state intact. It illustrates the additional information and requirements Brunch provides on the same change.

## Fixture traceability (developer/debrief only)

Claim IDs are transcribed from `src/cases.json` and the original repository README. They refer to the Tech Review enhanced argument map. Do not use the truth column in the review queue.

| ID / change | Stipulated truth | Cue | Claim IDs / lesson |
| --- | --- | --- | --- |
| #101 Return instructions | Harmless typo | None | A1b, A1c, F2b — time and a named decision |
| #102 Catalog formatting | Harmless | None | A1c, A2c — routine review competes for attention |
| #103 Checkout crash | Harmless urgent fix | Urgent, no flag | A1b, A1c, F1b — delay affects customers |
| #104 Receipt details | Harmless fix, intermittent failed delivery check | Failed check | F1b, A1b, A2c — ask for baseline rerun |
| #105 Order access | Privacy leak despite two passing tests | Permissions changed | F1a, F1b, F2b, F2c — incomplete checks and traceability |
| #106 Discount test | Test accepts incorrect charge | Existing test edited | F1a, F1b, F2a — tests themselves can be wrong |
| #107 Request limit | Harmless setting change in fixture | Sensitive setting | F1b, A1c, A2c — flag is not a verdict |
| #108 Price calculation | Rounding regression despite passing test | None | F1a, F1b, A2c — no flag is not safe |

The workshop personas contextualize these fixtures. Priya rubber-stamps changes; Marcus rejects too much; Dana encounters the passing-test privacy leak. The experienced-reviewer case motivates compact mode. Do not add persona-specific permissions or weaken the human approval rule.

## Acceptance checks

| ID | Exercise | Expected result |
| --- | --- | --- |
| H1 | Load/reset queue | All eight open; no automatic merges |
| H2 | Approve routine change | One human-attributed merge |
| H3 | Request changes / ask for information | Distinct review actions, PR still open |
| H4 | Flagged approval missing evidence, note or uncertainty | Validation blocks submission with useful error |
| H5 | Only nonexistent or foreign PR citation supplied | Blocked at decision layer; a valid/invalid mixture keeps only the valid IDs (decided and tested; the UI cannot produce invalid IDs) |
| H6 | Flagged approval with valid citation but poor reasoning | Log faithfully records it; harmful fixture can still merge and reveal harm; debrief states the record met every requirement but could not show the review was enough |
| H7 | Switch modes during review | Same approval rules, citations and drafts survive; evidence remains accessible |
| H8 | Inspect #105 and #108 before deciding | Existing checks and flags visible; no predecision truth, no guarantee of safety; no claimed executed auxiliary test |
| H9 | Approve harmful case; reject harmless case; leave urgent case waiting | Actual simulated harm, rework and delay described; no guessed counterfactual human outcome |
| H10 | Complete three decisions and replay | Unreviewed PRs stay open without revealed answers; descriptive feedback, zero scores, fresh session |
| H11 | Install/build on supported Node; open HTML offline; full browser tests | Grader can reproduce without a model account or network at runtime |
| H12 | Three visitor rehearsals including a coding-agent novice | Observe evidence discovery, interpretation of flags, mode navigation and friction; record actual findings |

Existing test groups in `tests/gate.test.mjs` cover H1–H6 and H9–H10 at the decision layer (including 9,072 ordered paths); `tests/browser.mjs` covers a broad UI walkthrough. A separate smoke test exercised the shipped HTML; do not conflate that with passing the full browser suite. The audit distinguishes executed checks from outstanding ones.
