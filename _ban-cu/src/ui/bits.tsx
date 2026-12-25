import { useEffect, useMemo, useReducer, useState, useSyncExternalStore, type ReactNode } from 'react';
import katex from 'katex';
import { UI } from '../core/text';
import { useT } from '../core/store';
import type { Runner } from '../core/runner';
import type { L, Param } from '../core/types';

const P: Record<string, string> = {
  play: 'M7 4.5v15l12-7.5z', pause: 'M7 5h3.5v14H7zM13.5 5H17v14h-3.5z', restart: 'M5 12a7 7 0 1 0 2.3-5.2M5 4v4.5h4.5', step: 'M6 5v14l9-7zM17 5h2v14h-2z', help: 'M9.2 9a2.9 2.9 0 1 1 4.2 2.6c-1 .5-1.4 1-1.4 2.1M12 17.2v.1', full: 'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5', list: 'M4 6h16M4 12h16M4 18h10', sliders: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 4.5v5M9 14.5v5', chart: 'M4 20V4M4 20h16M7 15l4-5 3 3 5-7', close: 'M6 6l12 12M18 6L6 18', back: 'M14 6l-6 6 6 6', fwd: 'M10 6l6 6-6 6', down: 'M6 10l6 6 6-6', up: 'M6 14l6-6 6 6', lang: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18',
};
const solid = new Set(['play', 'pause', 'step']);
export const Icon = ({ n, s = 20 }: { n: string; s?: number }) => <svg width={s} height={s} viewBox="0 0 24 24" fill={solid.has(n) ? 'currentColor' : 'none'} stroke={solid.has(n) ? 'none' : 'currentColor'} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={P[n]} /></svg>;
export const IconBtn = ({ n, label, onClick, on, className = '' }: { n: string; label: string; onClick: () => void; on?: boolean; className?: string }) => <button type="button" className={`btn ico ${className}`} aria-label={label} title={label} aria-pressed={on} onClick={onClick}><Icon n={n} /></button>;

export function Tex({ t, block }: { t: string; block?: boolean }) { const h = useMemo(() => katex.renderToString(t, { displayMode: block, throwOnError: false }), [t, block]); return <span dangerouslySetInnerHTML={{ __html: h }} />; }
/** Re-render when the runner changes identity-level state. */
export const useRunner = (r: Runner) => useSyncExternalStore(r.subscribe, r.snapshot);
/** Re-render at a fixed low rate for text readouts, independent of the render loop. */
export function useTick(ms = 120) { const [, f] = useReducer((x: number) => x + 1, 0); useEffect(() => { const i = setInterval(f, ms); return () => clearInterval(i); }, [ms]); }

const dec = (s: number) => Math.max(0, Math.min(6, (String(s).split('.')[1] ?? '').length));
export function ParamControl({ q, value, set, compact }: { q: Param; value: any; set: (v: any) => void; compact?: boolean }) {
  const t = useT(), [txt, setTxt] = useState<string | null>(null), id = 'p-' + q.key, sub = !compact && <p className="m-0 mt-0.5 text-[13px] leading-snug text-mute">{t(q.desc)}</p>;
  if (q.type === 'select') return <div><label htmlFor={id} className="mb-1 block text-sm">{t(q.label)}</label><select id={id} className="field" value={value} onChange={(e) => set(e.target.value)}>{q.options.map((o) => <option key={o.v} value={o.v}>{t(o.label)}</option>)}</select>{sub}</div>;
  if (q.type === 'bool') return <div><div className="flex items-center justify-between gap-3"><label htmlFor={id} className="text-sm">{t(q.label)}</label><button id={id} type="button" role="switch" aria-checked={!!value} aria-label={t(q.label)} className="switch" onClick={() => set(!value)} /></div>{sub}</div>;
  const d = dec(q.step), clamp = (v: number) => Math.min(q.max, Math.max(q.min, v)), commit = () => { if (txt !== null) { const v = parseFloat(txt.replace(',', '.')); if (isFinite(v)) set(clamp(v)); setTxt(null); } };
  return <div><div className="flex items-center gap-2"><label htmlFor={id} className="flex-1 text-sm leading-tight">{t(q.label)}{q.sym && !compact && <span className="ml-1.5 text-mute"><Tex t={q.sym} /></span>}</label>
    <input className="numin" inputMode="decimal" aria-label={t(q.label)} value={txt ?? Number(value).toFixed(d)} onChange={(e) => setTxt(e.target.value)} onBlur={commit} onKeyDown={(e) => { if (e.key === 'Enter') commit(); if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); setTxt(null); set(clamp(+(value + (e.key === 'ArrowUp' ? q.step : -q.step)).toFixed(6))); } }} />
    {!compact && <span className="num w-12 text-[13px] text-mute">{q.unit}</span>}</div>
    <input id={id} type="range" min={q.min} max={q.max} step={q.step} value={value} style={{ '--v': `${((value - q.min) / (q.max - q.min)) * 100}%` } as any} onChange={(e) => set(+e.target.value)} />{sub}</div>;
}
export const LV = (l: 1 | 2 | 3): L => [UI.lv1, UI.lv2, UI.lv3][l - 1] as L;
/** Difficulty as one to three filled bars. */
export const Level = ({ l }: { l: 1 | 2 | 3 }) => { const t = useT(); return <span className="inline-flex items-center gap-1.5 text-[13px] text-mute"><span className="flex items-end gap-[3px]" aria-hidden="true">{[1, 2, 3].map((i) => <i key={i} className="block w-[4px] rounded-[1px]" style={{ height: 4 + i * 3, background: i <= l ? '#ff9f45' : '#2a3f74' }} />)}</span>{t(LV(l))}</span>; };
export const Empty = ({ children }: { children: ReactNode }) => <p className="m-0 rounded-lg border border-dashed border-line p-3 text-sm text-mute">{children}</p>;
