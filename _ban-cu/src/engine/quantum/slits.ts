import { Sim, type P } from '../../core/types';
import { Histogram, Sampler } from '../math/num';

export const MAX_SRC = 40, SCREEN = 24; // half-height of the screen, micrometres
/** Young's experiment by direct Huygens-Fresnel summation over the slit openings (micrometres).
 *  Single photons land one by one, each drawn from the computed intensity. */
export class Slits extends Sim {
  dt = 1 / 120; src: { y: number; s: number }[] = []; N = 721; y = new Float64Array(721); I = new Float64Array(721); I1 = new Float64Array(721); I2 = new Float64Array(721); sampler!: Sampler; hist = new Histogram(-SCREEN, SCREEN, 120); hits: Float32Array = new Float32Array(3 * 20000); n = 0; acc = 0; norm = 1; Imax = 1;
  constructor(p: P) { super(p); for (let i = 0; i < this.N; i++) this.y[i] = -SCREEN + (2 * SCREEN * i) / (this.N - 1); this.solve(); }
  open() { const o = this.p.open; return [o !== 'two' ? o === 'left' : true, o !== 'two' ? o === 'right' : true]; }
  solve() {
    const { lam, d, a, L, coh } = this.p, M = Math.min(MAX_SRC / 2, Math.max(4, Math.ceil(a / (lam / 3)))); this.src = [];
    this.open().forEach((on, s) => { if (on) for (let j = 0; j < M; j++) this.src.push({ y: (s ? 1 : -1) * (d / 2) + a * ((j + 0.5) / M - 0.5), s }); });
    const k = (2 * Math.PI) / lam; let sum = 0; this.Imax = 0;
    for (let i = 0; i < this.N; i++) {
      const A = [0, 0, 0, 0]; for (const q of this.src) { const dy = this.y[i] - q.y, r = Math.hypot(L, dy), w = (0.5 * (1 + L / r)) / Math.sqrt(r) / M; A[2 * q.s] += w * Math.cos(k * r); A[2 * q.s + 1] += w * Math.sin(k * r); }
      this.I1[i] = A[0] ** 2 + A[1] ** 2; this.I2[i] = A[2] ** 2 + A[3] ** 2; this.I[i] = this.I1[i] + this.I2[i] + 2 * coh * (A[0] * A[2] + A[1] * A[3]); sum += this.I[i]; this.Imax = Math.max(this.Imax, this.I[i]);
    }
    this.norm = 1 / (sum * (this.y[1] - this.y[0])); this.sampler = new Sampler(this.I, -SCREEN, this.y[1] - this.y[0]); this.clear(); this.version++;
  }
  clear() { this.hist.clear(); this.n = 0; this.acc = 0; }
  onParam(k: string) { if (k !== 'rate') this.solve(); }
  hit() { const y = this.sampler.draw(Math.random), i = (this.n % 20000) * 3; this.hits[i] = y; this.hits[i + 1] = Math.random() * 2 - 1; this.hits[i + 2] = this.t; this.n++; this.hist.add(y); }
  fire(n: number) { for (let i = 0; i < n; i++) this.hit(); }
  step() { this.t += this.dt; this.acc += this.p.rate * this.dt; while (this.acc >= 1) { this.acc--; this.hit(); } }
  /** Fringe visibility from the computed intensity around the axis. */
  visibility() { const { lam, d, L } = this.p, w = 0.75 * ((lam * L) / d); let a = 0, b = Infinity; for (let i = 0; i < this.N; i++) if (Math.abs(this.y[i]) < w) { a = Math.max(a, this.I[i]); b = Math.min(b, this.I[i]); } return (a - b) / (a + b); }
  chi2() { if (this.n < 300) return NaN; const c = this.hist.centers(), w = 0.4; let s = 0, m = 0; c.forEach((y, i) => { const j = ((y + SCREEN) / (2 * SCREEN)) * (this.N - 1), e = this.n * w * this.norm * ((this.I[Math.floor(j) - 1] + this.I[Math.floor(j)] + this.I[Math.ceil(j)] + this.I[Math.ceil(j) + 1]) / 4); if (e > 5) { s += (this.hist.counts[i] - e) ** 2 / e; m++; } }); return s / Math.max(1, m - 1); }
  read() { const { lam, d, a, L } = this.p; return { n: this.n, fringe: (lam * L) / d, vis: this.p.open === 'two' ? this.visibility() : 0, Eph: 1.239842 / lam, p: 1.239842 / lam, ve: 727.3895 / lam, env: (lam * L) / a, chi2: this.chi2(), F: (d * d) / (lam * L) }; }
  save() { return { t: this.t, n: this.n, h: this.hits.slice(0, Math.min(this.n, 20000) * 3), c: this.hist.counts.slice(), acc: this.acc }; }
  load(s: any) { this.t = s.t; this.n = s.n; this.hits.set(s.h); this.hist.counts.set(s.c); this.hist.total = s.n; this.acc = s.acc; }
}
