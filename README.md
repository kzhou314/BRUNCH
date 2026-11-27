# Brunch

Brunch is a practice workspace for reviewing AI-written pull requests. Play the reviewer for a fictional online shop. Decide which three changes to act on, then see what your decisions meant for the shop and its customers.

## Run the demo

On GitHub, open [Brunch.html](./Brunch.html) and click **Download raw file**. Open the downloaded file in a browser. From a local checkout, open `Brunch.html` directly. The file is self-contained for offline demos. Use **Play again** or reload to start a fresh round. The reviewer name, draft notes, and decisions live in the current page session.

### Two-minute walkthrough

1. In **Pull requests**, open **Simplify order page access**. Both checks pass. Follow **View evidence** to the removed ownership check. Use **Files changed** and **Checks** to focus on either kind of evidence. Click **Review changes** to reach the form, then choose an action and click **Submit review**.
2. Click **Choose another change**, then open **Fix the checkout crash**. It has no flag and is urgent. Decide whether it gets one of the remaining reviews.
3. Open **Refactor price calculations** and switch to **Compact**. Compare when each version rounds the numbers, then submit your third review.
4. In **Round debrief**, compare your submitted reviews with the suggested reviews. Open a reviewed change to see the reasoning and evidence. Unreviewed rows show what stayed open and any delays the shop was already facing. For a quick replay, approve the order change after citing the passing test for opening your own order. The debrief shows that it merged, calls out the privacy problem, and links back to the cited test.

## Develop locally

Run `npm ci` and `npm run dev` from the repository root. Open the localhost URL printed in the terminal. The page reloads when the React source or styles change. Run `npm run build` to refresh the offline demo file.

## Scope decisions

The November 13 alignment note in the submitted `Group-4-ASSESS.docx` governs the Build Lab behavior. It requires human approval for each merge. The eight cases, three-decision practice limit, and per-change consequences come from the submitted `Brunch Project Scope.docx`. The decision tests cover the revised workflow.

- Four deterministic rules bring changed permission logic, edited tests, sensitive settings, and failed checks to the front. The unflagged checkout fix is shown as urgent.
- Both views use the same decision engine. A flagged approval records a named human reviewer, a cited line or check, their rationale, and any remaining uncertainty. A recorded citation tells a teammate what was claimed and where to look.
- The local fixtures supply the code excerpts and check outcomes. After the third decision, the debrief reveals the planted issues and evidence for the changes the visitor reviewed. The cases illustrate review trade-offs in this simulation.

The pull request list, file and check tabs, and decision timeline draw on GitHub’s review workflow. [Pull request layout](https://docs.github.com/en/pull-requests/get-started/about-pull-requests) · [Reviewing changes](https://docs.github.com/en/pull-requests/how-tos/review-pull-requests/reviewing-proposed-changes-in-a-pull-request) · [Review history](https://docs.github.com/en/pull-requests/how-tos/review-pull-requests/viewing-a-pull-request-review)

The debrief uses GitHub’s distinction between a submitted review and a pull request’s merge state. Expanded rows take their cue from the review conversation and Actions run details. They lead with the outcome, then show feedback and links to the exact evidence you cited. [Review conversation](https://docs.github.com/en/pull-requests/how-tos/review-pull-requests/viewing-a-pull-request-review) · [Workflow run details](https://docs.github.com/en/actions/how-tos/monitor-workflows/use-workflow-run-logs#viewing-logs-to-diagnose-failures)

### Scenario traceability

Claim IDs refer to the submitted `Enhanced Argument Map.docx`. The fixtures also carry these IDs.

| Case | Claims | What the case illustrates |
| --- | --- | --- |
| #101 Return instructions | A1b, A1c, F2b | Even a small edit takes reviewer time and gets a named decision. |
| #102 Catalog formatting | A1c, A2c | A routine edit competes for attention with consequential work. |
| #103 Checkout crash | A1b, A1c, F1b | A harmless fix can still have customer costs when it waits. |
| #104 Receipt details | F1b, A1b, A2c | A failed check can be intermittent. A comparison with the baseline helps. |
| #105 Order access | F1a, F1b, F2b, F2c | Passing checks can miss customer harm. A citation makes a decision traceable. |
| #106 Discount test | F1a, F1b, F2a | A green result can coexist with a bug when the expected answer changes. |
| #107 Request limit | F1b, A1c, A2c | A flagged setting change can be sound in context. |
| #108 Price calculation | F1a, F1b, A2c | A passing, unflagged refactor can change what customers pay. |

## Rebuild and verify

With Node.js 22.18 or newer, run the following from the repository root.

```sh
npm ci
npm run build
npm test
npm run test:browser
```

`npm run build` type-checks the React and TypeScript source and regenerates the standalone HTML file. The decision tests cover all 9,072 ordered paths through a full round. The browser test uses Chrome in offline mode. Set `BRUNCH_BROWSER_PATH` if using a Chromium executable outside Chrome’s standard install location.

The team charter calls for three timed visitor rehearsals, including someone new to coding agents. The automated tests verify the implemented behavior. Use the rehearsals to check whether visitors can find evidence, interpret flags, move between views, and finish a round in about two minutes.
