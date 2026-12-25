import { Sim, type P } from '../../core/types';
import { RK4 } from '../math/num';

/** Base for small ODE systems: state vector y, RK4, automatic save/load. */
abstract class Ode extends Sim {
  y: Float64Array; rk: RK4; dt = 1 / 1000; E0 = 0;
  constructor(p: P, y: number[]) { super(p); this.y = Float64Array.from(y); this.rk = new RK4(y.length); }
  abstract f: (t: number, y: Float64Array, o: Float64Array) => void;
  step() { this.rk.step(this.f, this.t, this.y, this.dt); this.t += this.dt; }
  save(): any { return { t: this.t, y: this.y.slice(), E0: this.E0 }; }
  load(s: any) { this.t = s.t; this.y = s.y.slice(); this.E0 = s.E0; }
}

const D2R = Math.PI / 180;

/** Exact large-angle period through the arithmetic-geometric mean. */
export function pendulumPeriod(L: number, g: number, amp: number) {
  let a = 1, b = Math.cos(amp / 2); for (let i = 0; i < 30 && Math.abs(a - b) > 1e-15; i++) [a, b] = [(a + b) / 2, Math.sqrt(a * b)];
  return (2 * Math.PI * Math.sqrt(L / g)) / a;
}

/** Surface gravity, m/s^2. */
export const GRAVITY: Record<string, number> = { earth: 9.81, moon: 1.62, mars: 3.71, jupiter: 24.79 };
/** Drag coefficient of a sphere at the speeds seen here. */
export const CD = 0.47;

/** Rigid pendulum with quadratic air drag on the bob and dry friction at the pivot.
 *  p: L (m), m (kg), th0 (deg), place or g, r (bob radius, cm), rho (air density, kg/m^3), fr (friction torque, mN m). */
export class Pendulum extends Ode {
  private mE: number;
  held = false; lastCross = NaN; period = NaN; prev = 0; t0 = 0; th0: number;
  constructor(p: P) { super(p, [p.th0 * D2R, p.w0 ?? 0]); this.th0 = this.y[0]; this.mE = p.m; this.E0 = this.energy().E; this.prev = this.y[0]; }
  f = (_: number, y: Float64Array, o: Float64Array) => { const { L, m } = this.p; o[0] = y[1]; o[1] = (-this.g / L) * Math.sin(y[0]) - ((this.air() * L) / m) * Math.abs(y[1]) * y[1]; };
  get g(): number { return this.p.g ?? GRAVITY[this.p.place] ?? 9.81; }
  /** Air drag is air() * v^2. */
  private air() { const { rho = 0, r = 4 } = this.p; return 0.5 * rho * CD * Math.PI * (r / 100) ** 2; }
  /** Angular deceleration caused by the constant friction torque. */
  private dry() { const { fr = 0, m, L } = this.p; return fr / 1000 / (m * L * L); }
  /** Friction applied as an exact impulse on each side of the RK4 step, because its sign flips with the velocity. */
  private rub(h: number) { const d = this.dry() * h, w = this.y[1]; this.y[1] = Math.abs(w) <= d ? 0 : w - Math.sign(w) * d; }
  step() {
    if (this.held) { this.t += this.dt; return; }
    const d = this.dry(); if (d > 0) { if (Math.abs(this.y[1]) <= d * this.dt && Math.abs((this.g / this.p.L) * Math.sin(this.y[0])) <= d) { this.y[1] = 0; this.t += this.dt; return; } this.rub(this.dt / 2); }
    const a = this.y[0]; super.step(); const c = this.y[0]; if (d > 0) this.rub(this.dt / 2);
    if (a < 0 && c >= 0) { const tc = this.t - (this.dt * c) / (c - a); if (!isNaN(this.lastCross)) this.period = tc - this.lastCross; this.lastCross = tc; }
  }
  energy() { const { L, m } = this.p, g = this.g, [th, w] = this.y, K = 0.5 * m * (L * w) ** 2, U = m * g * L * (1 - Math.cos(th)); return { K, U, E: K + U }; }
  hold(th: number) { this.held = true; this.y[0] = th; this.y[1] = 0; }
  onParam(k: string) { if (k === 'm') { this.E0 *= this.p.m / this.mE; this.mE = this.p.m; } }
  /** Largest total drag this swing can meet, mN: used to scale the enlarged arrow. */
  maxDrag() { const { L, fr = 0 } = this.p; return this.air() * 2 * this.g * L * (1 - Math.cos(this.th0)) * 1000 + fr / L; }
  release() { this.held = false; this.th0 = this.y[0]; this.t0 = this.t; this.lastCross = NaN; this.period = NaN; this.E0 = this.energy().E; }
  read() {
    const { L, m, fr = 0 } = this.p, g = this.g, [th, w] = this.y, e = this.energy(), o = new Float64Array(2); this.f(0, this.y, o);
    const W = Math.sqrt(g / L), s = this.t - this.t0, d = this.dry(), still = w === 0 && Math.abs(o[1]) <= d, al = still ? 0 : o[1] - Math.sign(w) * d, Fair = this.air() * (L * w) ** 2 * 1000, Fc = Fair + (w === 0 ? 0 : fr / L);
    const amp = Math.acos(Math.max(-1, 1 - e.E / (m * g * L))) / D2R, Epc = this.E0 > 1e-12 ? (e.E / this.E0) * 100 : 0;
    return { th: th / D2R, small: (this.th0 * Math.cos(W * s)) / D2R, w, al, amp, Epc, Fair, Fc, ten: m * g * Math.cos(th) + m * L * w * w, T: this.period, Texact: pendulumPeriod(L, g, Math.abs(this.th0)), T0: 2 * Math.PI / W, v: L * w, ...e };
  }
  save() { return { ...super.save(), th0: this.th0, t0: this.t0, lc: this.lastCross, pe: this.period }; }
  load(s: any) { super.load(s); this.th0 = s.th0; this.t0 = s.t0; this.lastCross = s.lc; this.period = s.pe; }
}

/** Main double pendulum plus an ensemble of copies whose start differs by a tiny angle. */
export class DoublePendulum extends Sim {
  dt = 1 / 1000; ys: Float64Array[]; rk = new RK4(4); held = -1; E0 = 0; released = 0;
  constructor(p: P) { super(p); this.ys = []; this.seed([p.a1 * D2R, 0, p.a2 * D2R, 0]); }
  seed(y: number[]) {
    const n = 1 + Math.round(this.p.copies); this.ys = [];
    for (let i = 0; i < n; i++) { const c = Float64Array.from(y); c[0] += i * this.p.delta * D2R; this.ys.push(c); }
    this.E0 = this.energy().E; this.released = this.t;
  }
  f = (_: number, y: Float64Array, o: Float64Array) => {
    const { m1, m2, l1, l2, g, b } = this.p, [a, wa, c, wc] = y, d = a - c, s = Math.sin(d), k = Math.cos(d), den = 2 * m1 + m2 - m2 * Math.cos(2 * d);
    o[0] = wa; o[2] = wc;
    o[1] = (-g * (2 * m1 + m2) * Math.sin(a) - m2 * g * Math.sin(a - 2 * c) - 2 * s * m2 * (wc * wc * l2 + wa * wa * l1 * k)) / (l1 * den) - b * wa;
    o[3] = (2 * s * (wa * wa * l1 * (m1 + m2) + g * (m1 + m2) * Math.cos(a) + wc * wc * l2 * m2 * k)) / (l2 * den) - b * wc;
  };
  step() { this.t += this.dt; if (this.held >= 0) return; for (const y of this.ys) this.rk.step(this.f, this.t, y, this.dt); }
  pos(y: Float64Array) { const { l1, l2 } = this.p, x1 = l1 * Math.sin(y[0]), y1 = -l1 * Math.cos(y[0]); return [x1, y1, x1 + l2 * Math.sin(y[2]), y1 - l2 * Math.cos(y[2])]; }
  vel(y: Float64Array) { const { l1, l2 } = this.p, u = l1 * y[1] * Math.cos(y[0]), v = l1 * y[1] * Math.sin(y[0]); return [u, v, u + l2 * y[3] * Math.cos(y[2]), v + l2 * y[3] * Math.sin(y[2])]; }
  energy() {
    const { m1, m2, g, l1, l2 } = this.p, q = this.pos(this.ys[0]), v = this.vel(this.ys[0]);
    const K = 0.5 * m1 * (v[0] ** 2 + v[1] ** 2) + 0.5 * m2 * (v[2] ** 2 + v[3] ** 2), U = m1 * g * (q[1] + l1) + m2 * g * (q[3] + l1 + l2); return { K, U, E: K + U };
  }
  hold(i: number, x: number, y: number) {
    this.held = i; const Y = this.ys[0], q = this.pos(Y);
    if (i === 0) Y[0] = Math.atan2(x, -y); else Y[2] = Math.atan2(x - q[0], -(y - q[1]));
    Y[1] = Y[3] = 0; this.seed(Array.from(Y));
  }
  release() { this.held = -1; this.seed(Array.from(this.ys[0])); }
  onParam(k: string) { if (k === 'copies' || k === 'delta') this.seed(Array.from(this.ys[0])); else this.E0 = this.energy().E; }
  read() {
    const Y = this.ys[0], e = this.energy(); let sep = 0;
    if (this.ys[1]) { const a = this.pos(Y), b = this.pos(this.ys[1]); sep = Math.hypot(a[2] - b[2], a[3] - b[3]); }
    const wr = (a: number) => Math.atan2(Math.sin(a), Math.cos(a)) / D2R;
    return { th1: wr(Y[0]), th2: wr(Y[2]), w1: Y[1], w2: Y[3], ...e, dE: this.E0 && !this.p.b ? Math.abs((e.E - this.E0) / Math.max(1e-9, Math.abs(this.E0))) : 0, sep: Math.max(sep, 1e-9) };
  }
  save() { return { t: this.t, ys: this.ys.map((y) => y.slice()), E0: this.E0 }; }
  load(s: any) { this.t = s.t; this.ys = s.ys.map((y: Float64Array) => y.slice()); this.E0 = s.E0; }
}

export class Oscillator extends Ode {
  held = false; x0: number; t0 = 0; peak = 0; amp = 0;
  constructor(p: P) { super(p, [p.x0, p.v0]); this.x0 = p.x0; this.E0 = this.energy().E; }
  f = (t: number, y: Float64Array, o: Float64Array) => { const { m, k, c, F0, wd } = this.p; o[0] = y[1]; o[1] = (-k * y[0] - c * y[1] + F0 * Math.cos(wd * t)) / m; };
  step() {
    if (this.held) { this.t += this.dt; return; }
    const v = this.y[1]; super.step(); if (v * this.y[1] <= 0 && v !== 0) this.amp = Math.abs(this.y[0]);
  }
  energy() { const { m, k } = this.p, K = 0.5 * m * this.y[1] ** 2, U = 0.5 * k * this.y[0] ** 2; return { K, U, E: K + U }; }
  /** Steady-state amplitude at drive frequency w. */
  response(w: number) { const { m, k, c, F0 } = this.p; return F0 / Math.sqrt((k - m * w * w) ** 2 + (c * w) ** 2 + 1e-9); }
  hold(x: number) { this.held = true; this.y[0] = x; this.y[1] = 0; }
  release() { this.held = false; }
  read() {
    const { m, k, c, F0, wd } = this.p, o = new Float64Array(2); this.f(this.t, this.y, o);
    return { x: this.y[0], v: this.y[1], a: o[1], Fs: -k * this.y[0], Fd: -c * this.y[1], Fe: F0 * Math.cos(wd * this.t), amp: this.amp, w0: Math.sqrt(k / m), T: 2 * Math.PI * Math.sqrt(m / k), zeta: c / (2 * Math.sqrt(k * m)), ...this.energy() };
  }
}

export class Projectile extends Ode {
  dt = 1 / 500; path: number[] = []; landed = false; hmax = 0; range = 0; tof = 0; shots: { path: number[]; range: number }[];
  constructor(p: P, prev?: Projectile) {
    const a = p.ang * D2R; super(p, [0, p.h0, p.v0 * Math.cos(a), p.v0 * Math.sin(a)]); this.hmax = p.h0; this.path = [0, p.h0];
    this.shots = prev?.shots ? [...prev.shots, ...(prev.landed ? [{ path: prev.path, range: prev.range }] : [])].slice(-6) : [];
    this.E0 = this.energy().E;
  }
  f = (_: number, y: Float64Array, o: Float64Array) => { const { g, k, m, wind } = this.p, u = y[2] - wind, s = Math.hypot(u, y[3]); o[0] = y[2]; o[1] = y[3]; o[2] = (-k * s * u) / m; o[3] = -g - (k * s * y[3]) / m; };
  step() {
    if (this.landed) { this.t += this.dt; return; }
    const x = this.y[0], h = this.y[1]; super.step(); this.hmax = Math.max(this.hmax, this.y[1]);
    if (this.y[1] <= 0) { const s = h / (h - this.y[1]); this.y[0] = x + s * (this.y[0] - x); this.y[1] = 0; this.landed = true; this.range = this.y[0]; this.tof = this.t - (1 - s) * this.dt; this.path.push(this.y[0], 0); }
    else if (Math.round(this.t / this.dt) % 10 === 0) this.path.push(this.y[0], this.y[1]);
  }
  ideal() { const { v0, ang, g, h0 } = this.p, a = ang * D2R, vy = v0 * Math.sin(a), T = (vy + Math.sqrt(vy * vy + 2 * g * h0)) / g; return { T, R: v0 * Math.cos(a) * T, H: h0 + (vy * vy) / (2 * g), at: (t: number) => [v0 * Math.cos(a) * t, h0 + vy * t - 0.5 * g * t * t] }; }
  energy() { const { m, g } = this.p, K = 0.5 * m * (this.y[2] ** 2 + this.y[3] ** 2), U = m * g * this.y[1]; return { K, U, E: K + U }; }
  read() { const o = new Float64Array(4); this.f(0, this.y, o); const i = this.ideal(); return { x: this.y[0], y: this.y[1], vx: this.landed ? 0 : this.y[2], vy: this.landed ? 0 : this.y[3], v: this.landed ? 0 : Math.hypot(this.y[2], this.y[3]), ax: this.landed ? 0 : o[2], ay: this.landed ? 0 : o[3], hmax: this.hmax, R: this.landed ? this.range : this.y[0], R0: i.R, tof: this.landed ? this.tof : this.t, ...this.energy() }; }
  save() { return { ...super.save(), path: this.path.slice(), l: this.landed, h: this.hmax, r: this.range, tf: this.tof }; }
  load(s: any) { super.load(s); this.path = s.path.slice(); this.landed = s.l; this.hmax = s.h; this.range = s.r; this.tof = s.tf; }
}

export const inertia: Record<string, (M: number, R: number) => number> = { disc: (M, R) => 0.5 * M * R * R, ring: (M, R) => M * R * R, sphere: (M, R) => 0.4 * M * R * R, rod: (M, R) => (M * (2 * R) ** 2) / 12 };

/** Rigid body on a fixed axis. State is angular momentum, so changing I live conserves L exactly. */
export class Rotor extends Ode {
  constructor(p: P) { super(p, [0, 0]); this.y[1] = this.I() * p.w0; }
  I() { const { shape, M, R, mw, rw } = this.p; return inertia[shape](M, R) + 2 * mw * rw * rw; }
  torque() { return this.p.F * this.p.d * Math.sin(this.p.phi * D2R); }
  f = (_: number, y: Float64Array, o: Float64Array) => { const w = y[1] / this.I(); o[0] = w; o[1] = this.torque() - this.p.b * w; };
  read() { const I = this.I(), w = this.y[1] / I, tau = this.torque() - this.p.b * w; return { th: this.y[0], w, al: tau / I, tau: this.torque(), tnet: tau, I, Lz: this.y[1], K: 0.5 * I * w * w, rpm: (w * 60) / (2 * Math.PI), P: this.torque() * w }; }
}
