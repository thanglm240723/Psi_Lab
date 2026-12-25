import { describe, expect, it } from 'vitest';
import RAPIER from '@dimforge/rapier3d-compat';
import { rng, tridiagEig } from '../src/engine/math/num';
import { NBody, G0, EARTH, type Body } from '../src/engine/classical/nbody';
import { closed } from '../src/experiments/pendulum/calc';
import { DoublePendulum, Oscillator, Pendulum, Projectile, Rotor, pendulumPeriod } from '../src/engine/classical/simple';
import { Collisions } from '../src/engine/classical/collisions';
import { NewtonLab } from '../src/engine/classical/newton';
import { H2M, HBAR, TDSE1D, transmission } from '../src/engine/quantum/tdse1d';
import { Heisenberg, Packet, Tunnel, Wells } from '../src/engine/quantum/sims1d';
import { TDSE2D } from '../src/engine/quantum/tdse2d';
import { Slits } from '../src/engine/quantum/slits';
import { Hydrogen, polar, radial } from '../src/engine/quantum/hydrogen';
import { Photo } from '../src/engine/quantum/photo';
import { StringWave, NS } from '../src/engine/waves/waves';

const run = (s: any, T: number) => { while (s.t < T - 1e-12) s.step(); return s; };
const B = (m: number, x: number, vz: number, o = {}): Body => ({ name: '', m, x, y: 0, z: 0, vx: 0, vy: 0, vz, r: 1, color: '', ...o });

describe('classical', () => {
  it('orbit: energy, angular momentum and period (Kepler III)', () => {
    const v = 2 * Math.PI * 0.8, s = new NBody({ M: 1 }, NBody.toCOM([B(1, 0, 0), B(EARTH, 1, v)]), 1 / 2000, 0);
    const o = s.elements(), E = s.energy().E, L = s.angMom(); run(s, 20); expect(Math.abs((s.energy().E - E) / E)).toBeLessThan(1e-8); expect(Math.abs((s.angMom() - L) / L)).toBeLessThan(1e-10); expect(o.T).toBeCloseTo(Math.sqrt(o.a ** 3 / (1 + EARTH)), 8);
    const s2 = new NBody({}, NBody.toCOM([B(1, 0, 0), B(EARTH, 1, 2 * Math.PI)]), 1 / 2000, 0); run(s2, 1); expect(s2.bodies[1].x).toBeCloseTo(1, 4);
  });
  it('figure-eight three-body stays periodic', () => {
    const k = Math.sqrt(G0), q = (x: number, z: number, vx: number, vz: number) => ({ ...B(1, x, vz * k), z, vx: vx * k }), a = [0.97000436, -0.24308753], w = [-0.93240737, -0.86473146];
    const s = new NBody({}, [q(a[0], a[1], -w[0] / 2, -w[1] / 2), q(-a[0], -a[1], -w[0] / 2, -w[1] / 2), q(0, 0, w[0], w[1])], 1 / 4000, 0), P = 6.32591398 / k; const x0 = s.bodies[0].x; const n = Math.round((10 * P) / s.dt); for (let i = 0; i < n; i++) s.step(); expect(s.bodies[0].x).toBeCloseTo(x0, 2);
  });
  it('double pendulum conserves energy', () => { const s = new DoublePendulum({ m1: 1, m2: 1, l1: 1, l2: 1, g: 9.81, b: 0, a1: 120, a2: 100, copies: 1, delta: 0.001 }); run(s, 30); expect(s.read().dE).toBeLessThan(1e-6); expect(s.read().sep).toBeGreaterThan(1e-3); });
  it('pendulum period matches the elliptic-integral result', () => { const s = new Pendulum({ L: 1, g: 9.81, b: 0, m: 1, th0: 120 }); run(s, 10); expect(s.period).toBeCloseTo(pendulumPeriod(1, 9.81, (120 * Math.PI) / 180), 4); });
  it('pendulum: closed-form speed, tension and energy match the solver', () => { const A = (35 * Math.PI) / 180, s = new Pendulum({ L: 0.8, m: 0.2, th0: 35 }); for (let i = 0; i < 1500; i++) { s.step(); const c = closed(0.8, 0.2, 9.81, A, s.y[0]), r = s.read(); expect(Math.abs(r.v)).toBeCloseTo(c.v, 4); expect(r.ten).toBeCloseTo(c.ten, 6); expect(r.E).toBeCloseTo(c.W, 9); } expect(closed(0.8, 0.2, 9.81, A, 0).T).toBeCloseTo(1.837, 3); });
  it('pendulum: pivot friction removes M(A1 + A2) per swing and holds the bob still', () => {
    const s = new Pendulum({ L: 0.8, m: 0.2, th0: 35, fr: 20 }), U = 0.2 * 9.81 * 0.8, peaks = [(35 * Math.PI) / 180]; let w = 0; while (s.t < 60) { s.step(); if (w * s.y[1] < 0) peaks.push(Math.abs(s.y[0])); w = s.y[1]; }
    for (let i = 1; i < 12; i++) expect(U * (Math.cos(peaks[i]) - Math.cos(peaks[i - 1]))).toBeCloseTo(0.02 * (peaks[i] + peaks[i - 1]), 4);
    const th = s.y[0]; run(s, 70); expect(s.y[1]).toBe(0); expect(s.y[0]).toBe(th); expect(U * Math.abs(Math.sin(th))).toBeLessThanOrEqual(0.02);
  });
  it('pendulum: air drag dies out faster for a lighter bob', () => { const left = (m: number) => run(new Pendulum({ L: 0.8, m, th0: 35, r: 2.5, rho: 1.2 }), 40).read().amp; expect(left(0.2)).toBeCloseTo(32.5, 0); expect(left(0.01)).toBeLessThan(16); });
  it('oscillator reaches the analytic resonance amplitude', () => { const s = new Oscillator({ m: 1, k: 20, c: 0.5, F0: 3, wd: 4, x0: 0, v0: 0 }); run(s, 60); expect(s.amp).toBeCloseTo(s.response(4), 3); });
  it('projectile without drag matches the closed form', () => { const s = new Projectile({ v0: 20, ang: 40, h0: 1.5, g: 9.81, k: 0, m: 1, wind: 0 }); while (!s.landed) s.step(); expect(s.range).toBeCloseTo(s.ideal().R, 3); expect(s.hmax).toBeCloseTo(s.ideal().H, 3); });
  it('rotor: changing I conserves L, constant torque gives alpha = tau/I', () => { const s = new Rotor({ shape: 'disc', M: 4, R: 1, mw: 2, rw: 1, w0: 3, F: 0, d: 1, phi: 90, b: 0 }); const L = s.y[1]; s.p.rw = 0.3; run(s, 2); expect(s.read().Lz).toBeCloseTo(L, 10); s.p.F = 5; const a = s.read(), w = a.w; const t = s.t; run(s, t + 1); expect(s.read().w - w).toBeCloseTo(5 / a.I, 2); });
  it('collisions: momentum exact, energy exact when elastic, textbook velocities', () => {
    const p = { setup: 'pair', m1: 2, m2: 1, v1: 3, v2: 0, off: 0, e: 1, mu: 0, walls: false }; let s = new Collisions(p); const a = s.read(); run(s, 2.5); let r = s.read(); expect(r.px).toBeCloseTo(a.px, 10); expect(r.K).toBeCloseTo(a.K, 10); expect(r.v1).toBeCloseTo(1, 10); expect(r.v2).toBeCloseTo(4, 10);
    s = new Collisions({ ...p, e: 0, off: 0.4 }); run(s, 2.5); r = s.read(); expect(r.px).toBeCloseTo(6, 10); expect(r.E).toBeCloseTo(9, 8);
    s = new Collisions({ ...p, setup: 'break', walls: true, e: 0.9 }); const E = s.ke(); run(s, 6); expect(s.read().E).toBeCloseTo(E, 6);
  });
  it('Rapier incline: a = g(sin - mu cos), N = mg cos, and static case', async () => {
    await RAPIER.init(); const g = 9.81, A = Math.PI / 6; const base = { setup: 'one', m: 2, m2: 1, g, incl: 30, F: 0, v0: 0, rest: 0 };
    const s = new NewtonLab({ ...base, mu: 0.2 }, RAPIER); run(s, 0.8); const r = s.read(); expect(Math.abs(r.a + g * (Math.sin(A) - 0.2 * Math.cos(A)))).toBeLessThan(0.06); expect(Math.abs(r.N - 2 * g * Math.cos(A))).toBeLessThan(0.4); expect(Math.abs(r.Ff - 0.2 * r.N)).toBeLessThan(0.15);
    const q = new NewtonLab({ ...base, mu: 0.8 }, RAPIER); run(q, 1); expect(Math.abs(q.read().v)).toBeLessThan(0.02);
    const c = new NewtonLab({ ...base, setup: 'pair', incl: 0, mu: 0, m: 1, m2: 3 }, RAPIER); run(c, 1); expect(Math.abs(c.read().P)).toBeLessThan(0.02); expect(c.items[0].v[0] / c.items[1].v[0]).toBeCloseTo(-3, 1);
  });
});

describe('quantum', () => {
  it('free Gaussian spreads as theory and keeps its norm', () => { const s = new Packet({ pot: 'free', V: 0, E: 0.2, sig: 1.5, xc: -10, mass: 1, dir: 'right' }); run(s, 20); const r = s.read(); expect(r.norm).toBeCloseTo(1, 6); expect(r.dx).toBeCloseTo(r.th, 2); expect(r.E).toBeCloseTo(0.2 + H2M / (4 * 1.5 ** 2), 3); });
  it('harmonic: energy conserved', () => { const s = new Packet({ pot: 'harm', V: 1, E: 0.1, sig: 1.5, xc: -8, mass: 1, dir: 'right' }); const E = s.read().E; run(s, 60); expect(s.read().E).toBeCloseTo(E, 3); expect(s.read().norm).toBeCloseTo(1, 8); });
  it('transfer matrix equals the rectangular-barrier formula', () => { const V0 = 0.5, a = 1, E = 0.3, n = 400, V = new Float64Array(n + 2); V.fill(V0, 1, n + 1); const kap = Math.sqrt((V0 - E) / H2M), T = 1 / (1 + (V0 ** 2 * Math.sinh(kap * a) ** 2) / (4 * E * (V0 - E))); expect(transmission(E, V, a / n)).toBeCloseTo(T, 8); });
  it.each([['rect', 0.4, 0.5, 0.8], ['double', 0.3, 0.4, 0.5], ['step', 0.6, 0.3, 1], ['gauss', 0.4, 0.45, 1]])('tunnelling %s: TDSE transmission agrees with theory', (kind, E, V0, w) => { const s = new Tunnel({ kind, E, V0, w, gap: 2, sig: 3 }); run(s, 160); const r = s.read(); expect(r.sum).toBeCloseTo(1, 3); expect(Math.abs(r.T - r.Tth)).toBeLessThan(0.012); });
  it('uncertainty: Gaussian saturates, others exceed 1/2', () => { expect(new Heisenberg({ shape: 'gauss', sig: 1, k0: 0 }).read().prod).toBeCloseTo(0.5, 5); for (const shape of ['box', 'two']) expect(new Heisenberg({ shape, sig: 1, k0: 0 }).read().prod).toBeGreaterThan(0.55); });
  it('well levels: infinite and harmonic', () => {
    const w = new Wells({ kind: 'inf', w: 2, V0: 1, n: 1 }); for (let n = 1; n <= 5; n++) expect(w.E[n - 1] / ((H2M * (n * Math.PI) ** 2) / 4)).toBeCloseTo(1, 3);
    const h = new Wells({ kind: 'harm', w: 2, V0: 1, n: 1 }), hw = 2 * Math.sqrt(H2M * 1); for (let n = 0; n < 4; n++) expect(h.E[n] / (hw * (n + 0.5))).toBeCloseTo(1, 2);
    const s = new Wells({ kind: 'inf', w: 2, V0: 1, c1: 1, c2: 1, c3: 0, c4: 0, phase: 0 }); const x0 = s.read().x; run(s, s.read().T); expect(Math.abs(s.read().x - x0)).toBeLessThan(0.01); expect(s.read().norm).toBeCloseTo(1, 6); expect(Math.abs(x0)).toBeCloseTo((16 / (9 * Math.PI ** 2)) * 2, 3);
  });
  it('2D solver: norm accounted for, free packet moves at group velocity', () => { const c = { L: 24, dt: 0.04, kind: 'free', E: 0.4, sig: 2, V0: 5, slit: 1.5, sep: 4, ang: 0 }, q = new TDSE2D(c), a = q.stats(); for (let i = 0; i < 200; i++) q.step(); const b = q.stats(), v = (2 * Math.sqrt(0.4 * H2M)) / HBAR; expect(b.norm).toBeCloseTo(1, 6); expect((b.x - a.x) / 8).toBeCloseTo(v, 1); });
  it('slits: fringe spacing lambda L / d, visibility vanishes with which-path', () => {
    const p = { lam: 0.5, d: 5, a: 0.6, L: 40, coh: 1, open: 'two', rate: 100 }, s = new Slits(p); const pk: number[] = []; for (let i = 1; i < s.N - 1; i++) if (s.I[i] > s.I[i - 1] && s.I[i] > s.I[i + 1] && Math.abs(s.y[i]) < 9) pk.push(s.y[i]); expect((pk[pk.length - 1] - pk[0]) / (pk.length - 1)).toBeCloseTo(4, 0); expect(s.visibility()).toBeGreaterThan(0.95); s.p.coh = 0; s.solve(); expect(s.visibility()).toBeLessThan(0.15); s.p.coh = 1; s.solve(); s.fire(20000); expect(s.chi2()).toBeLessThan(2);
  });
  it('hydrogen: normalised, orthogonal, <r> from sampling', () => {
    const I = (a: number[], b: number[]) => { let s = 0; for (let r = 0.005; r < 90; r += 0.01) s += radial(a[0], a[1], 1, r) * radial(b[0], b[1], 1, r) * r * r * 0.01; return s; }; expect(I([3, 1], [3, 1])).toBeCloseTo(1, 4); expect(I([1, 0], [3, 0])).toBeCloseTo(0, 3); let s = 0; for (let c = -0.9995; c < 1; c += 0.001) s += polar(3, 2, c) ** 2 * 0.001; expect(s).toBeCloseTo(1, 3);
    const h = new Hydrogen({ n: 3, l: 1, m: 0, Z: 1, rate: 0 }); h.fire(40000); expect(h.read().rmc / h.read().rth).toBeCloseTo(1, 1);
  });
  it('photoelectric: threshold and current law', () => { const p = { metal: 'Na', lam: 400, inten: 3, U: -0.3, qe: 0.8 }, s = new Photo(p); run(s, 120); const r = s.read(); expect(r.collected / 120 / r.Ith).toBeGreaterThan(0.85); expect(r.collected / 120 / r.Ith).toBeLessThan(1.15); expect(r.Kmax).toBeLessThanOrEqual(r.Kth); s.p.U = 0; const d = new Photo({ ...p, lam: 700 }); run(d, 5); expect(d.emitted).toBe(0); });
});

describe('waves', () => {
  it('string: mode returns after one period, energy constant', () => { const s = new StringWave({ mode: 'mode', n: 3, A: 0.2, T: 40, mu: 0.01, f: 10, damp: 0, end: 'fixed' }); const u = s.u.slice(), E = s.energy().E, n = (2 * (NS - 1)); for (let i = 0; i < n; i++) s.step(); expect(Math.abs(s.u[70] - u[70])).toBeLessThan(1e-9); expect(s.energy().E).toBeCloseTo(E, 6); });
});
