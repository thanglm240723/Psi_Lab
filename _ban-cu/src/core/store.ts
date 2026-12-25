import { create } from 'zustand';
import { defaults, type Experiment, type L, type P, type Preset } from './types';
import { byId } from './registry';
import { Runner, type Hist } from './runner';

export type Lang = 'vi' | 'en';
export type Quality = 'auto' | 'high' | 'low';
export interface Pin { id: string; p: P; read: Record<string, number>; hist: Hist; t: number }
interface S {
  lang: Lang; route: string; params: Record<string, P>; layers: Record<string, Record<string, boolean>>; view: Record<string, string>; preset: Record<string, number>;
  left: boolean; right: boolean; dock: boolean; tab: 'params' | 'calc' | 'learn' | 'compare'; topic: Record<string, string>; help: boolean; quality: Quality; tier: number; pin: Pin | null; autoPin: boolean;
  set: (q: Partial<S>) => void; go: (id: string) => void; setParam: (k: string, v: any) => void; toggleLayer: (k: string) => void; applyPreset: (i: number) => void; resetParams: () => void; doPin: () => void;
}
export const lab = new Runner();
/** Console handle for tests and curious users: psilab.sim, psilab.last, psilab.hist. */
(globalThis as any).psilab = lab;
let lastEdit = 0;
const saved = (() => { try { return JSON.parse(localStorage.getItem('psilab') || '{}'); } catch { return {}; } })();
const hash = () => decodeURIComponent(location.hash.slice(1));
const wide = () => innerWidth >= 1024;

export const useStore = create<S>((set, get) => ({
  lang: saved.lang === 'en' ? 'en' : 'vi', route: '', params: {}, layers: {}, view: {}, preset: {}, left: innerWidth >= 1360, right: wide(), dock: wide(), tab: 'params', topic: {}, help: false, quality: saved.quality ?? 'auto', tier: 2, pin: null, autoPin: true,
  set: (q) => { set(q as any); if (q.lang || q.quality) try { localStorage.setItem('psilab', JSON.stringify({ lang: get().lang, quality: get().quality })); } catch { /* storage unavailable */ } },
  go: (id) => { if (hash() !== id) location.hash = id; enter(id); if (!wide()) set({ left: false }); },
  setParam: (k, v) => { const id = get().route, now = performance.now(); if (get().autoPin && now - lastEdit > 1500) get().doPin(); lastEdit = now; set((s) => ({ params: { ...s.params, [id]: { ...s.params[id], [k]: v } }, preset: { ...s.preset, [id]: -1 } })); lab.setParam(k, v); },
  toggleLayer: (k) => set((s) => ({ layers: { ...s.layers, [s.route]: { ...s.layers[s.route], [k]: !s.layers[s.route]?.[k] } } })),
  applyPreset: (i) => { const e = byId(get().route)!, q: Preset = e.presets[i], p = { ...defaults(e), ...q.p }; if (get().autoPin) get().doPin(); set((s) => ({ params: { ...s.params, [e.id]: p }, preset: { ...s.preset, [e.id]: i }, view: q.view ? { ...s.view, [e.id]: q.view } : s.view })); lab.rebuild(p, false); lab.play(true); },
  resetParams: () => { const e = byId(get().route)!, p = defaults(e); set((s) => ({ params: { ...s.params, [e.id]: p }, preset: { ...s.preset, [e.id]: -1 } })); lab.rebuild(p, false); },
  doPin: () => { if (!lab.sim) return; const v: Record<string, number[]> = {}; for (const k in lab.hist.v) v[k] = lab.hist.v[k].slice(); set({ pin: { id: get().route, p: { ...lab.p }, read: { ...lab.last }, hist: { t: lab.hist.t.slice(), v }, t: lab.sim.t } }); },
}));
const openExperiment = (e: Experiment) => { const s = useStore.getState(); const p = s.params[e.id] ?? defaults(e); if (!s.params[e.id]) useStore.setState({ params: { ...s.params, [e.id]: p }, layers: { ...s.layers, [e.id]: Object.fromEntries(e.layers.map((l) => [l.key, l.def])) }, view: { ...s.view, [e.id]: e.views?.[0].key ?? '' } }); lab.load(e, p); };
/** Load the engine before the lab renders, so panels never see a half-open experiment. */
function enter(id: string) { const e = byId(id); if (useStore.getState().route === id && lab.def === e) return; if (e) openExperiment(e); else lab.dispose(); useStore.setState({ route: e ? id : '', pin: null }); }
/** Experiments import this module through the renderer, so the registry may only be read after start-up. */
export const startRouting = () => { enter(hash()); addEventListener('hashchange', () => enter(hash())); };
export const useT = () => { const lang = useStore((s) => s.lang); return (l: L) => l[lang === 'vi' ? 0 : 1]; };
