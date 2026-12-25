// Opens every experiment in headless Chromium, records console errors and readouts, saves screenshots.
// usage: node scripts/shoot.mjs <baseUrl> <outDir> [ids|all] [WxH] [seconds] [lang]
import { chromium } from 'playwright-core';
import { readdirSync } from 'node:fs';
const [, , base, out, ids = 'all', size = '1440x860', secs = '9', lang = 'vi'] = process.argv, [w, h] = size.split('x').map(Number);
const all = readdirSync('src/experiments', { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name);
const b = await chromium.launch({ executablePath: process.env.CHROME || '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const ctx = await b.newContext({ viewport: { width: w, height: h }, hasTouch: w < 800, isMobile: w < 800 });
await ctx.addInitScript((l) => localStorage.setItem('psilab', JSON.stringify({ lang: l, quality: 'high' })), lang);
for (const id of ids === 'all' ? all : ids.split(',')) {
  const p = await ctx.newPage(), err = []; p.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !/GPU stall|GL Driver|Clock: This module/.test(m.text())) err.push(m.text().slice(0, 400)); }); p.on('pageerror', (e) => err.push('PAGE ' + e.message));
  await p.goto(base + (id === 'home' ? '' : '#' + id)); await p.waitForTimeout(+secs * 1000);
  const r = await p.evaluate(() => { const l = window.psilab; return l?.sim ? { t: +l.sim.t.toFixed(3), lag: l.lag, last: Object.fromEntries(Object.entries(l.last).map(([k, v]) => [k, +(+v).toPrecision(4)])) } : l?.error; });
  await p.screenshot({ path: `${out}/${id}.png` }); console.log(id, JSON.stringify(r)); [...new Set(err)].slice(0, 5).forEach((e) => console.log('   !', e)); await p.close();
}
await b.close();
