# Final demonstration and submission

Presentation: Thursday, December 3, 2026, 2–4 PM, TCS Hall Lobby. Final deliverables: Monday, December 7. Repeat the demo approximately 3–4 times, allowing roughly 10 minutes to present and 5–10 minutes for discussion. Record actual feedback; do not prewrite audience findings.

## Ten-minute run of show

| Time | Activity |
| --- | --- |
| 0:00–1:00 | Explain an AI coding agent and what a pull request is; identify shared-code merge as our boundary. |
| 1:00–2:00 | Motivate with a passing-test privacy leak, review backlog, and the need for a responsible decision-maker. |
| 2:00–3:00 | Explain the original automatic-merge proposal and why CT3 changed it; both maps matter. |
| 3:00–8:00 | Hand the visitor **Guided demo**: Priya (#106, edited test), Marcus (#103, urgent fix in Compact view), Dana (#105, privacy leak with passing checks). Let them decide each one; don’t steer. After each, read **What happened** and **Brunch’s part** together. |
| 8:00–9:00 | On **What it shows**, point to the two argument-map conclusions: records make decisions traceable, not careful; experts can skip guidance, not accountability. |
| 9:00–10:00 | State the benefit and limitations; invite questions. |

Use **Guided demo** for the timed presentation and **Restart demo** between groups; it clears all guided decisions and returns to step 1. Interested visitors can choose **Explore Brunch** for the full eight-PR round, whose debrief opens after the third decision. Both walkthroughs are in the README. **Privacy-check narration.** The workshop slides showed a targeted permission check failing. In the final build, the reviewer sees only the PR’s two passing original checks. After the decision, the debrief shows the cross-customer check the PR didn’t include, labeled as a scripted result that Brunch didn’t write or run. Say this plainly if asked: we moved the check after the decision so that the case tests whether a reviewer notices the gap, and so we don’t imply automated security-test generation. For the deliberate failure replay, approve #105 using only the own-order test as a citation and show the recorded but harmful decision. Do not claim automatic code analysis, test generation, live merge, or empirical impact. For a meaningful baseline, show what an ordinary diff and passing tests tell the reviewer before the extra evidence, but don't claim a person would have made a particular decision under the baseline.

## Likely questions

- Why human approval if people can make mistakes? Authority and accountability matter; better evidence helps but cannot guarantee correctness.
- How does this differ from existing code review? Demonstrate actual evidence-linked decision and lightweight/guided experience; acknowledge existing tools already provide diffs/tests/approvals and AI review. Our original contribution is the combined ethical design and interactive illustration, not inventing code review.
- Could the record be gamed? Yes; a linked artifact helps later scrutiny, not proof of review quality.
- Will it burden skilled reviewers? Compact mode removes unnecessary explanations but retains the approval requirements; delays still exist. We need observed usability evidence.
- What if no flag fires? No assurance of safety; use the pricing regression example.
- Is a targeted check real? No. It is a scripted fixture result shown in the debrief and labeled as such. Brunch runs no tests.

## Freeze and handoff

See the [snapshot audit](IMPLEMENTATION_AUDIT.md) for initial verification and blockers. Before the demo, run the actual install/build/test commands from a clean checkout and record runtime versions, commit, commands, results and known failures. Verify every H1–H12 check in SPEC.md; distinguish executed tests from pending manual checks. Keep a local tested build and a second device or prepared screenshot fallback; a fallback is not a substitute for a functioning submitted demo. Rehearse reset between visitors. Provide a grader walkthrough with exact controls and expected results in the README. Record at least three usability walkthroughs, including a novice, if achievable; report actual counts and limitations.

## Deliverables checklist

- [ ] Shared Google Drive folder accessible to TAs/instructors; verify permissions rather than exposing unrelated private documents.
- [ ] Team contribution cover sheet (actual contributions confirmed by all four members, not PA2 planned ownership).
- [ ] Reproducible source and synthetic data; repository link, setup/run README, assets/dependencies and verified frozen commit.
- [ ] Slides/poster/handout or run-of-show used during the presentation.
- [ ] Alignment report (3–8 pages, at most 1.5 spacing, 12-point font, at least 5 citations). Background/scope, harms, ethical stance, CT3-driven modifications, actual demo, specific scenario outcomes and limitations.
- [ ] Audience engagement note (~2 pages): summarize actual Q&A themes, unexpected objections, responses and takeaways. Complete after the December 3 event.
- [ ] Submit folder link on Gradescope by December 7.

## Rubric crosswalk

| Demo criterion (20 each) | What to make visible |
| --- | --- |
| Functionality | Clean setup, independent walkthrough, working state changes, reproducible fixtures, reset |
| Ethical motivation | Real agentic coding context, privacy, agency and responsibility, review cost |
| Connection to strategy | CT3 map 1 evidence-linked log; map 2 two views; mandatory authorization |
| Impact | Before/after evidence and synthetic consequences; false alarms and unflagged defects; no inflated claims |
| Originality | Team's own scenario design, nuanced human-authority stance, interactive decisions and traceability |

Presentation: clarity, societal relevance, thoughtful Q&A, and honest engagement reflection. Capture actual feedback with session/time, question, reasoning, team's response, follow-up and what it changes. Avoid collecting unnecessary personal information.
