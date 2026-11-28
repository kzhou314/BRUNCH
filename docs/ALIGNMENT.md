# Alignment rationale

## Scope and ethical position

Brunch focuses on terminal-native coding agents that inspect repositories, edit files, execute development tools and iterate based on results. Ordinary autocomplete and chat-only code generation are outside this scope. Our intervention begins at the decision to accept an agent-generated PR into a shared repository. It does not redesign the underlying model or agent harness.

Our position is that the authority to authorize a merge remains with a person. That person can make a poor decision; approval is not a guarantee of safety. Automated checks and risk cues should help allocate limited reviewer attention, surface evidence, and make decisions easier to scrutinize afterward. Customers whose information or services depend on the code, maintainers, junior reviewers, experienced engineers and teams waiting for fixes have different interests. Accountability to these groups and the costs of delay both matter.

## How the project changed

The October Tech Review's third contention asked whether all AI-written changes require human review before merge. The duty-based case emphasized responsibility to maintainers and users, while the consequentialist case emphasized using scarce review time where it is most useful. The October PA2 and November 6 presentation compared universal review with criteria-based automatic merging. They are useful historical artifacts, not the final implementation contract.

The submitted November 13 CT3 alignment note explicitly removes the automatic-merge path. A human must approve every merge. Risk rules can determine queue order and evidence presentation. The note also addresses the two simplified maps and the workshop concern about gaming feedback.

### CT3 map 1 — What did the reviewer check?

**Contention:** Brunch should require reviewers to identify what they checked before approving an AI-flagged pull request.

Our claims: a specific record provides a decision to follow up on; a teammate may spot a risk omitted from the review. Cross-examiners: someone can copy the system's warning into the record without inspecting the code. We accept this objection to a generic text field. Preserve the narrower benefit of traceability by linking a flagged decision to an actual changed line or test result, a short explanation and remaining uncertainty. No completed field proves care or honesty; a copied warning can still be misleading. Do not market the record as proof of due diligence or legal liability.

### CT3 map 2 — Must experienced reviewers use Brunch?

**Contention:** Experienced developers should be required to use Brunch's review process.

Our claims: experienced reviewers may miss risks automated tests overlook; traceable decisions help regardless of experience. Cross-examiners: extra guidance duplicates work and may delay fixes. METR supports reviewing beyond benchmark pass/fail but does not show that Brunch improves expert review. Google documents the cost of slow review, not the measured cost of Brunch. We accept the objection to compulsory full guidance. Both compact and guided views keep identical approval rules, flags, evidence requirements and decision history. Skilled reviewers can skip explanations and tutorials, not human authorization.

### Additional workshop concern — Gaming and overreliance

The workshop notes raise reward hacking, including incentives to optimize what the interface counts. Do not reward approvals, review speed, warning acknowledgments or a single reviewer score. Give case-specific feedback after a decision. A risk label is an indication to investigate, and no label means no rule fired, not proof of safety. Support looking beyond the flagged location.

## Research-to-build traceability

| Evidence / contention | Implication for design | Limit |
| --- | --- | --- |
| F1a: METR, maintainer acceptance vs benchmark tests | Show passing original tests and the relevant diff; include a passing-test defect | Four maintainers across three repositories, older agent runs without iterative feedback; not a comparison of merge policies |
| F1b/F2a: Google review guidance | Show design/context/diff and who accepts the change | Professional practice, not proof of causal improvements from Brunch |
| A1a: Anthropic on review bottlenecks | Reduce repeated explanation; route attention | Provider-reported experience; its review product retains human approval |
| A1b: Google on review speed | Compact view and visible urgent backlog | Not AI-specific or a measured benefit from Brunch |
| A2a/A2b: Morris and Spotify | Use deterministic checks and transparent delegation | Workflow governance and pre-PR verification do not establish safe unreviewed merges |
| CT3 map 1 | Evidence-linked decision records | Cannot prove that a person actually read or understood evidence |
| CT3 map 2 | Same approval gate in two review views | Not evidence of improved expert performance |
| CT3 workshop gaming concern | No scores or speed incentives; explain evidence | Practice feedback is illustrative, not validated training efficacy |

## What the demo can and cannot establish

The eight online-shop cases and their outcomes are stipulated examples. They can demonstrate workflow behavior and how a decision leads to a synthetic consequence. They do not estimate defect incidence, prevented dollar losses, organizational productivity or real-world safety benefits. The order-access fixture displays two passing original checks before the decision. The November 6 slides described a targeted cross-customer check that fails. The final build reconciles this by showing that check only in the debrief, as “a check this PR didn’t include,” with a scripted result labeled “Brunch didn’t write or run it.” Showing it before the decision would turn the case into a failed-check exercise and imply that Brunch generates security tests, which the CT3 scope excludes. A prewritten result is not an AI-generated security test. A reviewer can miss an unflagged pricing defect, ignore a warning, or reject a harmless change. A clean debrief is not proof the tool would prevent production incidents. A minimal comparison with ordinary diff/test review may illustrate the additional evidence and friction; don't fabricate a counterfactual human decision or claim an untested treatment effect.

## Sources for the final alignment report

Use the actual course materials as internal project provenance (Technology Review, Enhanced Argument Map, PA2 Scope and Charter, ASSESS slides, both CT3 maps and the November 13 Alignment Note). The public sources below supply external context; cite only claims they support. They are the project's existing bibliography and CT3 sources, not a new systematic literature review.

1. Whitfill, P., Wu, C., Becker, J., & Rush, N. (2026). [Many SWE-bench-Passing PRs Would Not Be Merged into Main](https://metr.org/notes/2026-03-10-many-swe-bench-passing-prs-would-not-be-merged-into-main/). METR.
2. Google. [What to Look for in a Code Review](https://google.github.io/eng-practices/review/reviewer/looking-for.html).
3. Google. [The Standard of Code Review](https://google.github.io/eng-practices/review/reviewer/standard.html).
4. Google. [Speed of Code Reviews](https://google.github.io/eng-practices/review/reviewer/speed.html).
5. Anthropic (2026). [Bringing Code Review to Claude Code](https://claude.com/resources/articles/code-review).
6. Morris, K. (2026). [Humans and Agents in Software Engineering Loops](https://martinfowler.com/articles/exploring-gen-ai/humans-and-agents.html).
7. Charas, M., & Bruggmann, M. (2025). [Background Coding Agents: Predictable Results Through Strong Feedback Loops](https://engineering.atspotify.com/2025/12/feedback-loops-background-coding-agents-part-3). Spotify Engineering.
8. Indriasari, T. D., Luxton-Reilly, A., & Denny, P. (2021). [Investigating Accuracy and Perceived Value of Feedback in Peer Code Review Using Gamification](https://doi.org/10.1145/3430665.3456338). ITiCSE. Student study found no statistically significant difference in quantitative review-quality ratings; does not establish all gamification is harmful.
9. Tufano, R., et al. (2024). [Deep Learning-based Code Reviews: A Paradigm Shift or a Double-Edged Sword?](https://arxiv.org/html/2411.11401v2). In a controlled study with 29 professionals, automated review drew attention to highlighted locations but did not improve high-severity issue detection or save review time in that setting.
10. OpenAI (2026). [Unrolling the Codex Agent Loop](https://openai.com/index/unrolling-the-codex-agent-loop/).
11. Anthropic. [How Claude Code Works](https://code.claude.com/docs/en/how-claude-code-works).

The 3–8-page final report should explain the actual verified implementation, technology scope, ethical stakes, design evolution, scenario-by-scenario impact relative to the baseline, limits, and at least five citations. Use the [implementation audit](IMPLEMENTATION_AUDIT.md) and reverify claims against the frozen build.
