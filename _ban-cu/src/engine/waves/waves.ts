import { Sim, type P } from '../../core/types';
export const TANK = 10;
/** Point sources on a surface; the field is the exact sum of circular waves with a causal wavefront. */
export class Ripple extends Sim {
  dt = 1 / 240; src: { x: number; z: number }[] = []; probe = { x: 6, z: 2 }; ph = 0; /** Radius already covered by the wavefront; the sources have been running for a while at t = 0. */ reach = 12;
  constructor(p: P) { super(p); this.place(); }
  place() { const n = this.p.count; this.src = Array.from({ length: n }, (_, i) => ({ x: this.p.count === 1 ? 0 : -4, z: (i - (n - 1) / 2) * this.p.sep })); this.version++; }
  onParam(k: string) { if (k === 'count' || k === 'sep') this.place(); }
  get v() { return this.p.lam * this.p.f; }
  step() { this.ph = (this.ph + 2 * Math.PI * this.p.f * this.dt) % (2 * Math.PI); this.reach = Math.min(60, this.reach + this.v * this.dt); this.t += this.dt; }
  each(x: number, z: number, i: number) { const s = this.src[i], r = Math.hypot(x - s.x, z - s.z); if (r > this.reach) return 0; const k = (2 * Math.PI) / this.p.lam; return (this.p.A * Math.sin(this.ph - k * r + (i % 2 ? (this.p.dphi * Math.PI) / 180 : 0)) * Math.exp(-this.p.damp * r)) / Math.sqrt(1 + r); }
  field(x: number, z: number) { let s = 0; for (let i = 0; i < this.src.length; i++) s += this.each(x, z, i); return s; }
  amp(x: number, z: number) { const k = (2 * Math.PI) / this.p.lam; let a = 0, b = 0; this.src.forEach((s, i) => { const r = Math.hypot(x - s.x, z - s.z), w = (this.p.A * Math.exp(-this.p.damp * r)) / Math.sqrt(1 + r), h = -k * r + (i % 2 ? (this.p.dphi * Math.PI) / 180 : 0); a += w * Math.cos(h); b += w * Math.sin(h); }); return Math.hypot(a, b); }
  read() { const { x, z } = this.probe, r = this.src.map((s) => Math.hypot(x - s.x, z - s.z)), d = r.length > 1 ? Math.abs(r[0] - r[1]) : 0; return { y: this.field(x, z), y1: this.each(x, z, 0), y2: this.src[1] ? this.each(x, z, 1) : 0, amp: this.amp(x, z), path: d, order: d / this.p.lam, v: this.v, T: 1 / this.p.f, k: (2 * Math.PI) / this.p.lam }; }
  save() { return { t: this.t, ph: this.ph, r: this.reach, s: this.src.map((q) => ({ ...q })), p: { ...this.probe } }; }
  load(s: any) { this.t = s.t; this.ph = s.ph; this.reach = s.r; if (s.s.length === this.src.length) this.src = s.s.map((q: any) => ({ ...q })); this.probe = { ...s.p }; }
}

export const NS = 401;
/** Stretched string: leapfrog wave equation at Courant number 1 (exact for the lossless string). */
export class StringWave extends Sim {
  u = new Float64Array(NS); o = new Float64Array(NS); private n = new Float64Array(NS); Lx = 2; ph = 0; env = new Float64Array(NS); held = -1;
  constructor(p: P) { super(p); this.shape(); }
  get c() { return Math.sqrt(this.p.T / this.p.mu); }
  get dt() { return this.Lx / (NS - 1) / this.c; } set dt(_) {}
  x(i: number) { return (i / (NS - 1)) * this.Lx; }
  shape() {
    const { mode, A, n } = this.p, g = (x: number, c: number) => A * Math.exp(-(((x - c) / 0.07) ** 2)); this.u.fill(0); this.o.fill(0); const h = this.Lx / (NS - 1);
    for (let i = 1; i < NS - 1; i++) { const x = this.x(i);
      if (mode === 'pluck') { const a = 0.25 * this.Lx; this.u[i] = this.o[i] = A * (x < a ? x / a : (this.Lx - x) / (this.Lx - a)); }
      if (mode === 'mode') { this.u[i] = this.o[i] = A * Math.sin((n * Math.PI * x) / this.Lx); this.o[i] *= Math.cos((n * Math.PI * h) / this.Lx); }
      if (mode === 'pulse') { this.u[i] = g(x, 0.4); this.o[i] = g(x, 0.4 - h); }
      if (mode === 'cross') { const s = this.p.inv ? -1 : 1; this.u[i] = g(x, 0.4) + s * g(x, 1.6); this.o[i] = g(x, 0.4 - h) + s * g(x, 1.6 + h); } }
    this.env.fill(0);
  }
  step() {
    const { u, o, n } = this, { damp, mode, f, A, end } = this.p, h = this.dt, g = damp * h * 0.5; this.t += h; if (this.held >= 0) return;
    for (let i = 1; i < NS - 1; i++) n[i] = (u[i + 1] + u[i - 1] - (1 - g) * o[i]) / (1 + g);
    if (mode === 'drive') { this.ph = (this.ph + 2 * Math.PI * f * h) % (2 * Math.PI); n[0] = A * 0.12 * Math.sin(this.ph); } else n[0] = 0;
    n[NS - 1] = end === 'free' ? (2 * u[NS - 2] - (1 - g) * o[NS - 1]) / (1 + g) : end === 'absorb' ? u[NS - 2] : 0;
    this.o = u; this.u = n; this.n = o; const d = 1 - 0.8 * h; for (let i = 0; i < NS; i++) this.env[i] = Math.max(Math.abs(this.u[i]), this.env[i] * d);
  }
  pluckAt(x: number, y: number) { const a = Math.min(1.9, Math.max(0.1, x)); for (let i = 0; i < NS; i++) { const X = this.x(i); this.u[i] = this.o[i] = y * (X < a ? X / a : this.p.end === 'free' ? 1 : (this.Lx - X) / (this.Lx - a)); } this.env.fill(0); }
  /** d'Alembert split of the current state into right- and left-moving parts. */
  split() { const r = new Float64Array(NS), l = new Float64Array(NS), dx = this.Lx / (NS - 1); let F = this.u[0] / 2, G = this.u[0] / 2; for (let i = 0; i < NS; i++) { if (i) { const ut = (((this.u[i] + this.u[i - 1]) - (this.o[i] + this.o[i - 1])) / 2 / this.dt) / this.c, ux = (this.u[i] - this.u[i - 1]) / dx; F += ((ux - ut) / 2) * dx; G += ((ux + ut) / 2) * dx; } r[i] = F; l[i] = G; } return { r, l }; }
  energy() { const dx = this.Lx / (NS - 1); let K = 0, U = 0; for (let i = 0; i < NS; i++) { const w = i === 0 || i === NS - 1 ? 0.5 : 1; K += w * 0.5 * this.p.mu * ((this.u[i] - this.o[i]) / this.dt) ** 2 * dx; if (i) U += 0.5 * this.p.T * (((this.u[i] - this.u[i - 1]) * (this.o[i] - this.o[i - 1])) / dx); } return { K, U, E: K + U }; }
  read() { const f1 = (this.p.end === 'free' ? 0.5 : 1) * (this.c / (2 * this.Lx)); let m = 0; for (const e of this.env) m = Math.max(m, e); return { mid: this.u[(NS - 1) / 2], q: this.u[(NS - 1) / 4], c: this.c, f1, ratio: this.p.f / f1, amp: m, lam: this.p.mode === 'mode' ? (2 * this.Lx) / this.p.n : this.c / this.p.f, ...this.energy() }; }
  onParam(k: string) { if (k === 'end') this.env.fill(0); if (k === 'T' || k === 'mu') this.env.fill(0); }
  save() { return { t: this.t, u: this.u.slice(), o: this.o.slice(), e: this.env.slice(), ph: this.ph }; }
  load(s: any) { this.t = s.t; this.u = s.u.slice(); this.o = s.o.slice(); this.env = s.e.slice(); this.ph = s.ph; }
}
