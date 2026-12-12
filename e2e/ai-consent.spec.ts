import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const rulesItem = { id:'r1', status:'confirmed', topic:'Deliverable', quote:'Need', start:0, end:4, note:'Client asks for this.', qkey:'deliverable', priority:'High', source:'rules' };
const aiItem = { id:'a1', status:'unclear', topic:'Design', quote:'website', start:7, end:14, note:'AI suggestion to clarify.', qkey:'design', priority:'Medium', source:'ai' };

test('AI consent, request flags, privacy copy, evidence removal and drafts navigation', async ({ page }) => {
  const bodies: Array<Record<string, unknown>> = [];
  await page.route('**/health', route => route.fulfill({ json: {
    status:'ok', service:'briefready-api', provider:'groq', model:'llama-3.3-70b-versatile',
    llm_configured:true, ai_available:true, zdr_confirmed:false,
    ai_notice:'AI help sends a masked copy of your text from the BriefReady server to Groq, an outside company, so it can suggest extra items. Emails, phone numbers and links are replaced before sending. BriefReady does not store your text. Groq says inference data is not retained by default, but inputs and outputs may be temporarily logged for reliability or abuse investigations for up to 30 days. Do not use AI help for confidential requests. Every AI suggestion is checked against your original text, and anything not found there is dropped.'
  }}));
  await page.route('**/analyse', async route => {
    const body = route.request().postDataJSON() as Record<string, unknown>;
    bodies.push(body);
    const withAi = body.use_ai === true && body.ai_consent === true;
    await route.fulfill({ json: {
      engine: withAi ? 'groq' : 'rules-v1',
      notice: withAi ? 'AI-assisted analysis.' : 'Rules-only analysis.',
      items: withAi ? [rulesItem, aiItem] : [rulesItem]
    }});
  });
  await page.goto('/');
  await expect(page.getByRole('button', { name:'Go to drafts' })).toHaveCount(0);
  const switcher = page.getByRole('switch', { name:'AI help' });
  await expect(switcher).toHaveAttribute('aria-checked','false');
  await page.reload();
  await expect(page.getByRole('switch', { name:'AI help' })).toHaveAttribute('aria-checked','false');
  const originalText = 'Need a website. ' + 'extra requirements '.repeat(250);
  await page.locator('#request').fill(originalText);
  expect(await page.evaluate(() => Object.keys(localStorage))).toEqual(['briefready-theme']);
  expect(await page.evaluate(() => Object.keys(sessionStorage))).toEqual([]);

  const textarea = page.locator('#request');
  const metrics = await textarea.evaluate(el => {
    const style = getComputedStyle(el);
    return { image: style.backgroundImage, left: style.paddingLeft, right: style.paddingRight };
  });
  expect(metrics.image).toBe('none');
  expect(metrics.left).toBe(metrics.right);
  expect(metrics.left).toBe('32px');

  await page.getByRole('switch', { name:'AI help' }).click();
  await expect(page.getByText(/AI help sends a masked copy/)).toBeVisible();
  for (const theme of ['light','dark'] as const) {
    if (theme === 'dark') await page.getByRole('button', { name:'Switch to dark mode' }).click();
    await expect(page.locator('.localnote')).toHaveText('AI help is off. Your text is sent to the BriefReady server for rule-based analysis. The server does not store it.');
    const audit = await new AxeBuilder({ page }).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze();
    expect(audit.violations.filter(v => ['serious','critical'].includes(v.impact || '')).map(v => v.id)).toEqual([]);
  }
  await page.getByRole('button', { name:'Switch to light mode' }).click();
  const consent = page.getByLabel('I understand, and I want AI help for this request');
  await expect(consent).not.toBeChecked();
  await page.getByRole('button', { name:'Turn on AI help' }).click();
  await expect(page.getByRole('switch', { name:'AI help' })).toHaveAttribute('aria-checked','false');
  await consent.check();
  await page.getByRole('button', { name:'Cancel' }).click();
  await expect(page.getByRole('switch', { name:'AI help' })).toHaveAttribute('aria-checked','false');

  await page.getByRole('switch', { name:'AI help' }).click();
  await page.getByLabel('I understand, and I want AI help for this request').check();
  await page.getByRole('button', { name:'Turn on AI help' }).click();
  await expect(page.getByRole('switch', { name:'AI help' })).toHaveAttribute('aria-checked','true');
  expect(await page.evaluate(() => Object.keys(localStorage))).toEqual(['briefready-theme']);
  expect(await page.evaluate(() => Object.keys(sessionStorage))).toEqual([]);
  await expect(page.locator('.localnote')).toContainText('AI help is on. A masked copy');
  await page.getByRole('button', { name:'Switch to dark mode' }).click();
  await expect(page.locator('.localnote')).toContainText('AI help is on. A masked copy');
  await page.getByRole('button', { name:'Switch to light mode' }).click();
  await page.getByRole('button', { name:'Analyse request' }).click();
  await expect(page.getByText('Analysed with AI help')).toBeVisible();
  expect(bodies.at(-1)?.use_ai).toBe(true);
  expect(bodies.at(-1)?.ai_consent).toBe(true);
  await expect(page.getByText('These results include AI suggestions.')).toBeVisible();
  const before = await page.locator('.summary').innerText();
  await page.getByRole('button', { name:'Remove AI suggestions' }).click();
  await expect(page.getByText('These results include AI suggestions.')).toHaveCount(0);
  await expect(page.getByText('Evidence selected:')).toHaveCount(0);
  await expect(page.locator('.summary')).not.toHaveText(before);
  await expect(page.getByText('All 1 quotes found in the original text.')).toBeVisible();
  await expect(page.locator('.note')).toHaveCount(1);
  await expect(page.locator('.provenance')).toContainText('Found by: rules');
  expect(await page.locator('.sourcecontent').evaluate(el => { const copy=el.cloneNode(true) as HTMLElement; copy.querySelectorAll('sup').forEach(node => node.remove()); return copy.textContent; })).toBe(originalText);

  await page.getByRole('switch', { name:'AI help' }).click();
  await expect(page.getByRole('switch', { name:'AI help' })).toHaveAttribute('aria-checked','false');
  await page.getByRole('button', { name:'Analyse again' }).click();
  await expect(page.getByText('Analysed with rules only')).toBeVisible();
  expect(bodies.at(-1)?.use_ai).toBe(false);
  expect(bodies.at(-1)?.ai_consent).toBe(false);
  await expect(page.locator('.localnote')).toContainText('AI help is off. Your text is sent to the BriefReady server for rule-based analysis.');

  await page.evaluate(() => { window.scrollTo({ top: 0, left: 0, behavior: "instant" }); });
  const drafts = page.locator('#drafts');
  await expect(drafts).toBeAttached();
  const floating = page.getByRole('button', { name:'Go to drafts' });
  for (const width of [1280,768,390]) {
    await page.setViewportSize({ width, height:900 });
    await page.evaluate(() => window.scrollTo({ top:0, left:0, behavior:'instant' }));
    await page.waitForTimeout(120);
    const collision = await page.evaluate(() => {
      const f=document.querySelector('.floating-drafts')!.getBoundingClientRect();
      return Array.from(document.querySelectorAll('.submitrow .primary, .ai-control, .localnote, .note, .sample, .ai-results-line, .live-evidence')).some(node => {
        const p=node.getBoundingClientRect();
        return p.width>0 && p.height>0 && p.bottom>0 && p.top<window.innerHeight && f.left<p.right && f.right>p.left && f.top<p.bottom && f.bottom>p.top;
      });
    });
    if (collision) await expect(floating).toHaveCSS('opacity','0');
  }
  await page.setViewportSize({ width:1280, height:900 });
  await page.locator('#review').scrollIntoViewIfNeeded();
  await expect(floating).toHaveCSS('opacity', '1');
  await floating.click();
  await expect(page.locator('#drafts [role=tab][aria-selected="true"]')).toBeFocused();
  await expect(floating).toHaveCSS('opacity', '0');
  await page.locator('#review').scrollIntoViewIfNeeded();
  await expect(floating).toHaveCSS('opacity','1');
  await floating.focus();
  await page.keyboard.press('Space');
  await expect(page.locator('#drafts [role=tab][aria-selected="true"]')).toBeFocused();
  await page.locator('#review').scrollIntoViewIfNeeded();
  await expect(floating).toHaveCSS('opacity','1');
  await floating.focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#drafts [role=tab][aria-selected="true"]')).toBeFocused();
  await page.reload();
  await expect(page.getByRole('switch', { name:'AI help' })).toHaveAttribute('aria-checked','false');
  expect(await page.evaluate(() => Object.keys(localStorage))).toEqual(['briefready-theme']);
  expect(await page.evaluate(() => Object.keys(sessionStorage))).toEqual([]);
});

test('floating drafts control is hidden while a request field is focused on a phone', async ({ page }) => {
  await page.setViewportSize({ width:390, height:844 });
  await page.route('**/health', route => route.fulfill({ json:{ provider:'groq', ai_available:false, ai_notice:'', llm_configured:false, zdr_confirmed:false }}));
  await page.route('**/analyse', route => route.fulfill({ json:{ engine:'rules-v1', notice:'', items:[rulesItem] }}));
  await page.goto('/');
  await expect(page.getByRole('switch', { name:'AI help' })).toBeDisabled();
  await expect(page.getByText('AI help is not available right now')).toBeVisible();
  await page.locator('#request').fill('Need a website. ' + 'extra details '.repeat(250));
  await page.getByRole('button', { name:'Analyse request' }).click();
  await page.locator('#review').scrollIntoViewIfNeeded();
  const floating = page.getByRole('button', { name:'Go to drafts' });
  await expect(floating).toHaveCSS('opacity', '1');
  await page.locator('#request').focus();
  await expect(floating).toHaveCSS('opacity', '0');
  await expect(floating).toHaveCSS('pointer-events', 'none');
});
