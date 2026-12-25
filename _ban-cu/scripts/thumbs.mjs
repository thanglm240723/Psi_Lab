// Gallery pictures are real frames of the running experiments. usage: node scripts/thumbs.mjs <baseUrl>
import { chromium } from 'playwright-core';
const base = process.argv[2], only = process.argv[3]?.split(',');
/** id: [seconds, params, view index, action method, args, zoom] */
const J = { newton: [2.2, { setup: 'push', F: 20, m2: 4 }, 0, null, null, 0.5], gravity: [7, { sys: 'inner' }, 0, null, null, 0.75], 'double-pendulum': [6, {}, 0, null, null, 0.85], 'double-slit': [2, {}, 0, 'fire', [5000], 0.95], tunneling: [5.6, { w: 0.6 }, 3, null, null, 0.8], 'wave-packet': [4, {}, 0, null, null, 0.62], projectile: [3.4, { k: 0.01, h0: 3 }, 0, null, null, 0.85], collisions: [1.5, { setup: 'break', v1: 5, e: 0.95 }, 0, null, null, 0.8], pendulum: [2.1, {}, 0, null, null, 0.75], spring: [1.33, {}, 0, null, null, 0.8], rotation: [2.4, {}, 0, null, null, 0.75], 'three-body': [5, {}, 0, null, null, 0.75], 'wave-2d': [8.5, {}, 0, null, null, 0.8], well: [3, { n: 3 }, 0, null, null, 0.9], superposition: [3, { c1: 0.6, c2: 1, c3: 0.9, c4: 0.5 }, 3, null, null, 0.85], heisenberg: [1, { shape: 'two', sig: 1 }, 0, null, null, 0.8], orbital: [1, { n: 4, l: 3, m: 2, rate: 1 }, 0, 'fire', [45000], 0.85], photoelectric: [5, { U: 1 }, 0, null, null, 0.85], interference: [3, {}, 0, null, null, 0.72], 'standing-wave': [6, {}, 0, null, null, 0.78] };
const b = await chromium.launch({ executablePath: process.env.CHROME || '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const ctx = await b.newContext({ viewport: { width: 960, height: 600 } }); await ctx.addInitScript(() => localStorage.setItem('psilab', JSON.stringify({ quality: 'high' })));
for (const [id, [secs, prm, view, act, args, zoom]] of Object.entries(J)) {
  if (only && !only.includes(id)) continue; const p = await ctx.newPage(); await p.goto(base + '#' + id); await p.waitForFunction(() => psilab.sim);
  if (view) await p.locator('header [role=group] button').nth(view).evaluate((e) => e.click());
  await p.addStyleTag({ content: '.lab{display:none!important}.tag3d{display:none}' }); await p.waitForFunction(() => psilab.camera);
  await p.evaluate(([prm, act, args, z]) => { psilab.camera.position.multiplyScalar(z); psilab.rebuild({ ...psilab.p, ...prm }, false); psilab.play(true); if (act) psilab.sim[act](...args); }, [prm, act, args, zoom]);
  await p.waitForFunction((s) => psilab.sim && psilab.sim.t >= s * psilab.def.rate, secs, { timeout: 90000 }); await p.waitForTimeout(400);
  await p.screenshot({ path: `src/assets/thumbs/${id}.jpg`, type: 'jpeg', quality: 78 }); await p.close(); console.log(id);
}
await b.close();
