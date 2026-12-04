// End-to-end check: plays all events through the UI, resolving Inbox tasks, and fails on console errors.
// Usage: npm run build && npx vite preview --port 4173 & npm run check
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright'); // pre-installed globally

const BASE = process.env.BASE ?? 'http://localhost:4173/';
const OUT = process.env.OUT ?? 'screenshots';
const errors = [];
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
page.on('pageerror', (e) => errors.push(e.message));

await page.goto(BASE + '#/');
await page.screenshot({ path: `${OUT}/home.png` });
await page.goto(BASE + '#/lead');
await page.getByRole('button', { name: 'Speed' }).count();
await page.getByRole('radio', { name: '4×' }).click();

let resolved = 0;
for (let i = 0; i < 80; i++) {
  const txt = await page.locator('text=/Event \\d+\\/\\d+/').innerText();
  const [cur, total] = txt.match(/(\d+)\/(\d+)/).slice(1).map(Number);
  if (cur >= total) break;
  if (await page.locator('[aria-label="1 task waiting"]').count()) {
    await page.getByRole('link', { name: /Inbox/ }).first().click();
    const btn = page.locator('main button.btn-primary');
    await btn.first().waitFor({ timeout: 3000 }).catch(() => {});
    if (!(await btn.count())) continue;
    const kind = await page.locator('main h1').innerText();
    if (/concession/i.test(kind)) await page.screenshot({ path: `${OUT}/inbox-concession.png` });
    await btn.first().click();
    resolved++;
    await page.getByRole('link', { name: 'Lead 360' }).click();
  } else {
    const play = page.getByRole('button', { name: 'Play', exact: true });
    if (await play.count()) await play.click();
    await page.waitForTimeout(400);
  }
}
const final = await page.locator('text=/Event \\d+\\/\\d+/').innerText();
await page.screenshot({ path: `${OUT}/lead-done.png` });
await page.goto(BASE + '#/autonomy');
await page.getByRole('button', { name: 'Simulate a bad send' }).click();
await page.getByRole('button', { name: 'Simulate a bad send' }).click();
await page.screenshot({ path: `${OUT}/autonomy.png` });
for (const m of ['forecast', 'territory', 'salescomp', 'blockers', 'onboarding', 'coaching', 'mobile']) {
  await page.goto(BASE + '#/' + m);
  await page.waitForTimeout(250);
  await page.screenshot({ path: `${OUT}/${m}.png` });
}
await page.goto(BASE + '#/salescomp');
const demoRow = page.locator('tr', { hasText: 'Menon Agro Traders' }).first();
const rowText = await demoRow.innerText();
if (!/6,750/.test(rowText) || !/Approved/.test(rowText)) errors.push('SalesComp demo line wrong: ' + rowText.replace(/\s+/g, ' '));
await page.goto(BASE + '#/notes');
await page.screenshot({ path: `${OUT}/notes.png` });
await browser.close();
console.log(`final: ${final}; tasks resolved: ${resolved}; console errors: ${errors.length}`);
errors.forEach((e) => console.log('  ERR', e));
process.exit(errors.length || !/24\/24/.test(final) ? 1 : 0);
