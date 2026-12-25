import { Sim, type P } from '../../core/types';
export const METALS: Record<string, { W: number; color: string }> = { Cs: { W: 2.14, color: '#d9c06a' }, Na: { W: 2.36, color: '#c9ced8' }, Zn: { W: 4.3, color: '#9fb0c4' }, Cu: { W: 4.7, color: '#d98a5b' }, Pt: { W: 5.65, color: '#dfe3ea' } };
export const HC = 1239.842; const VSC = 5.93e5; // v[m/s] = 5.93e5 sqrt(K[eV])
export interface Part { k: 0 | 1; x: number; y: number; z: number; v: number; K0: number; vy: number; vz: number; back?: boolean }
export const GAP = 6;

/** Monte Carlo photoelectric cell. Photon arrivals are Poisson; electrons lose a random part of their energy
 *  before leaving the metal, then move in the uniform field of the applied voltage. */
export class Photo extends Sim {
  dt = 1 / 240; parts: Part[] = []; emitted = 0; collected = 0; photons = 0; I = 0; Kmax = 0; win: number[] = [];
  get W() { return METALS[this.p.metal].W; } get Eph() { return HC / this.p.lam; }
  step() {
    const h = this.dt, { inten, U, qe } = this.p; let c = 0;
    // photon rate at fixed optical power falls as photon energy grows
    if (Math.random() < ((inten * 0.6 * 3) / this.Eph) * 25 * h) { this.photons++; this.parts.push({ k: 0, x: 3.4, y: 5.2, z: (Math.random() - 0.5) * 2.4, v: 0, K0: 0, vy: (Math.random() - 0.5) * 2.4, vz: 0 }); }
    for (let i = this.parts.length - 1; i >= 0; i--) {
      const q = this.parts[i];
      if (q.k === 0) { q.v += h * 1.6; if (q.v >= 1) { this.parts.splice(i, 1); const K = this.Eph - this.W; if (K > 0 && Math.random() < qe) { const K0 = K * Math.sqrt(Math.random()); this.Kmax = Math.max(this.Kmax, K0); this.emitted++; this.parts.push({ k: 1, x: 0, y: q.vy, z: q.z, v: Math.sqrt(K0) * 3, K0, vy: 0, vz: 0 }); } } }
      else { q.v += (((U * 9) / 2) / GAP) * h; q.x += q.v * h; if (q.v < 0) q.back = true; if (q.x >= GAP) { this.collected++; c++; this.parts.splice(i, 1); } else if (q.x < 0) this.parts.splice(i, 1); }
    }
    this.win.push(c); if (this.win.length > 720) this.win.shift(); this.t += h; if ((Math.round(this.t / h) & 15) === 0) this.I = this.win.reduce((a, b) => a + b, 0) / (this.win.length * h);
  }
  onParam(k: string) { if (k === 'lam' || k === 'metal') { this.Kmax = 0; } if (k !== 'inten') this.win = []; }
  /** Mean collected fraction for retarding voltage U (closed form of the same energy law). */
  frac(U: number) { const K = this.Eph - this.W; if (K <= 0) return 0; return U >= 0 ? 1 : -U >= K ? 0 : 1 - (U / K) ** 2; }
  rate(U: number) { return ((this.p.inten * 0.6 * 3) / this.Eph) * 25 * this.p.qe * this.frac(U); }
  read() { const K = this.Eph - this.W; return { Eph: this.Eph, f: 299.792458 / this.p.lam * 1000, W: this.W, lam0: HC / this.W, Kth: Math.max(0, K), Kmax: this.Kmax, Us: Math.max(0, K), vmax: (VSC * Math.sqrt(Math.max(0, K))) / 1000, I: this.I, Ith: this.rate(this.p.U), photons: this.photons, emitted: this.emitted, collected: this.collected }; }
  save() { return { t: this.t, a: this.parts.map((q) => ({ ...q })), e: this.emitted, c: this.collected, p: this.photons, I: this.I, k: this.Kmax, w: this.win.slice() }; }
  load(s: any) { this.t = s.t; this.parts = s.a.map((q: Part) => ({ ...q })); this.emitted = s.e; this.collected = s.c; this.photons = s.p; this.I = s.I; this.Kmax = s.k; this.win = s.w.slice(); }
}
