/** Small numerical toolkit shared by every engine. No rendering or UI code here. */

/** Seedable RNG (mulberry32): makes measurement statistics reproducible in tests. */
export function rng(seed = (Math.random() * 2 ** 32) >>> 0) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export type Deriv = (t: number, y: Float64Array, out: Float64Array) => void;

/** Classic 4th-order Runge-Kutta with preallocated work arrays. */
export class RK4 {
  private k1; private k2; private k3; private k4; private tmp;
  constructor(private n: number) {
    this.k1 = new Float64Array(n); this.k2 = new Float64Array(n);
    this.k3 = new Float64Array(n); this.k4 = new Float64Array(n); this.tmp = new Float64Array(n);
  }
  step(f: Deriv, t: number, y: Float64Array, h: number) {
    const { k1, k2, k3, k4, tmp, n } = this;
    f(t, y, k1);
    for (let i = 0; i < n; i++) tmp[i] = y[i] + 0.5 * h * k1[i];
    f(t + 0.5 * h, tmp, k2);
    for (let i = 0; i < n; i++) tmp[i] = y[i] + 0.5 * h * k2[i];
    f(t + 0.5 * h, tmp, k3);
    for (let i = 0; i < n; i++) tmp[i] = y[i] + h * k3[i];
    f(t + h, tmp, k4);
    for (let i = 0; i < n; i++) y[i] += (h / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]);
  }
}

/** In-place radix-2 complex FFT with precomputed twiddles. */
export class FFT {
  private cos; private sin; private rev;
  constructor(public n: number) {
    if (n & (n - 1)) throw new Error('FFT size must be a power of two');
    this.cos = new Float64Array(n / 2); this.sin = new Float64Array(n / 2);
    for (let i = 0; i < n / 2; i++) { this.cos[i] = Math.cos((2 * Math.PI * i) / n); this.sin[i] = Math.sin((2 * Math.PI * i) / n); }
    this.rev = new Uint32Array(n);
    const bits = Math.log2(n);
    for (let i = 0; i < n; i++) { let r = 0; for (let b = 0; b < bits; b++) r |= ((i >> b) & 1) << (bits - 1 - b); this.rev[i] = r; }
  }
  /** sign = -1: forward (e^{-ikx}); sign = +1: inverse, scaled by 1/n. */
  run(re: Float64Array, im: Float64Array, sign: 1 | -1) {
    const { n, rev, cos, sin } = this;
    for (let i = 0; i < n; i++) {
      const j = rev[i];
      if (j > i) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; }
    }
    for (let size = 2; size <= n; size <<= 1) {
      const half = size >> 1, st = n / size;
      for (let i = 0; i < n; i += size) {
        for (let j = 0, k = 0; j < half; j++, k += st) {
          const wr = cos[k], wi = sign * sin[k], a = i + j, b = a + half;
          const xr = re[b] * wr - im[b] * wi, xi = re[b] * wi + im[b] * wr;
          re[b] = re[a] - xr; im[b] = im[a] - xi; re[a] += xr; im[a] += xi;
        }
      }
    }
    if (sign === 1) { const s = 1 / n; for (let i = 0; i < n; i++) { re[i] *= s; im[i] *= s; } }
  }
}

/** Lowest `count` eigenpairs of a symmetric tridiagonal matrix (Sturm bisection + inverse iteration). */
export function tridiagEig(d: Float64Array, off: number, count: number) {
  const n = d.length, e2 = off * off;
  let lo = Infinity, hi = -Infinity;
  for (let i = 0; i < n; i++) { lo = Math.min(lo, d[i] - 2 * Math.abs(off)); hi = Math.max(hi, d[i] + 2 * Math.abs(off)); }
  const below = (x: number) => {
    let c = 0, q = d[0] - x; if (q < 0) c++;
    for (let i = 1; i < n; i++) { q = d[i] - x - e2 / (Math.abs(q) < 1e-300 ? 1e-300 : q); if (q < 0) c++; }
    return c;
  };
  const values: number[] = [], vectors: Float64Array[] = [];
  for (let m = 0; m < count; m++) {
    let a = lo, b = hi;
    for (let it = 0; it < 90; it++) { const mid = 0.5 * (a + b); if (below(mid) > m) b = mid; else a = mid; }
    const E = 0.5 * (a + b), shift = E + 1e-10 * (1 + Math.abs(E));
    let v = new Float64Array(n); for (let i = 0; i < n; i++) v[i] = 1 + 0.37 * Math.sin(i * 1.7 + m);
    const c = new Float64Array(n);
    for (let it = 0; it < 4; it++) {
      for (let q = 0; q < m; q++) { let s = 0; for (let i = 0; i < n; i++) s += v[i] * vectors[q][i]; for (let i = 0; i < n; i++) v[i] -= s * vectors[q][i]; }
      let den = d[0] - shift; if (Math.abs(den) < 1e-14) den = 1e-14;
      c[0] = off / den; v[0] /= den;
      for (let i = 1; i < n; i++) { den = d[i] - shift - off * c[i - 1]; if (Math.abs(den) < 1e-14) den = 1e-14; c[i] = off / den; v[i] = (v[i] - off * v[i - 1]) / den; }
      for (let i = n - 2; i >= 0; i--) v[i] -= c[i] * v[i + 1];
      let s = 0; for (let i = 0; i < n; i++) s += v[i] * v[i]; s = 1 / Math.sqrt(s);
      for (let i = 0; i < n; i++) v[i] *= s;
    }
    let mx = 0; for (let i = 0; i < n; i++) mx = Math.max(mx, Math.abs(v[i]));
    for (let i = 0; i < n; i++) if (Math.abs(v[i]) > 0.2 * mx) { if (v[i] < 0) for (let j = 0; j < n; j++) v[j] = -v[j]; break; }
    values.push(E); vectors.push(v);
  }
  return { values, vectors };
}

/** Inverse-CDF sampler for a tabulated, non-normalised density on a uniform grid. */
export class Sampler {
  private cdf: Float64Array;
  constructor(density: ArrayLike<number>, private x0: number, private dx: number) {
    this.cdf = new Float64Array(density.length); let s = 0;
    for (let i = 0; i < density.length; i++) { s += density[i]; this.cdf[i] = s; }
  }
  draw(r: () => number) {
    const c = this.cdf, u = r() * c[c.length - 1]; let a = 0, b = c.length - 1;
    while (a < b) { const m = (a + b) >> 1; if (c[m] < u) a = m + 1; else b = m; }
    return this.x0 + (a + r() - 0.5) * this.dx;
  }
}

export class Histogram {
  counts: Float64Array; total = 0;
  constructor(public lo: number, public hi: number, public bins: number) { this.counts = new Float64Array(bins); }
  add(x: number) { const i = Math.floor(((x - this.lo) / (this.hi - this.lo)) * this.bins); if (i >= 0 && i < this.bins) this.counts[i]++; this.total++; }
  clear() { this.counts.fill(0); this.total = 0; }
  /** Probability density estimate. */
  density() { const w = (this.hi - this.lo) / this.bins, n = Math.max(1, this.total); return Array.from(this.counts, (c) => c / n / w); }
  centers() { const w = (this.hi - this.lo) / this.bins; return Array.from({ length: this.bins }, (_, i) => this.lo + (i + 0.5) * w); }
}
