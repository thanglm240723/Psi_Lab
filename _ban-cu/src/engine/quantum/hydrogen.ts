import { Sim, type P } from '../../core/types';
import { Histogram, Sampler } from '../math/num';

const fact = (n: number): number => (n < 2 ? 1 : n * fact(n - 1));
/** Radial function R_nl(r), r in Bohr radii, nuclear charge Z. */
export function radial(n: number, l: number, Z: number, r: number) {
  const rho = (2 * Z * r) / n, a = 2 * l + 1, q = n - l - 1; let L0 = 1, L1 = 1 + a - rho, L = q === 0 ? 1 : L1;
  for (let k = 2; k <= q; k++) { L = ((2 * k - 1 + a - rho) * L1 - (k - 1 + a) * L0) / k; L0 = L1; L1 = L; }
  return Math.sqrt(((2 * Z) / n) ** 3 * (fact(q) / (2 * n * fact(n + l)))) * Math.exp(-rho / 2) * rho ** l * L;
}
/** Theta part of the spherical harmonic, normalised over sin(theta) d theta. */
export function polar(l: number, m: number, c: number) {
  m = Math.abs(m); let pmm = 1; const s = Math.sqrt(Math.max(0, 1 - c * c)); for (let i = 1; i <= m; i++) pmm *= (2 * i - 1) * s;
  let p = pmm; if (l > m) { let a = pmm, b = c * (2 * m + 1) * pmm; p = b; for (let k = m + 2; k <= l; k++) { p = ((2 * k - 1) * c * b - (k + m - 1) * a) / (k - m); a = b; b = p; } }
  return Math.sqrt(((2 * l + 1) / 2) * (fact(l - m) / fact(l + m))) * p;
}
/** Real azimuthal function: cos(m phi) for m>=0, sin(|m| phi) for m<0. */
export const azim = (m: number, f: number) => (m === 0 ? 1 / Math.sqrt(2 * Math.PI) : (m > 0 ? Math.cos(m * f) : Math.sin(-m * f)) / Math.sqrt(Math.PI));
export const MAXP = 60000;

/** Each point is one independent position measurement on an identically prepared atom, never a trajectory. */
export class Hydrogen extends Sim {
  dt = 1 / 60; pos = new Float32Array(MAXP * 3); sign = new Float32Array(MAXP); n = 0; acc = 0; hist!: Histogram; rmax = 1; private sr!: Sampler; private sc!: Sampler; private sf!: Sampler; rProb: { x: Float64Array; y: Float64Array } = { x: new Float64Array(0), y: new Float64Array(0) }; sumR = 0; pmax = 1; /** Radius holding 99.5% of the probability: sets the display scale only. */ rview = 1;
  constructor(p: P) { super(p); this.solve(); }
  get q() { const n = this.p.n, l = Math.min(this.p.l, n - 1), m = Math.max(-l, Math.min(l, this.p.m)); return { n, l, m, Z: this.p.Z }; }
  solve() {
    const { n, l, m, Z } = this.q; this.rmax = (n * (3.1 * n + 5)) / Z; const N = 1500, dr = this.rmax / N, x = new Float64Array(N), y = new Float64Array(N);
    for (let i = 0; i < N; i++) { x[i] = (i + 0.5) * dr; y[i] = (radial(n, l, Z, x[i]) * x[i]) ** 2; } this.rProb = { x, y }; this.pmax = y.reduce((a, b) => Math.max(a, b), 0); let q = 0, i = 0; const tot = y.reduce((a, b) => a + b, 0); while (i < N - 1 && q < 0.995 * tot) q += y[i++]; this.rview = x[i]; this.sr = new Sampler(y, dr / 2, dr);
    const M = 800; this.sc = new Sampler(Float64Array.from({ length: M }, (_, i) => polar(l, m, -1 + (2 * (i + 0.5)) / M) ** 2), -1 + 1 / M, 2 / M);
    this.sf = new Sampler(Float64Array.from({ length: M }, (_, i) => azim(m, (2 * Math.PI * (i + 0.5)) / M) ** 2), Math.PI / M, (2 * Math.PI) / M); this.hist = new Histogram(0, this.rmax, 80); this.n = 0; this.acc = 0; this.sumR = 0; this.version++;
  }
  onParam(k: string) { if (k !== 'rate') this.solve(); }
  sample() { const { n, l, m, Z } = this.q, r = Math.abs(this.sr.draw(Math.random)), c = Math.max(-1, Math.min(1, this.sc.draw(Math.random))), f = this.sf.draw(Math.random), s = Math.sqrt(1 - c * c), i = this.n % MAXP; this.pos[3 * i] = r * s * Math.cos(f); this.pos[3 * i + 1] = r * c; this.pos[3 * i + 2] = r * s * Math.sin(f); this.sign[i] = Math.sign(radial(n, l, Z, r) * polar(l, m, c) * azim(m, f)) || 1; this.hist.add(r); this.sumR += r; this.n++; }
  fire(k: number) { for (let i = 0; i < k; i++) this.sample(); }
  step() { this.t += this.dt; this.acc += this.p.rate * this.dt; const k = Math.floor(this.acc); this.acc -= k; if (this.n < MAXP) this.fire(Math.min(k, MAXP - this.n)); }
  read() { const { n, l, m, Z } = this.q; return { n: this.n, E: (-13.605693 * Z * Z) / (n * n), Lang: Math.sqrt(l * (l + 1)), Lzq: m, rth: (3 * n * n - l * (l + 1)) / (2 * Z), rmc: this.n ? this.sumR / this.n : NaN, nr: n - l - 1, na: l }; }
  save() { return { t: this.t, n: this.n, acc: this.acc, s: this.sumR, h: this.hist.counts.slice() }; }
  load(s: any) { this.t = s.t; this.n = s.n; this.acc = s.acc; this.sumR = s.s; this.hist.counts.set(s.h); this.hist.total = s.n; }
}
