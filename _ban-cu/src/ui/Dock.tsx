import { useState } from 'react';
import { fmt, LiveChart } from '../charts/LiveChart';
import { lab, useStore, useT } from '../core/store';
import { UI } from '../core/text';
import type { Experiment } from '../core/types';
import { Icon, IconBtn, useRunner, useTick } from './bits';

const SPEEDS = [0.05, 0.1, 0.25, 0.5, 1, 2, 4];
function Readouts({ e }: { e: Experiment }) { const t = useT(); useTick(110); return <dl className="scroll-y m-0 grid h-full content-start gap-x-4 pr-2 text-[13px] sm:grid-cols-1">{e.readouts.map((r) => <div key={r.key} className="flex items-baseline justify-between gap-3 border-b border-line/40 py-[3px]"><dt className="truncate text-mute" title={t(r.label)}>{t(r.label)}</dt><dd className="num m-0 text-[15px] whitespace-nowrap">{fmt(lab.last[r.key], r.digits ?? 3)}{r.unit && <span className="ml-1 text-[13px] text-mute">{r.unit}</span>}</dd></div>)}</dl>; }
function Timeline({ e }: { e: Experiment }) {
  const t = useT(); useTick(90); const sim = lab.sim, f = lab.progress(), h = lab.hist.t, live = lab.cursor < 0;
  return <div className="flex flex-1 items-center gap-2"><span className="num w-[92px] shrink-0 text-right text-[15px]">{sim ? fmt(sim.t, 2) : '–'} <span className="text-[13px] text-mute">{typeof e.timeUnit === 'string' ? e.timeUnit : t(e.timeUnit)}</span></span>
    <input id="timeline" type="range" min={0} max={1} step={0.001} value={f} aria-label={t(UI.timeline)} title={h.length ? `${fmt(h[0], 2)} … ${fmt(h[h.length - 1], 2)}` : ''} style={{ '--v': `${f * 100}%`, '--c': live ? '#46dcff' : '#ff9f45' } as any} onChange={(q) => lab.seek(+q.target.value)} />
    <button type="button" className={`btn min-h-8 shrink-0 px-2.5 text-[13px] ${live ? 'opacity-50' : ''}`} disabled={live} onClick={() => lab.seek(1)}>{t(UI.live)}</button></div>;
}
export function Dock({ e }: { e: Experiment }) {
  const t = useT(), dock = useStore((s) => s.dock), set = useStore((s) => s.set), [sp, setSp] = useState(lab.speed); useRunner(lab);
  return <div className="glass px-3 py-2">
    <div className="flex flex-wrap items-center gap-2">
      <button type="button" className="btn cta min-h-[40px] w-[46px] p-0" aria-label={t(lab.playing ? UI.pause : UI.play)} title={`${t(lab.playing ? UI.pause : UI.play)} (Space)`} onClick={() => lab.play()}><Icon n={lab.playing ? 'pause' : 'play'} /></button>
      <IconBtn n="step" label={t(UI.step) + ' (.)'} onClick={() => lab.stepOnce()} /><IconBtn n="restart" label={t(UI.restart) + ' (R)'} onClick={() => lab.rebuild(lab.p)} />
      <label className="flex items-center gap-2 text-[13px] text-mute"><span className="hidden sm:inline">{t(UI.speed)}</span><select id="speed" className="field num min-h-9 w-[76px]" value={sp} aria-label={t(UI.speed)} onChange={(q) => { lab.speed = +q.target.value; setSp(lab.speed); }}>{SPEEDS.map((v) => <option key={v} value={v}>{v}×</option>)}</select></label>
      <div className="order-last flex flex-[1_1_300px]"><Timeline e={e} /></div>
      <button type="button" className="btn ml-auto" aria-pressed={dock} onClick={() => set({ dock: !dock })}><Icon n="chart" s={18} /><span className="hidden md:inline">{t(UI.charts)}</span></button>
    </div>
    {dock && <div className="mt-2 flex h-[clamp(128px,22vh,190px)] gap-3 border-t border-line/60 pt-2"><div className="hidden w-[262px] shrink-0 md:block"><Readouts e={e} /></div><div className="scroll-x flex flex-1 gap-3">{e.charts.map((c) => <LiveChart key={e.id + c.key} chart={c} runner={lab} />)}<div className="w-[250px] shrink-0 md:hidden"><Readouts e={e} /></div></div></div>}
  </div>;
}
