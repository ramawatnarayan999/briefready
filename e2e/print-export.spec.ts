import { test, expect } from '@playwright/test';

test('print stylesheet renders the complete Markdown draft bundle', async ({ page }) => {
  await page.goto('/');
  await page.locator('#request').fill('Need a website with booking and member login.');
  await page.getByRole('button', { name:/analyse request/i }).click();
  const printBundle = page.locator('.print-all');
  await expect(printBundle).toBeAttached();
  const markdown = await printBundle.innerText();
  expect(markdown).toContain('# BriefReady review');
  expect(markdown).toContain('## Project brief');
  expect(markdown).toContain('## Checklist');
  expect(markdown).toContain('## Client questions');
  await page.emulateMedia({ media:'print' });
  await expect(printBundle).toHaveCSS('display', 'block');
  await expect(page.locator('.drafts > *:not(.print-all)').first()).toHaveCSS('display', 'none');
});
