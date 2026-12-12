import { test, expect } from '@playwright/test';

const text = 'Build a website.';
const validItem = { id: 'server-1', status: 'confirmed', topic: 'deliverable', quote: 'website', start: 8, end: 15, note: 'A website is requested.', qkey: 'deliverable', priority: 'High', serverExtra: 'must be stripped' };

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await page.locator('#request').fill(text);
});

test('API good response is validated and labelled as server provenance', async ({ page }) => {
  await page.route('http://127.0.0.1:4176/analyse', route => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ items: [validItem] }) }));
  await page.getByRole('button', { name: /analyse request/i }).click();
  await expect(page.getByText('Found by: server')).toBeVisible();
  await expect(page.locator('.notice')).toHaveCount(0);
});

test('API bad evidence is dropped with a visible count', async ({ page }) => {
  await page.route('http://127.0.0.1:4176/analyse', route => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ items: [{ ...validItem, quote: 'forged', start: 0, end: 6 }] }) }));
  await page.getByRole('button', { name: /analyse request/i }).click();
  await expect(page.locator('.notice')).toContainText('1 item from the server was dropped because its quote was not in your text.');
  await expect(page.locator('.notice')).toContainText('The server response was unusable. Showing local rules-only analysis instead.');
  await expect(page.locator('mark')).toContainText('website');
});

test('API offline falls back to local analysis and says so', async ({ page }) => {
  await page.route('http://127.0.0.1:4176/analyse', route => route.abort());
  await page.getByRole('button', { name: /analyse request/i }).click();
  await expect(page.getByText(/server response was unusable.*local rules-only analysis/i)).toBeVisible();
  await expect(page.locator('mark')).toContainText('website');
});
