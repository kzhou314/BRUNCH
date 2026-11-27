import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';

const executablePath = process.env.BRUNCH_BROWSER_PATH;
const browser = await chromium.launch({
  ...(executablePath ? { executablePath } : { channel: 'chrome' }),
  chromiumSandbox: true,
});
const url = new URL('../Brunch.html', import.meta.url).href;

try {
  const page = await browser.newPage({ offline: true, viewport: { width: 1440, height: 1000 } });
  const problems = [];
  page.on('pageerror', (error) => problems.push(error.message));
  page.on('request', (request) => {
    if (/^https?:/.test(request.url())) problems.push(`Unexpected network request to ${request.url()}`);
  });
  const click = (name) => page.getByRole('button', { name, exact: true }).click();
  const visible = (locator) => locator.waitFor({ state: 'visible' });
  const choose = async (title) => {
    const back = page.getByRole('button', { name: 'All pull requests', exact: true });
    if (await back.isVisible()) await back.click();
    await page.locator('.queue-row').getByText(title, { exact: true }).click();
  };
  const tab = (name) => page.getByRole('tab', { name, exact: true });
  const act = async (name) => {
    await page.getByRole('radio', { name, exact: true }).check();
    await click('Submit review');
  };

  await page.goto(url);
  await visible(page.getByRole('heading', { name: 'Pull requests', exact: true }));
  assert.deepEqual(await page.evaluate(async () => {
    await document.fonts.ready;
    return [...document.fonts].filter(({ status }) => status === 'loaded').map(({ family }) => family).sort();
  }), ['DM Sans', 'Fraunces']);
  assert.equal(await page.locator('.queue-row').count(), 8);
  assert.equal(await page.getByText('Recommended action', { exact: false }).count(), 0);
  assert.equal(await page.locator('.queue-row').filter({ hasText: 'Merged' }).count(), 0);
  await visible(page.locator('.queue-row').filter({ hasText: 'Fix missing item details in receipts' }).getByText(/1 check failed/));
  assert.equal(await page.getByText('A signed-in customer could see another customer’s order details', { exact: false }).count(), 0);
  await click('How it works');
  await visible(page.getByRole('dialog'));
  await page.keyboard.press('Escape');
  await page.getByRole('dialog').waitFor({ state: 'hidden' });
  await page.getByRole('textbox', { name: 'Reviewer name' }).fill('Demo Dana');

  await choose('Simplify order page access');
  assert.equal(await page.getByRole('button', { name: 'Submit review' }).isDisabled(), true);
  await tab('Overview').focus();
  await page.keyboard.press('ArrowRight');
  assert.equal(await tab('Files changed').getAttribute('aria-selected'), 'true');
  assert.equal(await page.getByRole('checkbox', { name: 'Cite Customer can open their own order' }).count(), 0);
  await tab('Checks').click();
  await click('View evidence');
  await page.waitForFunction(() => document.activeElement.id === 'evidence-order-owner');
  assert.equal(await tab('Files changed').getAttribute('aria-selected'), 'true');
  assert.equal(await page.evaluate(() => document.activeElement.id), 'evidence-order-owner');
  await click('Review changes');
  assert.equal(await page.evaluate(() => document.activeElement.id), 'review-form-title');
  await act('Approve & merge');
  await visible(page.getByRole('alert').filter({ hasText: 'Select a code line or test result as evidence.' }));
  assert.equal(await page.getByRole('heading', { name: 'Decision recorded' }).count(), 0);
  await tab('Checks').click();
  await page.getByRole('checkbox', { name: 'Cite Customer can open their own order' }).check();
  await click('Compact');
  await tab('Overview').click();
  assert.equal(await page.getByText('Keeps the sign-in check and removes', { exact: false }).count(), 0);
  assert.equal(await page.getByRole('checkbox', { name: 'Cite Customer can open their own order' }).isChecked(), true);
  await click('Submit review');
  await visible(page.getByRole('alert').filter({ hasText: 'Explain what you checked' }));
  await page.getByLabel('What did you check, and why approve?').fill('I checked that the customer could open their own order.');
  await click('Submit review');
  await visible(page.getByRole('alert').filter({ hasText: 'remaining uncertainty' }));
  await page.getByLabel('What are you still unsure about?').fill('None');
  await click('Submit review');
  await visible(page.getByRole('status').filter({ hasText: '#105 · Merged by Demo Dana' }));
  await visible(page.getByRole('heading', { name: 'Simplify order page access' }));
  await visible(page.getByRole('heading', { name: 'Decision recorded' }));
  await click('Choose another change');
  await visible(page.getByRole('heading', { name: 'Pull requests', exact: true }));
  assert.equal(await page.locator('.queue-row').count(), 7);
  await click('Reviewed 1');
  assert.equal(await page.locator('.queue-row').count(), 1);
  await visible(page.locator('.queue-row').getByText('Merged', { exact: true }));
  await click('Awaiting review 7');

  await choose('Update the discount test');
  await click('Guided');
  await page.getByRole('checkbox', { name: /Cite shop\/checkout\/discount.test.ts.*removed/ }).check();
  await act('Request changes');
  await choose('Fix missing item details in receipts');
  await tab('Files changed').click();
  await click('View evidence');
  await page.waitForFunction(() => document.activeElement.id === 'evidence-email-queue');
  assert.equal(await tab('Checks').getAttribute('aria-selected'), 'true');
  await page.getByRole('radio', { name: 'Ask for information' }).check();
  await page.getByLabel('What information would help?').fill('Can you rerun the delivery check on the original code?');
  await click('Submit review');

  await visible(page.getByRole('heading', { name: 'Round debrief' }));
  assert.equal(await page.locator('.outcome').count(), 8);
  await visible(page.locator('.outcome').filter({ hasText: 'Simplify order page access' }).getByText('Problem merged'));
  await visible(page.locator('.outcome').filter({ hasText: 'Update the discount test' }).getByText('Problem sent back'));
  await visible(page.locator('.outcome').filter({ hasText: 'Fix the checkout crash' }).getByText('Checkout is still blocked'));
  const waiting = page.getByRole('region', { name: 'Still awaiting review' });
  const checkout = waiting.locator('.outcome').filter({ hasText: 'Fix the checkout crash' });
  await visible(checkout.getByText('Recommended · Approve & merge', { exact: true }));
  await waiting.getByText('Refactor price calculations', { exact: true }).click();
  await visible(waiting.getByText(/can change what customers pay/));
  const privacyCase = page.locator('.outcome').filter({ hasText: 'Simplify order page access' });
  await visible(privacyCase.getByText('Demo Dana chose Approve & merge.', { exact: false }));
  await visible(privacyCase.getByRole('heading', { name: 'Recommended action Request changes' }));
  await visible(privacyCase.getByText(/The change removes the ownership check/));
  await visible(privacyCase.getByText('Customer can open their own order · Passed', { exact: true }));
  await visible(privacyCase.getByText('Cite the removed ownership check.', { exact: false }));
  const receipts = page.locator('.outcome').filter({ hasText: 'Fix missing item details in receipts' });
  await visible(receipts.getByRole('heading', { name: 'Recommended action Ask for information' }));

  await click('View decision log');
  assert.equal(await page.locator('.log-card').count(), 3);
  const approval = page.locator('.log-card').filter({ hasText: 'Simplify order page access' });
  await visible(approval.getByText('Demo Dana', { exact: true }));
  await visible(approval.getByText('I checked that the customer could open their own order.', { exact: true }));
  await visible(approval.getByText('None', { exact: true }));
  await approval.getByText('Flags and test results shown').click();
  await visible(approval.getByText('Permissions changed', { exact: true }));
  await approval.getByRole('button', { name: /Customer can open their own order/ }).click();
  await visible(page.getByRole('heading', { name: /Simplify order page access/ }));
  assert.equal(await tab('Checks').getAttribute('aria-selected'), 'true');
  assert.equal(await page.locator('.check-row.highlighted').count(), 1);
  assert.equal(await page.getByRole('button', { name: 'Submit review' }).count(), 0);
  await click('Decision log');
  const discounts = page.locator('.log-card').filter({ hasText: 'Update the discount test' });
  await discounts.getByRole('button', { name: /discount.test.ts.*removed/ }).click();
  await page.waitForFunction(() => document.activeElement.id === 'evidence-old-expectation');
  assert.equal(await tab('Files changed').getAttribute('aria-selected'), 'true');
  await click('Back to debrief');
  await click('Play again');
  await visible(page.getByText('0 of 3'));
  await page.setViewportSize({ width: 390, height: 844 });
  await choose('Fix the checkout crash');
  assert.equal(await page.getByRole('button', { name: 'Guided' }).getAttribute('aria-pressed'), 'true');
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true);
  await act('Approve & merge');
  await visible(page.getByRole('status').filter({ hasText: '#103 · Merged by Dana' }));
  await choose('Refactor price calculations');
  await act('Ask for information');
  await choose('Adjust the shop’s request limit');
  await act('Request changes');
  await visible(page.getByRole('heading', { name: 'Round debrief' }));
  await visible(page.locator('.outcome').filter({ hasText: 'Adjust the shop’s request limit' }).getByText('Harmless change sent back'));
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true);
  assert.deepEqual(problems, []);
  console.log('Two offline rounds passed, including queue filters, evidence tabs, review submission, decision history, and mobile layout.');
} finally {
  await browser.close();
}
