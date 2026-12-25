/// <reference lib="webworker" />
import { TDSE2D } from './tdse2d';
let q: TDSE2D | null = null, gen = 0;
const post = () => { if (!q) return; const re = Float32Array.from(q.re), im = Float32Array.from(q.im); (self as any).postMessage({ gen, t: q.t, re, im, s: q.stats(), ab: q.absorbed, rt: q.right }, [re.buffer, im.buffer]); };
self.onmessage = (e: MessageEvent) => {
  const m = e.data;
  if (m.op === 'init') { gen = m.gen; q = new TDSE2D(m.c); }
  if (!q || m.gen !== gen) return;
  if (m.op === 'step') { const t0 = performance.now(); for (let i = 0; i < m.n && performance.now() - t0 < 40; i++) q.step(); }
  if (m.op === 'pot') q.setV(m.c);
  if (m.op === 'launch') q.launch(m.at, m.ang, m.res, m.k);
  if (m.op === 'load') { q.re.set(m.re); q.im.set(m.im); q.t = m.t; q.absorbed = m.ab; q.right = m.rt; }
  post();
};
