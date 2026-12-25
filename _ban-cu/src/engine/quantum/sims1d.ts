import { Sim, type P } from '../../core/types';
import { Histogram, Sampler, tridiagEig } from '../math/num';
import { H2M, HBAR, TDSE1D, transmission } from './tdse1d';

const kOf = (E: number, m = 1) => Math.sqrt(Math.max(0, E) * (m / H2M));

/** Shared behaviour: wraps the 1D solver, position measurement and ensemble statistics. */
abstract class PacketSim extends Sim {
  dt = 0.05; q!: TDSE1D; hist!: Histogram; lastX = NaN; measured = 0; readCache: any = null; cacheT = -1;
  step() { this.q.step(); this.t += this.dt; }
  stats() { if (this.cacheT !== this.t || !this.readCache) { this.readCache = this.q.stats(); this.cacheT = this.t; } return this.readCache; }
  /** One real measurement: samples x from |psi|^2 and collapses the state to detector resolution. */
  measure(res = 0.6) { const x = this.q.sampleX(), k = this.stats().k; this.lastX = x; this.measured++; this.q.gaussian(x, res, k); this.readCache = null; return x; }
  /** n identically prepared copies are measured at this instant; the displayed state is untouched. */
  ensemble(n: number) { const s = new Sampler(this.q.density(), this.q.x0, this.q.dx); this.hist.clear(); for (let i = 0; i < n; i++) this.hist.add(s.draw(Math.random)); this.version++; }
  save() { return { t: this.t, q: this.q.save(), lx: this.lastX }; }
  load(s: any) { this.t = s.t; this.q.load(s.q); this.lastX = s.lx; this.readCache = null; }
}

export class Tunnel extends PacketSim {
  c0 = 0; Tplane = 0; Tpacket = 0; TofE: { x: number[]; y: number[] } = { x: [], y: [] };
  constructor(p: P) {
    super(p); this.q = new TDSE1D(2048, 90, this.dt); this.q.absorb(9); this.hist = new Histogram(-45, 45, 90); this.setPot();
    this.q.gaussian(-16 - p.sig, p.sig, kOf(p.E)); this.theory();
  }
  pot(x: number) {
    const { V0, w, kind, gap } = this.p, box = (c: number, W: number) => Math.min(1, Math.max(0, (W / 2 - Math.abs(x - c)) / this.q.dx + 0.5));
    if (kind === 'double') return V0 * Math.min(1, box(-(gap + w) / 2, w) + box((gap + w) / 2, w));
    if (kind === 'gauss') return V0 * Math.exp((-4 * Math.LN2 * x * x) / (w * w));
    if (kind === 'step') return V0 * Math.min(1, Math.max(0, x / this.q.dx + 0.5));
    return V0 * box(0, w);
  }
  setPot() { this.q.setV((x) => this.pot(x)); }
  half() { const { w, kind, gap } = this.p; return kind === 'double' ? gap / 2 + w : kind === 'gauss' ? w : kind === 'step' ? 0 : w / 2; }
  slice() { const h = this.half() + 0.6, a = Math.floor((-h - this.q.x0) / this.q.dx), b = Math.ceil((h - this.q.x0) / this.q.dx); return this.q.V.slice(a, b + 1); }
  theory() {
    const V = this.slice(), { E, V0, sig } = this.p; this.Tplane = transmission(E, V, this.q.dx);
    const k0 = kOf(E), sk = 1 / (2 * sig); let s = 0, n = 0; for (let i = -40; i <= 40; i++) { const k = k0 + (i / 10) * sk; if (k <= 0) continue; const w = Math.exp(-((k - k0) ** 2) / (2 * sk * sk)); s += w * transmission(H2M * k * k, V, this.q.dx); n += w; } this.Tpacket = s / n;
    const x: number[] = [], y: number[] = [], top = Math.max(2 * V0, 1.6 * E, 0.4); for (let i = 1; i <= 240; i++) { x.push((top * i) / 240); y.push(transmission((top * i) / 240, V, this.q.dx)); } this.TofE = { x, y };
  }
  onParam() { this.setPot(); this.theory(); this.readCache = null; }
  read() {
    const s = this.stats(), h = this.half(), R = this.q.prob(-1e9, -h) + this.q.absorbedL, T = this.q.prob(h, 1e9) + this.q.absorbedR, B = this.q.prob(-h, h);
    return { T, R, B, Tth: this.Tpacket, Tpl: this.Tplane, sum: T + R + B, x: s.x, dx: s.dx, Ek: s.T, Ev: s.V, E: s.E, kappa: this.p.V0 > this.p.E ? Math.sqrt((this.p.V0 - this.p.E) / H2M) : 0, lam: (2 * Math.PI) / kOf(this.p.E) };
  }
}

export class Packet extends PacketSim {
  constructor(p: P) {
    super(p); this.q = new TDSE1D(1024, 60, this.dt, p.mass); this.hist = new Histogram(-30, 30, 100); this.setPot(); if (p.pot !== 'harm') this.q.absorb(5);
    this.q.gaussian(p.xc, p.sig, kOf(p.E, p.mass) * (p.dir === 'left' ? -1 : 1));
  }
  setPot() { const { pot, V } = this.p; this.q.setV((x) => pot === 'harm' ? V * (x / 10) ** 2 : pot === 'step' ? V * 0.5 * (1 + Math.tanh((x - 4) / 0.15)) : pot === 'ramp' ? (V * (x + 30)) / 30 : pot === 'well' ? (Math.abs(x) < 4 ? -V : 0) : 0); }
  mean() { const s = this.stats(); return { x: s.x, dx: s.dx, vg: (2 * this.q.h2m * s.k) / HBAR }; }
  onParam(k: string) { if (k === 'V') this.setPot(); if (k === 'mass') this.q.setMass(this.p.mass); this.readCache = null; }
  read() {
    const s = this.stats(), vg = (2 * this.q.h2m * s.k) / HBAR, s0 = this.p.sig;
    return { x: s.x, dx: s.dx, k: s.k, dk: s.dk, hup: s.dx * s.dk, vg, vp: vg / 2, T: s.T, V: s.V, E: s.E, norm: s.norm + this.q.absorbedL + this.q.absorbedR, th: s0 * Math.sqrt(1 + ((this.q.h2m * this.t) / HBAR / (s0 * s0)) ** 2), lam: Math.abs((2 * Math.PI) / (s.k || 1e-9)) };
  }
}

export class Heisenberg extends PacketSim {
  hk = new Histogram(-6, 6, 96); private pc: Float64Array | null = null; private pt = -1;
  /** |phi(p)|^2, cached per time step. */
  phi() { if (this.pt !== this.t || !this.pc) { this.pc = this.q.momentum(); this.pt = this.t; } return this.pc; }
  constructor(p: P) {
    super(p); this.q = new TDSE1D(2048, 80, this.dt); this.hist = new Histogram(-20, 20, 100); const q = this.q, { shape, sig } = p;
    if (shape === 'gauss') q.gaussian(0, sig, 0);
    else { for (let i = 0; i < q.N; i++) { const x = q.x(i); q.re[i] = shape === 'box' ? 1 / (1 + Math.exp((Math.abs(x) - sig * Math.sqrt(3)) / 0.06)) : Math.exp(-((x - 2.5 * sig) ** 2) / (4 * (0.4 * sig) ** 2)) + Math.exp(-((x + 2.5 * sig) ** 2) / (4 * (0.4 * sig) ** 2)); q.im[i] = 0; } q.normalise(); }
    const k = p.k0; for (let i = 0; i < q.N; i++) { const c = Math.cos(k * q.x(i)), s = Math.sin(k * q.x(i)), a = q.re[i]; q.re[i] = a * c; q.im[i] = a * s; }
  }
  ensemble(n: number) { super.ensemble(n); const s = new Sampler(this.q.momentum(), this.q.kAt(0), (2 * Math.PI) / this.q.Lx); this.hk.clear(); for (let i = 0; i < n; i++) this.hk.add(s.draw(Math.random)); }
  read() {
    const s = this.stats(); const sd = (h: Histogram) => { if (!h.total) return NaN; const c = h.centers(); let n = 0, a = 0, b = 0; h.counts.forEach((v, i) => { n += v; a += v * c[i]; b += v * c[i] ** 2; }); a /= n; return Math.sqrt(b / n - a * a); };
    return { dx: s.dx, dp: s.dk, prod: s.dx * s.dk, min: 0.5, x: s.x, k: s.k, sx: sd(this.hist), sp: sd(this.hk), norm: s.norm };
  }
}

/** Bound states of a 1D well: finite-difference Hamiltonian diagonalised, superpositions evolved exactly by phases. */
export class Wells extends Sim {
  dt = 0.01; N = 600; Lbox = 1; dx = 1; x0 = 0; V = new Float64Array(0); E: number[] = []; phi: Float64Array[] = []; re = new Float64Array(600); im = new Float64Array(600); c: { a: number; ph: number }[] = []; hist!: Histogram; eHist: number[] = []; lastE = -1; lastX = NaN; te = 0;
  constructor(p: P) { super(p); this.solve(); }
  solve() {
    const { kind, w, V0 } = this.p, N = this.N, pad = kind === 'inf' ? 0 : kind === 'harm' ? 1.2 * w : w; this.Lbox = w + 2 * pad; this.dx = this.Lbox / (N + 1); this.x0 = -this.Lbox / 2 + this.dx;
    this.V = new Float64Array(N); const om = V0 / (w / 2) ** 2;
    for (let i = 0; i < N; i++) { const x = this.x0 + i * this.dx; this.V[i] = kind === 'inf' ? 0 : kind === 'harm' ? om * x * x : kind === 'double' ? (Math.abs(x) > w / 2 ? V0 : Math.abs(x) < w * 0.07 ? V0 * 0.6 : 0) : Math.abs(x) > w / 2 ? V0 : 0; }
    const c = H2M / this.dx ** 2, d = Float64Array.from(this.V, (v) => v + 2 * c), r = tridiagEig(d, -c, 8);
    const keep = kind === 'finite' || kind === 'double' ? r.values.filter((e) => e < V0).length : 8; this.E = r.values.slice(0, Math.max(1, keep)); this.phi = r.vectors.slice(0, this.E.length).map((v) => v.map((q) => q / Math.sqrt(this.dx)));
    this.hist = new Histogram(-this.Lbox / 2, this.Lbox / 2, 60); this.eHist = this.E.map(() => 0); this.weights(); this.version++;
  }
  weights() {
    const p = this.p, n = this.E.length; this.c = this.E.map(() => ({ a: 0, ph: 0 }));
    if (p.n !== undefined) this.c[Math.min(p.n, n) - 1].a = 1; else [p.c1, p.c2, p.c3, p.c4].forEach((a, i) => { if (i < n) this.c[i] = { a, ph: i === 1 ? (p.phase * Math.PI) / 180 : 0 }; });
    let s = 0; this.c.forEach((q) => (s += q.a * q.a)); if (s < 1e-12) { this.c[0].a = 1; s = 1; } this.c.forEach((q) => (q.a /= Math.sqrt(s))); this.lastE = -1; this.te = 0; this.psi();
  }
  onParam(k: string) { if (k === 'w' || k === 'V0' || k === 'kind') this.solve(); else this.weights(); }
  psi() { this.re.fill(0); this.im.fill(0); this.c.forEach((q, n) => { if (!q.a) return; const th = q.ph - (this.E[n] * this.te) / HBAR, a = q.a * Math.cos(th), b = q.a * Math.sin(th), f = this.phi[n]; for (let i = 0; i < this.N; i++) { this.re[i] += a * f[i]; this.im[i] += b * f[i]; } }); }
  step() { this.t += this.dt; this.te += this.dt; }
  flush() { this.psi(); }
  density() { return Float64Array.from(this.re, (a, i) => a * a + this.im[i] ** 2); }
  ensemble(n: number) { const s = new Sampler(this.density(), this.x0, this.dx); this.hist.clear(); for (let i = 0; i < n; i++) this.hist.add(s.draw(Math.random)); this.version++; }
  private pick() { let u = Math.random(), i = 0; for (; i < this.c.length - 1; i++) { u -= this.c[i].a ** 2; if (u < 0) break; } return i; }
  /** Energy measurement: outcome E_n with probability |c_n|^2, state collapses to that eigenstate. */
  measureE() { const n = this.pick(); this.lastE = n; this.c = this.c.map((q, i) => ({ a: i === n ? 1 : 0, ph: q.ph })); this.te = 0; this.psi(); }
  ensembleE(n: number) { this.eHist = this.E.map(() => 0); for (let i = 0; i < n; i++) this.eHist[this.pick()]++; this.version++; }
  read() {
    this.psi(); let n = 0, x = 0, x2 = 0; for (let i = 0; i < this.N; i++) { const q = this.re[i] ** 2 + this.im[i] ** 2, X = this.x0 + i * this.dx; n += q; x += q * X; x2 += q * X * X; } n *= this.dx; x *= this.dx; x2 *= this.dx;
    let k2 = 0; for (let i = 1; i < this.N; i++) k2 += (this.re[i] - this.re[i - 1]) ** 2 + (this.im[i] - this.im[i - 1]) ** 2; k2 /= this.dx;
    const E = this.c.reduce((s, q, i) => s + q.a ** 2 * this.E[i], 0), E2 = this.c.reduce((s, q, i) => s + q.a ** 2 * this.E[i] ** 2, 0), act = this.c.map((q, i) => [q.a, i]).filter((q) => q[0] > 0.01), T = act.length > 1 ? (2 * Math.PI * HBAR) / (this.E[act[1][1]] - this.E[act[0][1]]) : NaN, half = this.p.w / 2;
    let out = 0; for (let i = 0; i < this.N; i++) if (Math.abs(this.x0 + i * this.dx) > half) out += (this.re[i] ** 2 + this.im[i] ** 2) * this.dx;
    const m = this.c.reduce((s, q, i) => (q.a > this.c[s].a ? i : s), 0), ph = ((((-this.E[m] * this.te) / HBAR) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
    return { norm: n, x, dx: Math.sqrt(Math.max(0, x2 - x * x)), dk: Math.sqrt(k2), E, dE: Math.sqrt(Math.max(0, E2 - E * E)), T, out: out * 100, n: this.E.length, phase: (ph * 180) / Math.PI, lam: (HBAR * 2 * Math.PI * 299.792458) / (this.E[1] - this.E[0] || NaN) };
  }
  save() { return { t: this.t, te: this.te, c: this.c.map((q) => ({ ...q })), l: this.lastE }; }
  load(s: any) { this.t = s.t; this.te = s.te; this.c = s.c.map((q: any) => ({ ...q })); this.lastE = s.l; this.psi(); }
}
