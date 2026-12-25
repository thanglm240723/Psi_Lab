// Drives the UI: every preset, action, layer and view of every experiment, plus timeline, dragging and shortcuts.
import { chromium } from 'playwright-core';
import { readdirSync } from 'node:fs';
const base = process.argv[2], ids = readdirSync('src/experiments', { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name).filter((d) => !process.argv[3] || process.argv[3].split(',').includes(d));
const b = await chromium.launch({ executablePath: process.env.CHROME || '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const ctx = await b.newContext({ viewport: { width: 1200, height: 700 } }); await ctx.addInitScript(() => localStorage.setItem('psilab', JSON.stringify({ lang: 'vi', quality: 'low' })));
let bad = 0; const fail = (m) => { bad++; console.log('FAIL', m); };
const p = await ctx.newPage(); let cur = ''; p.on('pageerror', (e) => fail(cur + ' ' + e.message)); p.on('console', (m) => { if (m.type() === 'error') fail(cur + ' ' + m.text().slice(0, 200)); });
const st = () => p.evaluate(() => ({ t: psilab.sim?.t, last: { ...psilab.last }, playing: psilab.playing, cursor: psilab.cursor, n: psilab.hist.t.length, p: { ...psilab.p } }));
await p.goto(base + '#' + ids[0]);
for (const id of ids) {
  cur = id; await p.evaluate((h) => { location.hash = h; }, id); await p.waitForFunction(() => psilab.sim && psilab.sim.t > 0, null, { timeout: 20000 }).catch(() => fail(id + ' never started'));
  const sec = p.locator('[role=tabpanel] section'), presets = sec.nth(0).locator('button'), np = await presets.count();
  for (let i = 0; i < np; i++) { cur = `${id} preset ${i}`; await presets.nth(i).click(); await p.waitForTimeout(350); const s = await st(); for (const [k, v] of Object.entries(s.last)) if (v === Infinity || v === -Infinity) fail(`${cur} ${k}=${v}`); if (!(s.t > 0)) fail(cur + ' time not advancing'); if (s.last.norm !== undefined && Math.abs(s.last.norm - 1) > 2e-3) fail(cur + ' norm ' + s.last.norm); }
  await presets.nth(0).click();
  const acts = p.locator('[role=tabpanel] section').nth(1).locator('button'); if (await p.getByRole('heading', { name: 'Thao tác' }).count()) for (let i = 0; i < await acts.count(); i++) { cur = `${id} action ${i}`; await acts.nth(i).click(); await p.waitForTimeout(200); }
  for (const x of await p.locator('.free button').all()) { cur = id + ' layer'; await x.click(); await p.waitForTimeout(60); await x.click(); }
  for (const x of await p.locator('header [role=group] button').all()) { cur = id + ' view'; await x.click(); await p.waitForTimeout(120); }
  if (await p.getByRole('tab', { name: 'Cách tính' }).count()) { cur = id + ' working'; await p.getByRole('tab', { name: 'Cách tính' }).click(); for (const x of await p.locator('[role=tabpanel] [role=group] button').all()) { await x.click(); await p.waitForTimeout(200); if (await p.locator('.katex-error').count()) fail(cur + ' katex'); if (/NaN|Infinity|undefined/.test(await p.locator('[role=tabpanel]').innerText())) fail(cur + ' bad number'); } }
  await p.getByRole('tab', { name: 'Tham số' }).click(); // a flat view opens the working tab
  // every slider to both ends
  for (const x of await p.locator('[role=tabpanel] input[type=range]').all()) { cur = id + ' slider ' + (await x.getAttribute('id')); for (const e of ['max', 'min']) { const v = await x.getAttribute(e); await x.evaluate((el, v) => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, v); el.dispatchEvent(new Event('input', { bubbles: true })); }, v); await p.waitForTimeout(70); const s = await st(); if (!s.t && s.t !== 0) fail(cur + ' NaN time'); } }
  cur = id + ' timeline'; await presets.nth(0).click(); await p.waitForTimeout(900); const a = await st();
  await p.locator('#timeline').evaluate((el) => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, '0.4'); el.dispatchEvent(new Event('input', { bubbles: true })); }); await p.waitForTimeout(80); const c = await st(); if (c.playing || !(c.t < a.t) || c.cursor < 0) fail(`${cur} seek ${a.t} -> ${c.t}`);
  await p.keyboard.press('.'); const d = await st(); if (d.cursor !== -1) fail(cur + ' step after seek'); await p.locator('h1').click(); await p.keyboard.press('Space'); await p.waitForTimeout(250); const e = await st(); if (!e.playing || !(e.t > c.t)) fail(`${cur} resume ${c.t} -> ${e.t}`);
  for (const n of [...(await p.getByRole('tab', { name: 'Cách tính' }).count() ? ['Cách tính'] : []), 'Bài học', 'So sánh', 'Tham số']) { cur = id + ' tab ' + n; await p.getByRole('tab', { name: n }).click(); await p.waitForTimeout(60); if (await p.locator('.katex-error').count()) fail(cur + ' katex'); }
  console.log('ok', id, np, 'presets');
}
console.log(bad ? bad + ' failures' : 'all interactions passed'); await b.close(); process.exit(bad ? 1 : 0);
