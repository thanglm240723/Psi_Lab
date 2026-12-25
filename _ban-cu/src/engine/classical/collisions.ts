import { Sim, type P } from '../../core/types';
export interface Ball { x: number; z: number; vx: number; vz: number; m: number; r: number; hue: number }
export const BOX = 5;
const GRAV = 9.81;

/** Hard spheres on a table: impulse resolution conserves momentum to round-off for any restitution. */
export class Collisions extends Sim {
  dt = 1 / 600; balls: Ball[] = []; heat = 0; hits = 0; drag: { i: number; x: number; z: number } | null = null; sel = 0; last: { x: number; z: number; nx: number; nz: number; J: number; t: number } | null = null; E0 = 0; work = 0;
  constructor(p: P) {
    super(p);
    if (p.setup === 'pair') { const o = p.off * 0.5; this.add(p.m1, -3, o, p.v1, 0, 0); this.add(p.m2, 1.5, -o, p.v2, 0, 1); }
    else if (p.setup === 'cradle') { for (let i = 0; i < 5; i++) this.add(1, i * 0.905, 0, 0, 0, i); for (const b of this.balls) b.r = 0.45; const b = this.balls[0]; b.x = -3; b.vx = p.v1; }
    else { this.add(p.m1, -3.4, 0.03, p.v1 * 1.6, 0, 0); let k = 1; for (let i = 0; i < 4; i++) for (let j = 0; j <= i; j++) { this.add(1, 0.8 + i * 0.84, (j - i / 2) * 0.96, 0, 0, k++); this.balls[this.balls.length - 1].r = 0.45; } }
    this.E0 = this.ke();
  }
  add(m: number, x: number, z: number, vx = 0, vz = 0, hue = this.balls.length) { this.balls.push({ x, z, vx, vz, m, r: 0.45 * Math.cbrt(m), hue }); this.version++; }
  addRandom() {
    if (this.balls.length >= 24) return;
    for (let k = 0; k < 200; k++) { const x = (Math.random() - 0.5) * 8, z = (Math.random() - 0.5) * 8; if (this.balls.every((b) => Math.hypot(b.x - x, b.z - z) > b.r + 0.5)) { const a = Math.random() * 6.283; this.add(1, x, z, 2 * Math.cos(a), 2 * Math.sin(a)); this.E0 = this.ke() + this.heat; return; } }
  }
  remove() { if (this.balls.length > 1) { this.balls.splice(this.sel, 1); this.sel = 0; this.version++; this.E0 = this.ke() + this.heat; } }
  onParam(k: string) { if (k === 'm1' && this.p.setup !== 'cradle') this.setM(0, this.p.m1); if (k === 'm2' && this.p.setup === 'pair') this.setM(1, this.p.m2); }
  private setM(i: number, m: number) { const b = this.balls[i]; if (b) { b.m = m; b.r = 0.45 * Math.cbrt(m); this.version++; this.E0 = this.ke() + this.heat; } }
  ke() { let k = 0; for (const b of this.balls) k += 0.5 * b.m * (b.vx ** 2 + b.vz ** 2); return k; }
  step() {
    const h = this.dt, { e, mu, walls } = this.p, B = this.balls;
    for (let i = 0; i < B.length; i++) {
      const b = B[i];
      if (this.drag?.i === i) { const k = 60 * b.m, c = 12 * b.m, K = b.vx ** 2 + b.vz ** 2; b.vx += (h * (k * (this.drag.x - b.x) - c * b.vx)) / b.m; b.vz += (h * (k * (this.drag.z - b.z) - c * b.vz)) / b.m; this.E0 += 0.5 * b.m * (b.vx ** 2 + b.vz ** 2 - K); }
      const s = Math.hypot(b.vx, b.vz);
      if (mu > 0 && s > 0) { const n = Math.max(0, s - mu * GRAV * h) / s; this.heat += 0.5 * b.m * s * s * (1 - n * n); b.vx *= n; b.vz *= n; }
      b.x += h * b.vx; b.z += h * b.vz;
      if (walls) for (const [q, v] of [['x', 'vx'], ['z', 'vz']] as const) { const lim = BOX - b.r; if (Math.abs(b[q]) > lim && b[q] * b[v] > 0) { this.heat += 0.5 * b.m * b[v] ** 2 * (1 - e * e); b[v] *= -e; } }
    }
    for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) {
      const a = B[i], b = B[j], dx = b.x - a.x, dz = b.z - a.z, d2 = dx * dx + dz * dz, R = a.r + b.r; if (d2 >= R * R) continue;
      const d = Math.sqrt(d2) || 1e-9, nx = dx / d, nz = dz / d, vn = (b.vx - a.vx) * nx + (b.vz - a.vz) * nz; if (vn >= 0) continue;
      const mu_ = (a.m * b.m) / (a.m + b.m), J = -(1 + e) * vn * mu_;
      a.vx -= (J / a.m) * nx; a.vz -= (J / a.m) * nz; b.vx += (J / b.m) * nx; b.vz += (J / b.m) * nz;
      this.heat += 0.5 * mu_ * vn * vn * (1 - e * e); this.hits++;
      if (e < 0.05) { const o = R - d; a.x -= (o * nx * b.m) / (a.m + b.m); a.z -= (o * nz * b.m) / (a.m + b.m); b.x += (o * nx * a.m) / (a.m + b.m); b.z += (o * nz * a.m) / (a.m + b.m); }
      this.last = { x: a.x + nx * a.r, z: a.z + nz * a.r, nx, nz, J, t: this.t };
    }
    this.t += h;
  }
  read() {
    let px = 0, pz = 0, M = 0; for (const b of this.balls) { px += b.m * b.vx; pz += b.m * b.vz; M += b.m; }
    const K = this.ke(), a = this.balls[0], b = this.balls[1];
    return { px, pz, ptot: Math.hypot(px, pz), K, Q: this.heat, E: K + this.heat, v1: a.vx, v2: b?.vx ?? 0, hits: this.hits, J: this.last?.J ?? 0, vcm: px / M, n: this.balls.length };
  }
  save() { return { t: this.t, b: this.balls.map((q) => ({ ...q })), heat: this.heat, hits: this.hits, E0: this.E0, last: this.last }; }
  load(s: any) { if (s.b.length !== this.balls.length) this.version++; this.t = s.t; this.balls = s.b.map((q: Ball) => ({ ...q })); this.heat = s.heat; this.hits = s.hits; this.E0 = s.E0; this.last = s.last; this.sel = Math.min(this.sel, this.balls.length - 1); }
}
