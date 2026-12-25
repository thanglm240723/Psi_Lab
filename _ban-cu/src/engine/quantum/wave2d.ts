import { Sim, type P } from '../../core/types';
import { Histogram, Sampler } from '../math/num';
import { N2 } from './tdse2d';
import W from './wave2d.worker?worker&inline';

/** Main-thread proxy. The solver runs in a Web Worker; this object holds the latest frame it returned. */
export class Wave2D extends Sim {
  dt = 0.04; L = 24; re = new Float32Array(N2 * N2); im = new Float32Array(N2 * N2); s: any = { norm: 1, inside: 1, x: 0, y: 0, spread: 0, right: 0, V: 0, T: 0 };
  frame = 0; hits: { x: number; y: number }[] = []; hist = new Histogram(-9, 9, 45); private w: Worker; private pending = 0; private busy = true; private gen = 1; ab = 0; rt = 0; onReady?: () => void; ready: Promise<void>;
  constructor(p: P) {
    super(p); this.w = new W(); let ok: () => void; this.ready = new Promise((r) => (ok = r));
    this.w.onmessage = (e) => { const m = e.data; if (m.gen !== this.gen) return; this.busy = false; this.re = m.re; this.im = m.im; this.s = m.s; this.t = m.t; this.ab = m.ab; this.rt = m.rt; this.frame++; ok(); };
    this.w.postMessage({ op: 'init', gen: this.gen, c: this.conf() });
  }
  conf() { const { kind, E, sig, V0, slit, sep, ang } = this.p; return { L: this.L, dt: this.dt, kind, E, sig, V0, slit, sep, ang }; }
  step() { this.pending++; }
  flush() { if (this.busy || !this.pending) return; this.busy = true; this.w.postMessage({ op: 'step', gen: this.gen, n: Math.min(24, this.pending) }); this.pending = 0; }
  onParam() { this.w.postMessage({ op: 'pot', gen: this.gen, c: this.conf() }); }
  launch(x: number, y: number, ang = 0, res = this.p.sig, k?: number) { this.w.postMessage({ op: 'launch', gen: this.gen, at: [x, y], ang, res, k }); }
  density() { return Float64Array.from(this.re, (a, i) => a * a + this.im[i] ** 2); }
  private xy(i: number) { return { x: ((i % N2) + Math.random() - 0.5 - N2 / 2) * (this.L / N2), y: (Math.floor(i / N2) + Math.random() - 0.5 - N2 / 2) * (this.L / N2) }; }
  measure() { const i = Math.round(new Sampler(this.density(), 0, 1).draw(Math.random)); const h = this.xy(Math.max(0, Math.min(N2 * N2 - 1, i))); this.hits = [...this.hits, h].slice(-3000); this.launch(h.x, h.y, 0, 0.7, 0); }
  ensemble(n: number) { const s = new Sampler(this.density(), 0, 1); this.hits = []; this.hist.clear(); for (let k = 0; k < n; k++) { const h = this.xy(Math.max(0, Math.min(N2 * N2 - 1, Math.round(s.draw(Math.random))))); this.hits.push(h); if (h.x > 0.6 || this.p.kind === 'free' || this.p.kind === 'harm') this.hist.add(h.y); } this.version++; }
  read() { const s = this.s; return { ...s, E: s.T + s.V, left: Math.max(0, s.norm - s.right) }; }
  save() { return { t: this.t, re: this.re.slice(), im: this.im.slice(), s: this.s, ab: this.ab, rt: this.rt }; }
  load(q: any) { this.t = q.t; this.re = q.re; this.im = q.im; this.s = q.s; this.frame++; this.pending = 0; this.w.postMessage({ op: 'load', gen: this.gen, re: q.re, im: q.im, t: q.t, ab: q.ab, rt: q.rt }); }
  dispose() { this.w.terminate(); }
}
