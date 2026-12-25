import type RAPIER from '@dimforge/rapier3d-compat';
import { Sim, type P } from '../../core/types';

export const TRACK = 10, HALF = 0.5;
type V = [number, number, number];
interface Item { body: RAPIER.RigidBody; col: RAPIER.Collider; m: number; v: V; a: V; app: V; con: V; hue: number }

/** Rapier rigid bodies on a plane that may be tilted. Contact forces are recovered from momentum balance:
 *  F_contact = m*dv/dt - m*g - F_applied, averaged over a few steps, then split along the surface normal. */
export class NewtonLab extends Sim {
  dt = 1 / 240; world: RAPIER.World; items: Item[] = []; sel = 0; drag: { i: number; to: V } | null = null; n: V; s: V; spring = false; ground: RAPIER.Collider;
  constructor(p: P, private R: typeof RAPIER) {
    super(p); const a = (p.incl * Math.PI) / 180; this.n = [-Math.sin(a), Math.cos(a), 0]; this.s = [Math.cos(a), Math.sin(a), 0];
    this.world = new R.World({ x: 0, y: -p.g, z: 0 }); this.world.timestep = this.dt; this.world.numSolverIterations = 12;
    const q = { x: 0, y: 0, z: Math.sin(a / 2), w: Math.cos(a / 2) };
    const slab = (x: number, y: number, hx: number, hy: number, fr: number) => this.world.createCollider(R.ColliderDesc.cuboid(hx, hy, 4).setTranslation(this.s[0] * x + this.n[0] * y, this.s[1] * x + this.n[1] * y, 0).setRotation(q).setFriction(fr).setRestitution(0));
    this.ground = slab(0, -0.25, TRACK, 0.25, p.mu); slab(-TRACK - 0.25, 1, 0.25, 1.5, 0); slab(TRACK + 0.25, 1, 0.25, 1.5, 0);
    if (p.setup === 'pair') { this.add(p.m, -HALF - 0.15); this.add(p.m2, HALF + 0.15); this.spring = true; }
    else if (p.setup === 'push') { this.add(p.m, -6); this.add(p.m2, -6 + 2 * HALF + 0.002); }
    else if (p.setup === 'stack') { this.add(p.m, 0); this.add(p.m2, 0, 1.5 * HALF * 2 + 0.01); }
    else this.add(p.m, p.incl > 0 ? 7 : p.F < 0 || p.v0 < 0 ? 7 : -7);
    if (p.v0) this.items[0].body.setLinvel({ x: p.v0 * this.s[0], y: p.v0 * this.s[1], z: 0 }, true);
  }
  add(m: number, along: number, up = HALF + 0.002, z = 0) {
    const R = this.R, a = Math.atan2(this.s[1], this.s[0]);
    const body = this.world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(this.s[0] * along + this.n[0] * up, this.s[1] * along + this.n[1] * up, z).setRotation({ x: 0, y: 0, z: Math.sin(a / 2), w: Math.cos(a / 2) }).setCanSleep(false).setLinearDamping(0).setAngularDamping(0.05).setCcdEnabled(true));
    const col = this.world.createCollider(R.ColliderDesc.cuboid(HALF, HALF, HALF).setMass(m).setFriction(this.p.mu).setRestitution(this.p.rest), body);
    this.items.push({ body, col, m, v: [0, 0, 0], a: [0, 0, 0], app: [0, 0, 0], con: [0, 0, 0], hue: this.items.length }); this.version++;
  }
  drop() { if (this.items.length < 10) this.add(this.p.m, (Math.random() - 0.5) * 6, 4, (Math.random() - 0.5) * 2); }
  remove() { if (this.items.length > 1) { this.world.removeRigidBody(this.items[this.sel].body); this.items.splice(this.sel, 1); this.sel = 0; this.spring = false; this.version++; } }
  onParam(k: string) {
    if (k === 'g') this.world.gravity = { x: 0, y: -this.p.g, z: 0 } as any;
    if (k === 'mu') { this.ground.setFriction(this.p.mu); this.items.forEach((i) => i.col.setFriction(this.p.mu)); }
    if (k === 'rest') this.items.forEach((i) => i.col.setRestitution(this.p.rest));
    if (k === 'm') { this.items[0].m = this.p.m; this.items[0].col.setMass(this.p.m); }
    if (k === 'm2' && this.items[1]) { this.items[1].m = this.p.m2; this.items[1].col.setMass(this.p.m2); }
  }
  springForce() { if (!this.spring || !this.items[1]) return 0; const a = this.items[0].body.translation(), b = this.items[1].body.translation(), gap = (b.x - a.x) * this.s[0] + (b.y - a.y) * this.s[1] - 2 * HALF; return Math.max(0, 40 * (1.0 - gap)); }
  step() {
    const h = this.dt, fs = this.springForce();
    this.items.forEach((it, i) => {
      const f: V = [0, 0, 0]; it.body.resetForces(true);
      if (i === 0 && this.p.F && this.p.setup !== 'pair') for (let k = 0; k < 3; k++) f[k] += this.p.F * this.s[k];
      if (fs && i < 2) for (let k = 0; k < 3; k++) f[k] += (i ? fs : -fs) * this.s[k];
      if (this.drag?.i === i) { const q = it.body.translation(), v = it.body.linvel(); f[0] += it.m * (30 * (this.drag.to[0] - q.x) - 6 * v.x); f[1] += it.m * (30 * (this.drag.to[1] - q.y) - 6 * v.y); f[2] += it.m * (30 * (this.drag.to[2] - q.z) - 6 * v.z); }
      it.body.addForce({ x: f[0], y: f[1], z: f[2] }, true); it.app = f; const v = it.body.linvel(); it.v = [v.x, v.y, v.z];
    });
    this.world.step();
    for (const it of this.items) {
      const v = it.body.linvel(), nv = [v.x, v.y, v.z]; const s = 0.12;
      for (let k = 0; k < 3; k++) { const ac = (nv[k] - it.v[k]) / h; it.a[k] += s * (ac - it.a[k]); const c = it.m * ac - it.app[k] + (k === 1 ? it.m * this.p.g : 0); it.con[k] += s * (c - it.con[k]); }
      it.v = nv as V;
    }
    this.t += h;
  }
  forces(i: number) { const it = this.items[i], N = it.con[0] * this.n[0] + it.con[1] * this.n[1]; const nor: V = [N * this.n[0], N * this.n[1], 0]; return { grav: [0, -it.m * this.p.g, 0] as V, nor, fric: [it.con[0] - nor[0], it.con[1] - nor[1], it.con[2]] as V, app: it.app, net: [it.m * it.a[0], it.m * it.a[1], it.m * it.a[2]] as V, N }; }
  read() {
    const it = this.items[this.sel], f = this.forces(this.sel), q = it.body.translation(), dot = (v: V) => v[0] * this.s[0] + v[1] * this.s[1], v2 = it.v[0] ** 2 + it.v[1] ** 2 + it.v[2] ** 2;
    const K = 0.5 * it.m * v2, U = it.m * this.p.g * (q.y - (it.body ? 0 : 0)); let P = 0; for (const j of this.items) P += j.m * dot(j.v);
    return { x: q.x * this.s[0] + q.y * this.s[1], v: dot(it.v), a: dot(it.a), N: f.N, Ff: dot(f.fric), Fa: dot(f.app), Fnet: dot(f.net), Fg: it.m * this.p.g, K, U, E: K + U, pm: it.m * dot(it.v), P, m: it.m };
  }
  save() { return { t: this.t, sel: this.sel, b: this.items.map((i) => ({ q: { ...i.body.translation() }, r: { ...i.body.rotation() }, v: { ...i.body.linvel() }, w: { ...i.body.angvel() }, a: [...i.a], c: [...i.con], ap: [...i.app] })) }; }
  load(s: any) { if (s.b.length !== this.items.length) return; this.t = s.t; this.items.forEach((i, k) => { const b = s.b[k]; i.body.setTranslation(b.q, true); i.body.setRotation(b.r, true); i.body.setLinvel(b.v, true); i.body.setAngvel(b.w, true); i.v = [b.v.x, b.v.y, b.v.z]; i.a = [...b.a] as V; i.con = [...b.c] as V; i.app = [...b.ap] as V; }); }
  dispose() { this.world.free(); }
}
let mod: Promise<typeof RAPIER> | null = null;
export const loadRapier = () => (mod ??= import('@dimforge/rapier3d-compat').then(async (m) => { await m.init(); return m as any; }));
