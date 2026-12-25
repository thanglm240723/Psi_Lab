import { type Experiment, type P, type Sim } from './types';

export interface Hist { t: number[]; v: Record<string, number[]> }
const MAXH = 1800, TRIM = 300, SNAP = 6;

/** Fixed-timestep clock, decoupled from the render rate. Owns the engine instance, the recorded history and the
 *  snapshots behind the timeline. React components only observe it. */
export class Runner {
  sim: Sim | null = null; def!: Experiment; p: P = {}; hist: Hist = { t: [], v: {} }; base = 0;
  private snaps: { i: number; s: any }[] = []; private acc = 0; private nextRec = 0; private token = 0; private subs = new Set<() => void>();
  /** Set by the renderer; lets tests project scene points to pixels. */ camera: any = null;
  playing = true; speed = 1; epoch = 0; cursor = -1; error = ''; ver = 0; last: Record<string, number> = {}; lag = false;

  subscribe = (f: () => void) => { this.subs.add(f); return () => { this.subs.delete(f); }; };
  snapshot = () => this.ver;
  emit() { this.ver++; this.subs.forEach((f) => f()); }

  load(def: Experiment, p: P) { const same = this.def === def && !!this.sim; this.def = def; if (!same) { const old = this.sim; setTimeout(() => old?.dispose?.(), 1000); this.sim = null; this.error = ''; } this.rebuild(p, same); }
  rebuild(p: P, keep = true) {
    this.p = { ...p }; const id = ++this.token, prev = keep ? this.sim : undefined;
    const done = (s: Sim) => { if (id !== this.token) { s.dispose?.(); return; } const old = this.sim; this.sim = s; this.restartLog(); if (old && old !== s) setTimeout(() => old.dispose?.(), 1000); /* scenes may still read it until React re-renders */ };
    try { const r = this.def.create(this.p, prev); if (r instanceof Promise) r.then(done, (e) => { if (id === this.token) { this.error = String(e?.message ?? e); this.emit(); } }); else done(r); } catch (e: any) { this.error = String(e?.message ?? e); this.emit(); }
  }
  dispose() { this.token++; const old = this.sim; setTimeout(() => old?.dispose?.(), 1000); this.sim = null; }
  private restartLog() { this.hist = { t: [], v: {} }; this.snaps = []; this.base = 0; this.acc = 0; this.cursor = -1; this.nextRec = this.sim!.t; this.epoch++; this.record(); this.emit(); }
  setParam(key: string, v: any) { this.p[key] = v; if (!this.sim) return; const q = this.def.params.find((x) => x.key === key); if (q?.reset) this.rebuild(this.p); else { this.sim.p[key] = v; this.sim.onParam?.(key); this.sim.flush?.(); this.last = this.sim.read(); this.emit(); } }
  play(on = !this.playing) { if (on && this.cursor >= 0) this.truncate(); this.playing = on; this.emit(); }

  private record() {
    const s = this.sim!, r = (this.last = s.read()), h = this.hist; h.t.push(s.t); for (const k in r) (h.v[k] ??= []).push(r[k]);
    const i = this.base + h.t.length - 1; if (i % SNAP === 0) this.snaps.push({ i, s: s.save() });
    if (h.t.length > MAXH) { h.t.splice(0, TRIM); for (const k in h.v) h.v[k].splice(0, TRIM); this.base += TRIM; while (this.snaps.length && this.snaps[0].i < this.base) this.snaps.shift(); }
    this.nextRec = s.t + this.def.rate / 30;
  }
  /** Called once per rendered frame with the real elapsed time. */
  advance(delta: number) {
    const s = this.sim; if (!s) return;
    if (this.playing) {
      this.acc += Math.min(delta, 0.1) * this.speed * this.def.rate; const t0 = performance.now(); this.lag = false; let guard = 0;
      while (this.acc >= s.dt) { s.step(); this.acc -= s.dt; if (s.t >= this.nextRec) this.record(); if ((++guard & 7) === 0 && performance.now() - t0 > 11) { this.acc = 0; this.lag = true; break; } }
      if (s.flush) { s.flush(); if (s.t >= this.nextRec) this.record(); }
    }
  }
  /** One displayed frame (1/60 s at the current rate), at least one physics step. */
  stepOnce() { const s = this.sim; if (!s) return; if (this.cursor >= 0) this.truncate(); this.playing = false; const n = Math.max(1, Math.round(this.def.rate / 60 / s.dt)); for (let i = 0; i < n; i++) s.step(); s.flush?.(); this.record(); this.emit(); }
  /** Move to the snapshot closest to history fraction f (0..1). */
  seek(f: number) {
    if (!this.sim || !this.snaps.length) return; this.playing = false; const want = this.base + f * (this.hist.t.length - 1); let b = this.snaps[0]; for (const q of this.snaps) if (Math.abs(q.i - want) < Math.abs(b.i - want)) b = q;
    if (this.cursor < 0 && f < 1) this.snaps.push({ i: this.base + this.hist.t.length - 1, s: this.sim.save() });
    if (this.cursor === b.i - this.base) return; this.cursor = b.i - this.base; this.sim.load(b.s); this.sim.flush?.(); this.last = {}; for (const k in this.hist.v) this.last[k] = this.hist.v[k][this.cursor]; this.epoch++; this.emit();
  }
  private truncate() { const c = this.cursor; this.cursor = -1; this.hist.t.length = c + 1; for (const k in this.hist.v) this.hist.v[k].length = c + 1; this.snaps = this.snaps.filter((q) => q.i <= this.base + c); const top = this.snaps[this.snaps.length - 1]; if (top) this.sim!.load({ ...top.s }); this.acc = 0; this.nextRec = this.sim!.t; }
  progress() { return this.cursor >= 0 ? this.cursor / Math.max(1, this.hist.t.length - 1) : 1; }
}
