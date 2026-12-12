import { chromium, firefox } from 'playwright';
import { mkdir } from 'node:fs/promises';

const browserName = process.argv[2] || 'chromium';
const browser = await (browserName === 'firefox' ? firefox : chromium).launch({ headless: true });
const gym = 'hi, need a simple site for my gym with online booking, payments, member login and an admin panel. I’ll send the logo and photos. Need it before 20 December. Budget around 15000 rs';
const widths = [1280, 768, 390, 320];
const states = [
  ['brief', 'Project brief'],
  ['checklist', 'Checklist'],
  ['questions', 'Client questions'],
];
for (const theme of ['light', 'dark']) {
  for (const width of widths) {
    const context = await browser.newContext({ viewport: { width, height: 1000 }, deviceScaleFactor: 1 });
    await context.addInitScript(value => localStorage.setItem('briefready-theme', value), theme);
    const page = await context.newPage();
    await page.goto('http://127.0.0.1:4188/');
    await page.locator('.localnote').waitFor();
    const dir = `screenshots/after/${browserName}`;
    await mkdir(dir, { recursive: true });
    const stem = `${theme}-${width}`;
    await page.screenshot({ path: `${dir}/${stem}-empty.png`, fullPage: true, animations: 'disabled' });
    await page.locator('#request').fill(gym);
    await page.getByRole('button', { name: /analyse request/i }).click();
    await page.getByRole('heading', { name: 'Review the evidence' }).waitFor();
    await page.waitForTimeout(900);
    await page.screenshot({ path: `${dir}/${stem}-results.png`, fullPage: true, animations: 'disabled' });
    for (const [slug, label] of states) {
      await page.getByRole('tab', { name: label }).click();
      await page.waitForTimeout(250);
      await page.screenshot({ path: `${dir}/${stem}-${slug}.png`, fullPage: true, animations: 'disabled' });
    }
    await context.close();
    process.stdout.write(`${browserName} ${theme} ${width}: 5 screenshots\n`);
  }
}
await browser.close();
