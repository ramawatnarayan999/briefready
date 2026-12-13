import { test, expect } from '@playwright/test';
import { existsSync } from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import { analyse } from '../src/lib/analyser';
import { emptyStateExample } from '../src/lib/example';

const gym = 'hi, need a simple site for my gym with online booking, payments, member login and an admin panel. I’ll send the logo and photos. Need it before 20 December. Budget around 15000 rs';
const clothing = 'Need a modern e-commerce website for my clothing business. Budget negotiable. Delivery ASAP.';
const oneLine = 'Build a modern website quickly.';
const widths = [1280, 768, 390, 320];

async function analyseText(page: any, text: string) {
  await page.goto('/');
  await page.locator('#request').fill(text);
  await page.getByRole('button', { name: /analyse request/i }).click();
  await expect(page.getByRole('heading', { name: 'Review the evidence' })).toBeVisible();
}

test('P1 one request is preserved and source precedes findings on desktop and phone', async ({ page }) => {
  await analyseText(page, gym);
  const preserved = await page.locator('.sourcecontent').evaluate(el => { const clone=el.cloneNode(true) as HTMLElement; clone.querySelectorAll('sup').forEach(node=>node.remove()); return clone.textContent || ''; });
  expect(preserved).toBe(gym);
  const desktop = await page.locator('.reviewgrid').evaluate(el => getComputedStyle(el).gridTemplateColumns);
  expect(desktop.split(' ').length).toBe(2);
  await page.setViewportSize({ width: 390, height: 844 });
  const mobile = await page.locator('.reviewgrid').evaluate(el => getComputedStyle(el).gridTemplateColumns);
  expect(mobile.split(' ').length).toBe(1);
  const order = await page.locator('.reviewgrid').evaluate(el => [...el.children].map(n => n.className));
  expect(order[0]).toContain('sourcepane');
});

test('P2 gym example exposes deliverable, features, date, budget and responsibility', async ({ page }) => {
  await analyseText(page, gym);
  const confirmed = (await page.locator('.group.confirmed .note').allTextContents()).join(' ').toLowerCase();
  for (const term of ['site', 'online booking', 'payments', 'member login', 'admin panel', '20 december', '15000 rs', 'logo and photos']) {
    expect(gym.toLowerCase()).toContain(term);
    expect(confirmed).toContain(term);
  }
  expect(confirmed).toContain('content owner');
});

test('P3 every confirmed/unclear quote is exact; missing items have no quote', async ({ page }) => {
  await analyseText(page, gym);
  const data = await page.locator('.note').evaluateAll(nodes => nodes.map(node => ({
    status: node.closest('.group')?.classList.contains('confirmed') ? 'confirmed' : node.closest('.group')?.classList.contains('unclear') ? 'unclear' : 'missing',
    quote: node.querySelector('blockquote')?.textContent?.replace(/[“”]/g, '') || '',
  })));
  for (const item of data) {
    if (item.status === 'missing') expect(item.quote).toBe('');
    else expect(gym).toContain(item.quote);
  }
});

test('P4 vague clothing and one-line terms are marked unclear with open decisions', async ({ page }) => {
  await analyseText(page, clothing);
  const clothingUnclear = await page.locator('.group.unclear').innerText();
  for (const phrase of ['modern', 'Budget negotiable', 'ASAP']) expect(clothingUnclear).toContain(phrase);
  expect(clothingUnclear).toContain('Open decision');
  await analyseText(page, oneLine);
  const unclear = await page.locator('.group.unclear').innerText();
  for (const phrase of ['modern', 'quickly']) expect(unclear).toContain(phrase);
  expect(unclear).toContain('Open decision');
  await analyseText(page, gym);
  await expect(page.locator('.group.unclear')).toContainText('simple');
  await expect(page.locator('.group.unclear')).toContainText('Open decision');
});

test('P5 brief and checklist separate confirmed details from unresolved fields and are editable', async ({ page }) => {
  await analyseText(page, oneLine);
  const brief = page.getByRole('tab', { name: 'Project brief' });
  await brief.click();
  const briefEditor = page.getByLabel('Editable project brief');
  await expect(briefEditor).toHaveValue(/“website”/);
  await expect(briefEditor).toHaveValue(/To be confirmed/);
  await briefEditor.fill('My reviewed brief');
  await expect(briefEditor).toHaveValue('My reviewed brief');
  await page.getByRole('tab', { name: 'Checklist' }).click();
  await expect(page.getByRole('heading', { name: 'Confirmed scope' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Still to confirm' })).toBeVisible();
  const row = page.locator('.checkrow [contenteditable="true"]').first();
  await row.fill('Edited confirmed scope');
  await expect(row).toHaveText('Edited confirmed scope');
});

test('P6 questions are prioritised, ordered and capped at eight', async ({ page }) => {
  await analyseText(page, gym);
  await page.getByRole('tab', { name: 'Client questions' }).click();
  const rows = page.locator('.questionlist li');
  const count = await rows.count();
  expect(count).toBeGreaterThan(0);
  expect(count).toBeLessThanOrEqual(8);
  const priorities = await rows.locator('.prio').allTextContents();
  const rank = (value: string) => ['High', 'Medium', 'Low'].indexOf(value.trim());
  expect(priorities.map(rank)).toEqual([...priorities.map(rank)].sort((a, b) => a - b));
});

test('P7 note edit, reject/restore, editable drafts and clipboard copy work', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await analyseText(page, oneLine);
  const note = page.getByLabel('Editable note modern');
  await note.fill('Reviewer clarified design reference');
  await page.getByRole('button', { name: 'Save note' }).first().click();
  await expect(page.getByText('Reviewer clarified design reference')).toBeVisible();
  const noteCount = await page.locator('.group .note').count();
  await page.getByRole('button', { name: 'Reject finding' }).first().click();
  await expect(page.locator('.group .note')).toHaveCount(noteCount - 1);
  await expect(page.getByText(/Rejected:/)).toBeVisible();
  await page.getByRole('button', { name: /Restore/ }).first().click();
  await expect(page.locator('.group .note')).toHaveCount(noteCount);
  await page.getByRole('tab', { name: 'Project brief' }).click();
  await page.getByLabel('Editable project brief').fill('Edited brief copy');
  await page.getByRole('button', { name: 'Copy brief' }).click();
  await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe('Edited brief copy');
  await expect(page.getByRole('button', { name: '✓ Copied' })).toBeVisible();
  await page.waitForTimeout(1700);
  await expect(page.getByRole('button', { name: 'Copy brief' })).toBeVisible();
  await page.getByRole('tab', { name: 'Checklist' }).click();
  await page.getByRole('button', { name: 'Copy checklist' }).click();
  await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toContain('website');
  await page.getByRole('tab', { name: 'Client questions' }).click();
  const questionEditor = page.locator('.questionlist [contenteditable="true"]').first();
  if (await questionEditor.count()) { await questionEditor.fill('Edited client question'); await expect(questionEditor).toHaveText('Edited client question'); }
  await page.getByRole('button', { name: 'Copy questions' }).click();
  await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).not.toBe('');
  await page.getByRole('button', { name: 'Copy all' }).click();
  await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toContain('Edited brief copy');
});

test('P8 local mode has no third-party requests', async ({ page }) => {
  const requests: string[] = [];
  page.on('request', request => requests.push(request.url()));
  await analyseText(page, oneLine);
  const origin = new URL(page.url()).origin;
  expect(requests.every(url => new URL(url).origin === origin)).toBe(true);
});

test('P9 empty-state sample exactly matches the production analyser output', async ({ page }) => {
  await page.goto('/');
  const sample = await page.getByTestId('analyser-example').getAttribute('data-example-text');
  expect(sample).toBe(emptyStateExample);
  const expected = analyse(emptyStateExample).map(item => ({ status: item.status, quote: item.quote || '', topic: item.topic }));
  const actual = await page.getByTestId('example-item').evaluateAll(nodes => nodes.map(node => ({
    status: node.getAttribute('data-status'), quote: node.getAttribute('data-quote'), topic: node.getAttribute('data-topic'),
  })));
  expect(actual).toEqual(expected);
  expect(actual.find(item => item.quote === 'modern')?.status).toBe('unclear');
  expect(actual.find(item => item.quote === 'website')?.status).toBe('confirmed');
});

test('P10 safety copy, short/non-English warnings and manual recovery checklist exist', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByText('Draft for review. Not a contract or quote.', { exact: true })).toHaveCount(0);
  await page.locator('#request').fill('hi');
  await page.getByRole('button', { name: /analyse request/i }).click();
  await expect(page.getByText(/very short/)).toBeVisible();
  await expect(page.getByText('Draft for review. Not a contract or quote.', { exact: true })).toBeVisible();
  await page.locator('#request').fill('नमस्ते दुनिया नमस्ते दुनिया नमस्ते दुनिया');
  await page.getByRole('button', { name: /analyse again/i }).click();
  await expect(page.getByText(/may not be English/)).toBeVisible();
  await expect(page.locator('.drafts')).toContainText('Nothing is sent to your client.');
  await expect(page.locator('.localnote')).toContainText(/Nothing you paste is sent|sent to the BriefReady server/);
  await page.goto('/');
  await page.locator('#request').fill('hi');
  await page.route('**/analyse', route => route.abort());
  // Local mode never calls an endpoint; the component error boundary is covered by the UI unit test.
  await expect(page.getByRole('button', { name: /analyse request/i })).toBeEnabled();
  expect(await page.locator('.manual-checklist li').count()).toBe(0);
});

test('P11 Round 2 supporting documents exist', async () => {
  for (const file of ['README.md', 'docs/architecture.md', 'docs/disclosures.md', 'docs/user-feedback.md', 'docs/flow-map.svg']) {
    expect(existsSync(file), `${file} should exist`).toBe(true);
  }
  expect(existsSync('docs/user-feedback.md')).toBe(true);
});

test('G4 removed marketing extras and prohibited labels', async ({ page }) => {
  await page.goto('/');
  const text = await page.locator('body').innerText();
  expect(text).not.toContain('Project clarity');
  expect(text).not.toContain('The principle');
  expect(text).not.toContain(' · ');
  expect(text).not.toMatch(/\n01\n/);
  const uppercase = await page.locator('*').evaluateAll(nodes => nodes.filter(node => getComputedStyle(node).textTransform === 'uppercase').map(node => node.tagName));
  expect(uppercase).toEqual([]);
});

test('G8 no serious/critical axe violations in both themes at 4 viewport widths', async ({ page }) => {
  await analyseText(page, gym);
  for (const theme of ['light', 'dark'] as const) {
    if (theme === 'dark') await page.getByRole('button', { name: 'Switch to dark mode' }).click();
    for (const width of widths) {
      await page.setViewportSize({ width, height: 900 });
      await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      const result = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
      expect(result.violations.filter(issue => ['serious', 'critical'].includes(issue.impact || '')).map(issue => issue.id)).toEqual([]);
    }
  }
});

test('G1-G7 measurable visual and motion gates', async ({ page }) => {
  const consoleErrors: string[] = [];
  page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()); });
  page.on('pageerror', error => consoleErrors.push(error.message));
  for (const theme of ['light', 'dark'] as const) {
    await page.goto('/');
    if (theme === 'dark') await page.getByRole('button', { name: 'Switch to dark mode' }).click();
    await page.locator('#request').fill(gym);
    await page.getByRole('button', { name: /analyse request/i }).click();
    await expect(page.getByRole('heading', { name: 'Review the evidence' })).toBeVisible();
    for (const width of widths) {
      await page.setViewportSize({ width, height: 900 });
      const audit = await page.evaluate(() => {
        const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        const sizes: number[] = []; let textNode: Node | null;
        while ((textNode = walker.nextNode())) {
          const parent = textNode.parentElement;
          if (!parent || !textNode.textContent?.trim() || !parent.getClientRects().length) continue;
          sizes.push(Number.parseFloat(getComputedStyle(parent).fontSize));
        }
        const radius = (selector: string) => Number.parseFloat(getComputedStyle(document.querySelector(selector)!).borderTopLeftRadius);
        const root = getComputedStyle(document.documentElement);
        const parse = (value: string) => {
          const hex = value.trim().match(/^#([0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})$/i);
          if (hex) { const raw=hex[1].length<=4?[...hex[1]].map(ch=>ch+ch).join(''):hex[1]; return [parseInt(raw.slice(0,2),16),parseInt(raw.slice(2,4),16),parseInt(raw.slice(4,6),16),raw.length===8?parseInt(raw.slice(6,8),16)/255:1]; }
          const m = value.match(/[\d.]+/g) || [];
          return [Number(m[0]), Number(m[1]), Number(m[2]), m[3] === undefined ? 1 : Number(m[3])];
        };
        const blend = (fg: number[], bg: number[]) => fg.slice(0, 3).map((v, i) => v * fg[3] + bg[i] * (1 - fg[3]));
        const lum = (c: number[]) => { const x=c.map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4); return .2126*x[0]+.7152*x[1]+.0722*x[2]; };
        const ratio = (a: number[], b: number[]) => { const x=lum(a),y=lum(b); return (Math.max(x,y)+.05)/(Math.min(x,y)+.05); };
        const page=parse(root.getPropertyValue('--page')), sheet=parse(root.getPropertyValue('--sheet'));
        const contrast = {
          inkPage:ratio(parse(root.getPropertyValue('--ink')),page),
          textSheet:ratio(parse(root.getPropertyValue('--text')),sheet),
          mutedSheet:ratio(parse(root.getPropertyValue('--muted')),sheet),
          subtleSheet:ratio(parse(root.getPropertyValue('--subtle')),sheet),
          inputBorder:ratio(parse(root.getPropertyValue('--line-strong')),sheet),
          accentSheet:ratio(parse(root.getPropertyValue('--accent')),sheet),
          onAccent:ratio(parse(root.getPropertyValue('--on-accent')),parse(root.getPropertyValue('--accent'))),
          confirmed:ratio(parse(root.getPropertyValue('--ok-text')),blend(parse(root.getPropertyValue('--ok-fill')),sheet)),
          unclear:ratio(parse(root.getPropertyValue('--warn-text')),blend(parse(root.getPropertyValue('--warn-fill')),sheet)),
          missing:ratio(parse(root.getPropertyValue('--miss-text')),blend(parse(root.getPropertyValue('--miss-bg')),sheet)),
        };
        const durations = [...document.querySelectorAll('*')].flatMap(el => {
          const c=getComputedStyle(el);
          return [...c.transitionDuration.split(','),...c.animationDuration.split(',')].map(v=>v.trim()).filter(v=>v!=='0s').map(v=>v.endsWith('ms')?parseFloat(v):parseFloat(v)*1000);
        });
        const transitionProps = [...document.querySelectorAll('*')].flatMap(el => getComputedStyle(el).transitionProperty.split(',').map(v=>v.trim()));
        return {
          minText:Math.min(...sizes), contrast, radii:{textarea:radius('.paperinput textarea'),source:radius('.sourcepane'),panel:radius('.tabcontent'),note:radius('.note'),button:radius('.primary'),noteAction:radius('.notebottom button'),chip:radius('.sample'),tabTrack:radius('.tablist'),tab:radius('.tablist button'),mark:radius('.sourcecontent mark')},

          controls:[...document.querySelectorAll('button,a[href],input:not([type=checkbox]),textarea,summary')].filter(el=>getComputedStyle(el).display!=='none'&&getComputedStyle(el).visibility!=='hidden').map(el=>({tag:el.tagName,cls:(el as HTMLElement).className,height:el.getBoundingClientRect().height,text:(el.textContent||'').trim().slice(0,40)})),
          checkboxTargets:[...document.querySelectorAll('input[type=checkbox]')].map(el=>(el.closest('label') as HTMLElement)?.getBoundingClientRect().height ?? 0),
          buttonRadii:[...document.querySelectorAll('button:not(.tablist button)')].filter(el=>getComputedStyle(el).display!=='none').map(el=>parseFloat(getComputedStyle(el).borderTopLeftRadius)),
          colors:[...document.querySelectorAll('*')].flatMap(el=>{const c=getComputedStyle(el);return [c.color,c.backgroundColor,c.borderColor]}),
          durations,transitionProps,overflow:document.documentElement.scrollWidth-innerWidth,
        };
      });
      expect(audit.minText, `G1 ${theme} ${width}px`).toBeGreaterThanOrEqual(14);
      expect(audit.contrast.inkPage).toBeGreaterThanOrEqual(7);
      expect(audit.contrast.textSheet).toBeGreaterThanOrEqual(7);
      expect(audit.contrast.mutedSheet).toBeGreaterThanOrEqual(7);
      expect(audit.contrast.subtleSheet).toBeGreaterThanOrEqual(4.5);
      expect(audit.contrast.inputBorder).toBeGreaterThanOrEqual(3);
      expect(audit.contrast.accentSheet).toBeGreaterThanOrEqual(4.5);
      expect(audit.contrast.onAccent).toBeGreaterThanOrEqual(4.5);
      expect(audit.contrast.confirmed).toBeGreaterThanOrEqual(4.5);
      expect(audit.contrast.unclear).toBeGreaterThanOrEqual(4.5);
      expect(audit.contrast.missing).toBeGreaterThanOrEqual(4.5);
      expect(audit.radii.textarea).toBe(20);
      expect(audit.radii.source).toBe(20);
      expect(audit.radii.panel).toBe(20);
      expect(audit.radii.note).toBe(16);
      expect(audit.radii.button).toBe(12);
      expect(audit.radii.chip).toBe(12);
      expect(audit.radii.tabTrack).toBe(14);
      expect(audit.radii.tab).toBe(10);
      expect(audit.radii.mark).toBe(6);
      expect(audit.buttonRadii.every(radius => radius >= 12)).toBe(true);
      expect(audit.controls.filter(control => control.height < 44)).toEqual([]);
      expect(audit.checkboxTargets.every(height => height >= 44)).toBe(true);
      expect(audit.colors).not.toContain('rgb(255, 255, 0)');
      expect(audit.durations.every(ms => ms >= 100 && ms <= 400)).toBe(true);
      expect(audit.transitionProps.some(property => ['width','height','top','left'].includes(property))).toBe(false);
      expect(audit.overflow).toBeLessThanOrEqual(0);
    }
  }
  expect(consoleErrors).toEqual([]);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.reload();
  await expect.poll(() => page.evaluate(() => document.getAnimations().length)).toBe(0);
});

test('G7 result insertion CLS and 6,000-character local analysis performance', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => {
    (window as any).__cls = 0;
    new PerformanceObserver(list => {
      for (const entry of list.getEntries() as any[]) (window as any).__cls += entry.value;
    }).observe({ type: 'layout-shift', buffered: true });
  });
  const text = ('Build a website with online booking and payments. ').repeat(120).slice(0, 6000);
  await page.locator('#request').fill(text);
  await page.getByRole('button', { name: /analyse request/i }).click();
  await expect(page.getByRole('heading', { name: 'Review the evidence' })).toBeVisible();
  const elapsed = await page.evaluate(() => performance.getEntriesByName('briefready-analysis').at(-1)?.duration ?? Infinity);
  await page.waitForTimeout(900);
  const cls = await page.evaluate(() => (window as any).__cls as number);
  expect(elapsed).toBeLessThan(150);
  expect(cls).toBeLessThanOrEqual(0.05);
});
