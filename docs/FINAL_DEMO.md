# Final demonstration and submission

Presentation: Thursday, December 3, 2026, 2–4 PM, TCS Hall Lobby. Final deliverables: Monday, December 7. Repeat the demo approximately 3–4 times, allowing roughly 10 minutes to present and 5–10 minutes for discussion. Record actual feedback; do not prewrite audience findings.

## Ten-minute run of show

“You run a small online shop. An AI coding agent proposes an update and all its tests pass. Would you approve it? A rushed review can put customers’ data or money at risk, and a delayed fix can leave those same customers waiting. In Brunch, a person makes the decision, and a teammate can see what the reviewer relied on.”

| Time | Activity |
| --- | --- |
| 0:00–1:00 | Open with the shop story. Explain that an agent can edit code and run tests, and that a pull request asks the team to accept those edits into shared code. |
| 1:00–2:00 | Name the trade-off. Customers want privacy and working checkout. Reviewers have limited time and are accountable for what they approve. |
| 2:00–3:00 | Explain the November 13 decision. A person authorizes each merge. Brunch directs attention and records the evidence for flagged approvals. Experienced reviewers can choose less guidance. |
| 3:00–8:00 | Let a visitor make the three **Guided demo** decisions. With Priya, try approving before citing evidence. With Marcus, look at what happens to checkout after the decision. With Dana, use **View original evidence**, then **Return to Brunch review** and **View evidence** to compare the same proposed change. Read **What happened** after each review. |
| 8:00–9:00 | Point to the two argument-map conclusions about traceability and optional guidance. If the visitor cited evidence, open a citation from the recap to show what a teammate can inspect. |
| 9:00–10:00 | Say what the simulation demonstrated and invite discussion. Ask what evidence would change the visitor’s decision or when a flag might add unnecessary work. |

Use **Restart demo** between groups to start with a clean session. **Explore Brunch** offers all eight cases and a separate decision log. Both walkthroughs are in the README.

For Dana’s comparison, keep the code and two passing checks in view. Brunch’s version adds a flag tied to a line that the visitor can inspect, plus an approval form that records their evidence and reasoning. The preview illustrates a starting point with the pull request’s own evidence. Both the ordinary workflow and Brunch rely on the reviewer’s judgment. After the decision, point out the label on the scripted result for the check the proposal lacked. The workshop pitch put that check before approval. The final demo saves it for feedback so the visitor can first examine the original evidence. For the deliberate failure replay, approve #105 using the own-order test as the citation and show the harmful consequence alongside the completed record.

## Likely questions

- Why human approval if people can make mistakes? Authority and accountability matter; better evidence helps but cannot guarantee correctness.
- How does this differ from existing code review? Demonstrate actual evidence-linked decision and lightweight/guided experience; acknowledge existing tools already provide diffs/tests/approvals and AI review. Our original contribution is the combined ethical design and interactive illustration, not inventing code review.
- What would it take to use this on a real team? The demo enforces the gate and stores linked records locally. A production version would need to enforce the same rule at the repository’s merge step and tie records to authenticated reviewer identities.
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
| Functionality | A grader can open the bundled HTML offline, complete the README walkthrough, follow a citation, and reset. The source includes the eight fictional cases. |
| Ethical motivation | The shop story shows why customers care about privacy, accurate charges, and timely fixes. The visitor takes responsibility for accepting the change. |
| Connection to strategy | Priya encounters the required evidence and named approval. Marcus can use Compact with the same rules. Every submitted decision uses the same local approval gate. |
| Impact | Dana’s comparison holds the change and tests fixed, exposing the exact contribution of the flag and the evidence requirement. The cases show protection when a visitor catches a problem, harm when they miss it, and the cost of making a fix wait. These are outcomes in the fictional shop. |
| Originality | The team’s three reviewer perspectives, rules, and shop cases make the trade-offs playable. The debrief uses the visitor’s decision and citations to show how the choice mattered. |

Presentation: clarity, societal relevance, thoughtful Q&A, and honest engagement reflection. Capture actual feedback with session/time, question, reasoning, team's response, follow-up and what it changes. Avoid collecting unnecessary personal information.
