import { FFT, Sampler, rng } from '../math/num';

/** eV, nm, fs with the electron mass. */
export const HBAR = 0.6582119569; // eV fs
export const H2M = 0.0380998212; // hbar^2 / 2 m_e in eV nm^2

/** 1D time-dependent Schrodinger equation, Strang split-operator FFT (2nd order in dt, unitary). */
export class TDSE1D {
  dx: number; x0: number; re: Float64Array; im: Float64Array; V: Float64Array; k: Float64Array; fft: FFT;
  absorbedL = 0; absorbedR = 0;
  private cv: Float64Array; private sv: Float64Array; private ck: Float64Array; private sk: Float64Array; private mask: Float64Array | null = null;
  private wr: Float64Array; private wi: Float64Array;
  constructor(public N: number, public Lx: number, public dt: number, public mass = 1) {
    this.dx = Lx / N; this.x0 = -Lx / 2; this.fft = new FFT(N);
    const f = () => new Float64Array(N);
    this.re = f(); this.im = f(); this.V = f(); this.k = f(); this.cv = f(); this.sv = f(); this.ck = f(); this.sk = f(); this.wr = f(); this.wi = f();
    for (let j = 0; j < N; j++) this.k[j] = ((2 * Math.PI) / Lx) * (j < N / 2 ? j : j - N);
    this.setMass(mass); this.setV(() => 0);
  }
  get h2m() { return H2M / this.mass; }
  x(i: number) { return this.x0 + i * this.dx; }
  setMass(m: number) { this.mass = m; for (let j = 0; j < this.N; j++) { const a = (-this.h2m * this.k[j] ** 2 * this.dt) / HBAR; this.ck[j] = Math.cos(a); this.sk[j] = Math.sin(a); } }
  setV(V: (x: number) => number) { for (let i = 0; i < this.N; i++) this.setVi(i, V(this.x(i))); }
  private setVi(i: number, v: number) { this.V[i] = v; const a = (-v * this.dt) / (2 * HBAR); this.cv[i] = Math.cos(a); this.sv[i] = Math.sin(a); }
  /** Smooth absorbing layer of the given width (nm) at both ends. */
  absorb(width: number) { this.mask = new Float64Array(this.N); for (let i = 0; i < this.N; i++) { const d = Math.min(i, this.N - 1 - i) * this.dx; this.mask[i] = d < width ? Math.exp(-0.9 * this.dt * (1 - d / width) ** 2) : 1; } }
  gaussian(xc: number, sigma: number, k0: number) { for (let i = 0; i < this.N; i++) { const x = this.x(i) - xc, a = Math.exp(-(x * x) / (4 * sigma * sigma)); this.re[i] = a * Math.cos(k0 * x); this.im[i] = a * Math.sin(k0 * x); } this.normalise(); this.absorbedL = this.absorbedR = 0; }
  normalise() { const s = 1 / Math.sqrt(this.norm()); for (let i = 0; i < this.N; i++) { this.re[i] *= s; this.im[i] *= s; } }
  norm() { let s = 0; for (let i = 0; i < this.N; i++) s += this.re[i] ** 2 + this.im[i] ** 2; return s * this.dx; }
  private half() { const { re, im, cv, sv, N } = this; for (let i = 0; i < N; i++) { const a = re[i], b = im[i]; re[i] = a * cv[i] - b * sv[i]; im[i] = a * sv[i] + b * cv[i]; } }
  step() {
    const { re, im, ck, sk, N } = this;
    this.half(); this.fft.run(re, im, -1);
    for (let i = 0; i < N; i++) { const a = re[i], b = im[i]; re[i] = a * ck[i] - b * sk[i]; im[i] = a * sk[i] + b * ck[i]; }
    this.fft.run(re, im, 1); this.half();
    if (this.mask) { const m = this.mask; let l = 0, r = 0; for (let i = 0; i < N; i++) if (m[i] < 1) { const p = (re[i] ** 2 + im[i] ** 2) * (1 - m[i] ** 2); if (i < N / 2) l += p; else r += p; re[i] *= m[i]; im[i] *= m[i]; } this.absorbedL += l * this.dx; this.absorbedR += r * this.dx; }
  }
  density(out = new Float64Array(this.N)) { for (let i = 0; i < this.N; i++) out[i] = this.re[i] ** 2 + this.im[i] ** 2; return out; }
  /** |phi(k)|^2 ordered from -kmax to +kmax, normalised over k (1/nm). */
  momentum() {
    const { N, wr, wi } = this; wr.set(this.re); wi.set(this.im); this.fft.run(wr, wi, -1);
    const out = new Float64Array(N), s = (this.dx * this.dx) / (2 * Math.PI); for (let j = 0; j < N; j++) out[(j + N / 2) % N] = (wr[j] ** 2 + wi[j] ** 2) * s; return out;
  }
  kAt(j: number) { return ((2 * Math.PI) / this.Lx) * (j - this.N / 2); }
  stats() {
    let n = 0, x = 0, x2 = 0, u = 0; for (let i = 0; i < this.N; i++) { const p = this.re[i] ** 2 + this.im[i] ** 2, X = this.x(i); n += p; x += p * X; x2 += p * X * X; u += p * this.V[i]; }
    x /= n; x2 /= n; u /= n; const f = this.momentum(); let m = 0, k = 0, k2 = 0; for (let j = 0; j < this.N; j++) { const K = this.kAt(j); m += f[j]; k += f[j] * K; k2 += f[j] * K * K; } k /= m; k2 /= m;
    return { norm: n * this.dx, x, dx: Math.sqrt(Math.max(0, x2 - x * x)), k, dk: Math.sqrt(Math.max(0, k2 - k * k)), T: this.h2m * k2, V: u, E: this.h2m * k2 + u };
  }
  prob(a: number, b: number) { let s = 0; for (let i = 0; i < this.N; i++) { const X = this.x(i); if (X >= a && X < b) s += this.re[i] ** 2 + this.im[i] ** 2; } return s * this.dx; }
  sampleX(r = Math.random) { return new Sampler(this.density(), this.x0, this.dx).draw(r); }
  sampleK(r = Math.random) { return new Sampler(this.momentum(), this.kAt(0), (2 * Math.PI) / this.Lx).draw(r); }
  save() { return { re: Float32Array.from(this.re), im: Float32Array.from(this.im), l: this.absorbedL, r: this.absorbedR }; }
  load(s: any) { this.re.set(s.re); this.im.set(s.im); this.absorbedL = s.l; this.absorbedR = s.r; }
}
export { rng };

/** Exact transmission through an arbitrary potential, integrating the stationary equation slice by slice. */
export function transmission(E: number, V: ArrayLike<number>, dx: number, h2m = H2M) {
  const n = V.length, VL = V[0], VR = V[n - 1]; if (E <= VL || E <= VR) return 0;
  const kL = Math.sqrt((E - VL) / h2m), kR = Math.sqrt((E - VR) / h2m);
  let a = 1, b = 0, c = 0, d = kR; // psi = a+ib, psi' = c+id at the right edge
  for (let i = n - 1; i >= 0; i--) {
    const q = (E - V[i]) / h2m; let C: number, S: number, D: number;
    if (Math.abs(q) < 1e-9) { C = 1; S = dx; D = 0; }
    else if (q > 0) { const k = Math.sqrt(q); C = Math.cos(k * dx); S = Math.sin(k * dx) / k; D = -k * Math.sin(k * dx); }
    else { const k = Math.sqrt(-q); C = Math.cosh(k * dx); S = Math.sinh(k * dx) / k; D = k * Math.sinh(k * dx); }
    const a1 = C * a - S * c, b1 = C * b - S * d, c1 = -D * a + C * c, d1 = -D * b + C * d; a = a1; b = b1; c = c1; d = d1;
  }
  const Ar = (a + d / kL) / 2, Ai = (b - c / kL) / 2; return kR / kL / (Ar * Ar + Ai * Ai);
}
