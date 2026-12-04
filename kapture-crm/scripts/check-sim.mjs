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

const seen = new Set();
async function handleDialog() {
  const dialog = page.locator('[role="dialog"][aria-modal="true"]');
  if (await dialog.count()) {
    const title = await dialog.getAttribute('aria-label');
    if (/Handoff/.test(title) && !seen.has('handoff')) {
      seen.add('handoff');
      await page.getByRole('button', { name: 'Pause' }).click().catch(() => {});
      await dialog.getByLabel(/remove the owner/).check();
      if (!(await dialog.getByText('Blocked', { exact: true }).count())) errors.push('Handoff did not block when owner removed');
      await page.screenshot({ path: `${OUT}/handoff-blocked.png` });
      await dialog.getByLabel(/remove the owner/).uncheck();
    }
    if (/Commission/.test(title) && !seen.has('commission')) {
      seen.add('commission');
      if (!(await dialog.getByText('₹6,750').count())) errors.push('Commission overlay missing ₹6,750');
      await page.screenshot({ path: `${OUT}/commission.png` });
    }
    await dialog.getByRole('button', { name: 'Close', exact: true }).click();
    return true;
  }
  return false;
}

let resolved = 0;
for (let i = 0; i < 80; i++) {
  if (await handleDialog()) continue;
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
    await page.waitForTimeout(150);
    await handleDialog();
    await page.getByRole('link', { name: 'Lead 360' }).click();
  } else {
    const play = page.getByRole('button', { name: 'Play', exact: true });
    if (await play.count()) await play.click();
    await page.waitForTimeout(400);
  }
}
const final = await page.locator('text=/Event \\d+\\/\\d+/').innerText();
if (!seen.has('handoff') || !seen.has('commission')) errors.push('Overlays not seen: ' + [...seen].join(','));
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
// Branches
await page.getByRole('link', { name: 'Lead 360' }).click();
await page.getByRole('button', { name: 'Reset' }).click();
await page.getByRole('button', { name: /Break it/ }).click();
await page.getByRole('menuitem', { name: /Consent withdrawn/ }).click();
await page.getByRole('button', { name: 'Play', exact: true }).click();
await page.waitForFunction(() => /Event 13\/13/.test(document.body.innerText), null, { timeout: 15000 }).catch(() => errors.push('Consent branch did not finish at 13/13'));
if (!(await page.locator('main h1 + span', { hasText: 'Lost' }).count())) errors.push('Consent branch did not end Lost');
await page.screenshot({ path: `${OUT}/branch-consent.png` });
await page.goto(BASE + '#/workflows');
await page.waitForTimeout(900);
if (!(await page.getByText('Triggered').count())) errors.push('Workflow: consent exception not highlighted');
await page.screenshot({ path: `${OUT}/workflow-consent.png` });
await page.getByText('Send-gate', { exact: true }).click();
await page.getByText('Stage entry').waitFor({ timeout: 3000 }).catch(() => errors.push('Workflow: node panel did not open'));
await page.screenshot({ path: `${OUT}/workflow-panel.png` });
await page.getByRole('link', { name: 'Lead 360' }).click();
await page.getByRole('button', { name: /Break it/ }).click();
await page.getByRole('menuitem', { name: /Low-confidence/ }).click();
await page.getByRole('button', { name: 'Play', exact: true }).click();
await page.waitForTimeout(1500);
if (!(await page.locator('[aria-label="1 task waiting"]').count())) errors.push('Low-confidence did not create a task');
await page.goto(BASE + '#/inbox');
await page.locator('main h1', { hasText: /low-confidence/i }).waitFor({ timeout: 5000 }).catch(() => errors.push('Wrong low-confidence task'));
await page.screenshot({ path: `${OUT}/branch-lowconf.png` });
await page.goto(BASE + '#/notes');
await page.screenshot({ path: `${OUT}/notes.png` });
await browser.close();
console.log(`final: ${final}; tasks resolved: ${resolved}; console errors: ${errors.length}`);
errors.forEach((e) => console.log('  ERR', e));
process.exit(errors.length || !/24\/24/.test(final) ? 1 : 0);
