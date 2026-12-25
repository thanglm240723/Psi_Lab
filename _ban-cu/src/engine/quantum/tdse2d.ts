import { FFT } from '../math/num';
import { H2M, HBAR } from './tdse1d';
export interface Conf { L: number; dt: number; kind: string; E: number; sig: number; V0: number; slit: number; sep: number; ang: number }
export const N2 = 128;

/** 2D time-dependent Schrodinger equation on a 128x128 grid, split-operator with row/column FFTs. */
export class TDSE2D {
  N = N2; re = new Float64Array(N2 * N2); im = new Float64Array(N2 * N2); V = new Float64Array(N2 * N2); dx: number; t = 0; absorbed = 0; right = 0;
  private fft = new FFT(N2); private a = new Float64Array(N2); private b = new Float64Array(N2);
  private cv = new Float64Array(N2 * N2); private sv = new Float64Array(N2 * N2); private ck = new Float64Array(N2); private sk = new Float64Array(N2); private mask = new Float64Array(N2);
  constructor(public c: Conf) {
    const N = this.N; this.dx = c.L / N;
    for (let i = 0; i < N; i++) { const k = ((2 * Math.PI) / c.L) * (i < N / 2 ? i : i - N), p = (-H2M * k * k * c.dt) / HBAR; this.ck[i] = Math.cos(p); this.sk[i] = Math.sin(p); const d = Math.min(i, N - 1 - i) / (N * 0.1); this.mask[i] = c.kind !== 'harm' && d < 1 ? Math.exp(-1.6 * c.dt * (1 - d) ** 2) : 1; }
    this.setV(c); this.launch(c.kind === 'harm' ? [-0.2 * c.L, 0] : [-0.27 * c.L, 0], c.ang);
  }
  x(i: number) { return (i - this.N / 2) * this.dx; }
  setV(c: Conf) {
    this.c = c; const N = this.N;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = this.x(i), y = this.x(j), wall = Math.abs(x) < 0.55 * 0.8; let v = 0;
      if (c.kind === 'double' && wall && !(Math.abs(Math.abs(y) - c.sep / 2) < c.slit / 2)) v = c.V0;
      if (c.kind === 'single' && wall && Math.abs(y) > c.slit / 2) v = c.V0;
      if (c.kind === 'barrier' && wall) v = c.V0;
      if (c.kind === 'disc' && x * x + y * y < (c.slit * 1.2) ** 2) v = c.V0;
      if (c.kind === 'harm') v = c.V0 * 4 * ((x * x + y * y) / (c.L / 2) ** 2);
      const n = j * N + i, p = (-v * c.dt) / (2 * HBAR); this.V[n] = v; this.cv[n] = Math.cos(p); this.sv[n] = Math.sin(p); }
  }
  /** Add or replace with a Gaussian packet centred at (x,y) moving at angle ang (degrees). */
  launch([x0, y0]: [number, number], ang: number, res = this.c.sig, k = Math.sqrt(this.c.E / H2M)) {
    const N = this.N, a = (ang * Math.PI) / 180, kx = k * Math.cos(a), ky = k * Math.sin(a); let s = 0;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = this.x(i) - x0, y = this.x(j) - y0, g = Math.exp(-(x * x + y * y) / (4 * res * res)), n = j * N + i; this.re[n] = g * Math.cos(kx * x + ky * y); this.im[n] = g * Math.sin(kx * x + ky * y); s += g * g; }
    s = 1 / Math.sqrt(s * this.dx ** 2); for (let n = 0; n < N * N; n++) { this.re[n] *= s; this.im[n] *= s; } this.absorbed = this.right = 0;
  }
  private half() { const { re, im, cv, sv } = this; for (let n = 0; n < re.length; n++) { const a = re[n], b = im[n]; re[n] = a * cv[n] - b * sv[n]; im[n] = a * sv[n] + b * cv[n]; } }
  private axis(st: number, line: number) {
    const { N, a, b, re, im, ck, sk, fft } = this;
    for (let j = 0; j < N; j++) { const o = j * line; for (let i = 0, n = o; i < N; i++, n += st) { a[i] = re[n]; b[i] = im[n]; }
      fft.run(a, b, -1); for (let i = 0; i < N; i++) { const x = a[i], y = b[i]; a[i] = x * ck[i] - y * sk[i]; b[i] = x * sk[i] + y * ck[i]; } fft.run(a, b, 1);
      for (let i = 0, n = o; i < N; i++, n += st) { re[n] = a[i]; im[n] = b[i]; } }
  }
  step() {
    this.half(); this.axis(1, this.N); this.axis(this.N, 1); this.half(); const { N, mask, re, im } = this; let s = 0, r = 0;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const m = mask[i] * mask[j]; if (m === 1) continue; const n = j * N + i, p = (re[n] ** 2 + im[n] ** 2) * (1 - m * m); s += p; if (i > N / 2) r += p; re[n] *= m; im[n] *= m; }
    this.absorbed += s * this.dx ** 2; this.right += r * this.dx ** 2; this.t += this.c.dt;
  }
  stats() {
    const { N, re, im, V } = this, d2 = this.dx ** 2; let n = 0, x = 0, y = 0, r = 0, u = 0, k = 0, r2 = 0;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const q = j * N + i, p = re[q] ** 2 + im[q] ** 2, X = this.x(i), Y = this.x(j); n += p; x += p * X; y += p * Y; r2 += p * (X * X + Y * Y); if (X > 0.45) r += p; u += p * V[q]; if (i + 1 < N) k += (re[q + 1] - re[q]) ** 2 + (im[q + 1] - im[q]) ** 2; if (j + 1 < N) k += (re[q + N] - re[q]) ** 2 + (im[q + N] - im[q]) ** 2; }
    return { norm: n * d2 + this.absorbed, inside: n * d2, x: x / n, y: y / n, spread: Math.sqrt(Math.max(0, r2 / n - (x / n) ** 2 - (y / n) ** 2)), right: r * d2 + this.right, V: u / n, T: (H2M * k) / d2 / n };
  }
}
