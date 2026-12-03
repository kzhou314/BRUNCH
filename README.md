# Brunch

**Who should authorize an AI-written change before it joins a shared codebase?** Brunch is an interactive practice workspace built by EPIC Group 4: Keenan Zhou, Vedanth Ramanathan, Unmesh Chakravarty, and Max Peng. You review proposed changes for a fictional online shop, decide what to approve, and see the consequences for the shop and its customers.

Coding agents can inspect files, edit code, and run tests. Passing tests does not establish that a change is appropriate or safe. Reviewers also have limited time. Our final alignment strategy, revised after the November 6 ASSESS workshop, preserves a human's final authority over every merge while helping that person find evidence and explain their decision. Flags prioritize attention; they never authorize a merge. A record makes a decision traceable, not necessarily well-informed.

## Run the demo (no installation required)

1. Download [Brunch.html](./Brunch.html) from GitHub using **Download raw file**, or find it in your extracted checkout.
2. Open the downloaded HTML file in a modern browser. The file contains the application, synthetic cases, styles, and fonts; it does not require an API, account, or network connection.
3. The landing page offers two modes: **Guided demo** and **Explore Brunch**. Click **Brunch** in the header to return to it at any time.
4. To reset, use **Restart demo** in the guided demo, **Play again** after the Explore debrief, or reload the page. Decisions, draft notes, and the simulated reviewer name are session-local. Use a fictional name.

### Guided demo (about 3–5 minutes)

For visitors new to software engineering. A progress bar shows five steps; **Restart demo** and **Explore Brunch** are always available. Each decision is the visitor’s own; nothing is preselected or graded.

1. **The problem.** What a coding agent and a pull request are, and why passing tests aren’t enough. Choose **Start with Priya**.
2. **Priya reviews a discount test update** (#106, Guided view). Priya has a long queue and usually approves quickly when checks pass. Brunch flags the edited test. A flagged approval needs a citation, explanation and uncertainty. **What happened** shows the consequence and **Brunch’s part**. To see CT3 map 1, approve after citing the passing check. The debrief says your record met every requirement and the merged test now accepts the existing wrong price.
3. **Marcus reviews an urgent checkout fix** (#103, opens in Compact view). Marcus usually sends AI-written changes back. Customers are blocked at checkout, and sending back a working fix leaves them blocked. Compact shows the same evidence with fewer explanations and keeps the same approval rules (CT3 map 2).
4. **Dana reviews an order details page update** (#105, Guided view). Choose **View original evidence** to inspect the code and two passing checks on their own. Choose **Return to Brunch review** to see the permissions flag, then **View evidence** to jump to the removed ownership check. Make your decision. The debrief shows the scripted result for the missing cross-customer check.
5. **What it shows.** Your three decisions beside the suggested reviews, the two argument-map conclusions, and Brunch’s limits. Choose **Restart demo** for the next group or **Explore all eight changes**.

Guided demo decisions are separate from Explore; leaving or restarting the demo clears them.

For a grader walkthrough, try approving Priya’s change before citing anything. The form stops the approval and asks for evidence. Cite **Discount total matches expectation**, enter “The check passed” as your reason, and enter “None” for uncertainty. Submit to see what a teammate can trace and how the edited test can still hide an existing bug. Send Marcus’s fix back to see the cost of delay, or approve it to restore checkout. For Dana, compare both views, cite a line or check, and submit your decision in Brunch. Follow your citation in the debrief back to its source.

### Explore Brunch: two-minute independent walkthrough

You have a three-decision practice round across eight pull requests (PRs). A PR is a proposed change to shared code. Every change starts open; the five not reviewed in a round remain open. This time-pressure exercise is a teaching choice, not a real-world review policy.

0. Read the four-point **Before you start** panel above the list, or choose **Hide**. It is never required.
1. In **Pull requests**, open **Simplify order page access** (#105). Both existing checks pass. Follow **View evidence** to the removed ownership check. Inspect the diff and **Checks**; the tests cover a customer opening their own order and a signed-out visitor, not a signed-in customer opening someone else's order. Use **Review changes**. Choose **Request changes**, **Ask for information**, or **Approve & merge**, then **Submit review**. A flagged approval requires a cited code line or test, your explanation, and remaining uncertainty.
2. Choose another change: **Fix the checkout crash** (#103). It is urgent even though it has no flag. Decide whether to approve the fix. Notice the cost of leaving an urgent change open.
3. Open **Refactor price calculations** (#108). Switch to **Compact**; compare when each version rounds the numbers. Submit your third review.
4. In **Round debrief**, see the actual simulated outcomes and suggested reviews for your three decisions. Open an outcome to see its reasoning. For #105 and #108, the debrief also shows **A check this PR didn’t include**: a scripted result labeled as such, which Brunch did not write or run. **What Brunch did and didn’t do** summarizes the limits. **View decision log** shows the reviewer and evidence; click a citation to return to the source. Unreviewed changes remain open and receive no suggested review.

**Optional second round:** Approve #105 after citing only the passing own-order test and entering a reason and uncertainty. The debrief shows that the privacy problem went live and states that your approval met every requirement. This illustrates the first CT3 map: a record is useful but cannot guarantee meaningful judgment. Try a harmless flagged request-limit change (#107) to see that flags are not verdicts. Before a decision, #105 shows only its two passing original checks. The cross-customer check from the workshop slides appears only in the debrief, labeled as a scripted scenario result.

## How it works

- **Four rules:** changes to permission code, existing tests, sensitive settings, or a failed check get flags and are ordered first. Urgent checkout is called out separately. An unflagged change can still be defective.
- **Human decisions:** approve/merge, request changes, or ask for information. A named simulated human must explicitly submit an approval. Flagged approvals require valid evidence from the PR, a rationale, and uncertainty. A reviewer can still cite inadequate evidence or make a bad decision.
- **Guided and compact views:** same decision rules and the same evidence, including what each check tested. Guided adds a plain-language summary of each diff. Both views state that a flag is not a verdict, that no flag doesn’t mean safe, and that passing checks only cover what they test. Switch views without losing citations or draft text.
- **Practice feedback:** reviewed cases receive case-specific suggestions and simulated consequences after the third decision, without leaderboards, scores, or speed incentives. Descriptive outcome counts are not grades. If you approve a harmful change, the debrief says what your record does and does not establish.

This is a local simulation. A merge stands in for a change going live in the fictional shop; no real code is deployed. Fixture check results are prepared examples, not tests executed against a real online shop. Brunch does not analyze arbitrary repositories, detect vulnerabilities generally, authenticate reviewer identities, or establish real-world safety gains.

## Develop and verify

Use **Node.js 22.18 or newer** and npm. From the repository root:

```sh
npm ci
npm run dev
```

Open the localhost URL printed by the development server. To build and test:

```sh
npm run build
npm test
npm run test:browser
```

`npm run build` type-checks the TypeScript source and rebuilds the standalone `Brunch.html`. The decision tests cover all 9,072 ordered three-decision paths. The browser suite uses installed Chrome in offline mode; set `BRUNCH_BROWSER_PATH` to the Chromium executable if necessary. Commit the rebuilt HTML whenever source changes; keep the lockfile. See [implementation audit](docs/IMPLEMENTATION_AUDIT.md) for what was actually verified and outstanding release checks.

### Repository map

| Path | Responsibility |
| --- | --- |
| `src/gate.ts` | Types, fixture loading, rule flags, queue order, approval validation, consequences |
| `src/cases.json` | Eight synthetic PRs, visible evidence and hidden truth |
| `src/main.tsx` | Landing page, mode switching, Explore session state, review submission, navigation, decision log, help, replay |
| `src/GuidedDemo.tsx` | Guided demo steps (Priya #106, Marcus #103, Dana #105) on the shared fixtures, `decide`, `Review`, and debrief rows |
| `src/PullRequests.tsx` | Queue, tabs, evidence selection, guided/compact presentation, review form |
| `src/Debrief.tsx` | Actual simulated outcomes and case-specific feedback |
| `src/review-ui.tsx`, `src/styles.css` | Shared labels and UI styling |
| `scripts/build.mjs`, `Brunch.html` | Build pipeline and portable demo |
| `tests/gate.test.mjs`, `tests/browser.mjs` | Decision and offline browser regression tests |

## Project documentation

- [Alignment rationale and research](docs/ALIGNMENT.md) — Tech Review, both CT3 maps, design decisions and sources.
- [Specification and scenario traceability](docs/SPEC.md) — implemented contract and acceptance checks.
- [Implementation audit](docs/IMPLEMENTATION_AUDIT.md) — snapshot findings, verification results and remaining work.
- [Final demo and submission](docs/FINAL_DEMO.md) — run of show, Q&A and deliverables due December 7.
- [Agent instructions](AGENTS.md) and [implementation plan](.agent/PLAN.md) — read before changing the prototype. Reusable procedures live under `.skills/`.

The submitted November 13 CT3 alignment note supersedes the October Project Scope and November 6 slides where they proposed automatic merges. The earlier eight scenarios remain the foundation. Keep human teammate review for repository changes as well.
