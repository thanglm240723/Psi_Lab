import { Sim, type P } from '../../core/types';

/** Units: AU, year, solar mass, so G = 4*pi^2. */
export const G0 = 4 * Math.PI ** 2;
export const EARTH = 3.003e-6;
export const AU_YR_TO_KMS = 4.74047;
export interface Body { name: string; m: number; x: number; y: number; z: number; vx: number; vy: number; vz: number; r: number; color: string }

const c = Math.cbrt(2), w1 = 1 / (2 - c), w0 = -c * w1;
const C = [w1 / 2, (w0 + w1) / 2, (w0 + w1) / 2, w1 / 2], D = [w1, w0, w1];

/** Direct-sum gravity with the 4th-order symplectic Yoshida integrator. */
export class NBody extends Sim {
  dt: number; bodies: Body[]; soft: number; sel = 1; E0: number; L0: number;
  acc: Float64Array; twin?: NBody; r0 = 0;
  constructor(p: P, bodies: Body[], dt = 1 / 2000, soft = 0.004) {
    super(p); this.dt = dt; this.soft = soft; this.bodies = bodies; this.acc = new Float64Array(bodies.length * 3);
    this.sel = Math.min(1, bodies.length - 1); this.accel(); this.E0 = this.energy().E; this.L0 = this.angMom();
  }
  get G() { return G0 * (this.p.G ?? 1); }
  static toCOM(b: Body[]) {
    let M = 0, X = [0, 0, 0, 0, 0, 0];
    for (const q of b) { M += q.m; X = [X[0] + q.m * q.x, X[1] + q.m * q.y, X[2] + q.m * q.z, X[3] + q.m * q.vx, X[4] + q.m * q.vy, X[5] + q.m * q.vz]; }
    for (const q of b) { q.x -= X[0] / M; q.y -= X[1] / M; q.z -= X[2] / M; q.vx -= X[3] / M; q.vy -= X[4] / M; q.vz -= X[5] / M; }
    return b;
  }
  accel() {
    const b = this.bodies, n = b.length, G = this.G, s2 = this.soft ** 2;
    if (this.acc.length !== n * 3) this.acc = new Float64Array(n * 3);
    const a = this.acc.fill(0);
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
      const dx = b[j].x - b[i].x, dy = b[j].y - b[i].y, dz = b[j].z - b[i].z;
      const r2 = dx * dx + dy * dy + dz * dz + s2, f = G / (r2 * Math.sqrt(r2));
      a[3 * i] += f * b[j].m * dx; a[3 * i + 1] += f * b[j].m * dy; a[3 * i + 2] += f * b[j].m * dz;
      a[3 * j] -= f * b[i].m * dx; a[3 * j + 1] -= f * b[i].m * dy; a[3 * j + 2] -= f * b[i].m * dz;
    }
  }
  step() {
    const b = this.bodies, h = this.dt;
    for (let s = 0; s < 4; s++) {
      for (const q of b) { q.x += C[s] * h * q.vx; q.y += C[s] * h * q.vy; q.z += C[s] * h * q.vz; }
      if (s < 3) { this.accel(); for (let i = 0; i < b.length; i++) { b[i].vx += D[s] * h * this.acc[3 * i]; b[i].vy += D[s] * h * this.acc[3 * i + 1]; b[i].vz += D[s] * h * this.acc[3 * i + 2]; } }
    }
    this.t += h; this.twin?.step();
  }
  energy() {
    const b = this.bodies; let K = 0, U = 0;
    for (let i = 0; i < b.length; i++) {
      K += 0.5 * b[i].m * (b[i].vx ** 2 + b[i].vy ** 2 + b[i].vz ** 2);
      for (let j = 0; j < i; j++) U -= (this.G * b[i].m * b[j].m) / Math.sqrt((b[i].x - b[j].x) ** 2 + (b[i].y - b[j].y) ** 2 + (b[i].z - b[j].z) ** 2 + this.soft ** 2);
    }
    return { K, U, E: K + U };
  }
  angMom() { let l = 0; for (const q of this.bodies) l += q.m * (q.z * q.vx - q.x * q.vz); return l; }
  rebase() { this.accel(); this.E0 = this.energy().E; this.L0 = this.angMom(); this.version++; }
  onParam(k: string) {
    if (k === 'M' && this.bodies[0]) this.bodies[0].m = this.p.M;
    if (k[0] === 'm' && /^m[123]$/.test(k)) { this.bodies[+k[1] - 1].m = this.p[k]; if (this.twin) this.twin.bodies[+k[1] - 1].m = this.p[k]; }
    this.rebase();
  }
  /** Osculating Kepler elements of the selected body about body 0. */
  elements(i = this.sel) {
    const a = this.bodies[0], b = this.bodies[i]; if (!b || i === 0) return { r: 0, v: 0, a: NaN, e: NaN, T: NaN, ex: 0, ez: 0 };
    const x = b.x - a.x, y = b.y - a.y, z = b.z - a.z, u = b.vx - a.vx, v = b.vy - a.vy, w = b.vz - a.vz;
    const mu = this.G * (a.m + b.m), r = Math.hypot(x, y, z), v2 = u * u + v * v + w * w, rv = x * u + y * v + z * w;
    const ex = (v2 / mu - 1 / r) * x - (rv / mu) * u, ey = (v2 / mu - 1 / r) * y - (rv / mu) * v, ez = (v2 / mu - 1 / r) * z - (rv / mu) * w;
    const sm = 1 / (2 / r - v2 / mu), bound = sm > 0;
    return { r, v: Math.sqrt(v2), a: bound ? sm : NaN, e: Math.hypot(ex, ey, ez), T: bound ? 2 * Math.PI * Math.sqrt(sm ** 3 / mu) : NaN, ex, ez };
  }
  read() {
    const e = this.energy(), o = this.elements(), i = this.sel * 3, a = this.acc;
    const b0 = this.bodies[0], b = this.bodies[this.sel] ?? b0;
    let div = 0;
    if (this.twin) for (let k = 0; k < this.bodies.length; k++) { const p = this.bodies[k], q = this.twin.bodies[k]; div = Math.max(div, Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z)); }
    return { r: o.r, v: o.v * AU_YR_TO_KMS, acc: Math.hypot(a[i], a[i + 1], a[i + 2]) * 0.0001502, a: o.a, e: o.e, T: o.T, K: e.K, U: e.U, E: e.E, dE: Math.abs(this.E0) > 1e-14 ? Math.abs((e.E - this.E0) / this.E0) : 0, Lz: this.angMom(), sweep: 0.5 * Math.abs((b.z - b0.z) * (b.vx - b0.vx) - (b.x - b0.x) * (b.vz - b0.vz)), div: Math.max(div, 1e-12) };
  }
  save(): any { return { t: this.t, b: this.bodies.map((q) => ({ ...q })), sel: this.sel, E0: this.E0, L0: this.L0, tw: this.twin?.save() }; }
  load(s: any) { this.t = s.t; if (s.b.length !== this.bodies.length) this.version++; this.bodies = s.b.map((q: Body) => ({ ...q })); this.sel = s.sel; this.E0 = s.E0; this.L0 = s.L0; this.accel(); if (s.tw) this.twin?.load(s.tw); }
}
