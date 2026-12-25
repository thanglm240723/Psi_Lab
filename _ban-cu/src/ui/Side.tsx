import { useState } from 'react';
import { fmt } from '../charts/LiveChart';
import { lab, useStore, useT } from '../core/store';
import { UI } from '../core/text';
import { defaults, type Experiment, type L } from '../core/types';
import { Empty, ParamControl, Tex, useRunner, useTick } from './bits';

const H = ({ children }: { children: string }) => <h3 className="tech m-0 mb-2 text-[17px] font-semibold">{children}</h3>;
function Params({ e }: { e: Experiment }) {
  const t = useT(), s = useStore(), p = s.params[e.id] ?? defaults(e), pi = s.preset[e.id] ?? -1; useRunner(lab);
  return <div className="grid gap-5">
    <section><H>{t(UI.presets)}</H><div className="flex flex-wrap gap-1.5">{e.presets.map((q, i) => <button key={i} type="button" className="btn min-h-8 px-2.5 text-[13px]" aria-pressed={pi === i} onClick={() => s.applyPreset(i)}>{t(q.name)}</button>)}</div>{pi >= 0 && <p className="mt-2 mb-0 text-sm text-cyan">{t(e.presets[pi].note)}</p>}</section>
    {e.actions && <section><H>{t(UI.actions)}</H><div className="flex flex-wrap gap-1.5">{e.actions.map((a) => <button key={a.key} type="button" title={t(a.tip)} className="btn" disabled={!lab.sim} onClick={() => { if (lab.sim) { if (lab.cursor >= 0) lab.play(lab.playing); a.run(lab.sim); lab.last = lab.sim.read(); lab.emit(); } }}>{t(a.label)}</button>)}</div></section>}
    <section><div className="mb-1 flex items-baseline justify-between"><H>{t(UI.params)}</H><button type="button" className="border-0 bg-transparent p-1 text-[13px] text-mute underline underline-offset-3 hover:text-ink" onClick={s.resetParams}>{t(UI.defaults)}</button></div>
      <div className="grid gap-4">{e.params.filter((q) => !q.when || q.when(p)).map((q) => <ParamControl key={q.key} q={q} value={p[q.key]} set={(v) => s.setParam(q.key, v)} />)}</div></section>
  </div>;
}
/** Formula, substitution and result for the live state. Refreshed a few times a second, not per frame. */
function Working({ e }: { e: Experiment }) {
  const t = useT(), c = e.calc!, topic = useStore((s) => s.topic[e.id]) ?? c.topics[0].key; useTick(140); useRunner(lab);
  return <div className="grid gap-3">
    <div className="flex flex-wrap gap-1.5" role="group" aria-label={t(UI.calc)}>{c.topics.map((q) => <button key={q.key} type="button" className="btn min-h-8 px-2.5 text-[13px]" aria-pressed={topic === q.key} onClick={() => useStore.setState((s) => ({ topic: { ...s.topic, [e.id]: q.key } }))}>{t(q.label)}</button>)}</div>
    {lab.sim && lab.def === e && c.steps(topic, lab.sim).map((q, i) => 'note' in q ? <p key={i} className="m-0 text-sm text-mute">{t(q.note)}</p> : <section key={i} className="border-b border-line/60 pb-3">
      <h4 className="m-0 mb-1 text-[13.5px] font-normal text-mute">{t(q.label)}</h4><div className="overflow-x-auto overflow-y-hidden py-0.5"><Tex t={q.tex} /></div>
      <div className="mt-1 flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5"><span className="max-w-full overflow-x-auto overflow-y-hidden whitespace-nowrap py-0.5 text-[14px] text-mute"><Tex t={'= ' + q.sub} /></span><b className={`num ml-auto shrink-0 font-semibold ${q.key ? 'text-[19px] text-cyan' : 'text-[16px]'}`}>= {q.res}</b></div>
      {q.bar !== undefined && <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-deep"><i className="block h-full rounded-full bg-cyan" style={{ width: `${Math.max(0, Math.min(1, q.bar || 0)) * 100}%` }} /></div>}</section>)}
  </div>;
}
function Learn({ e }: { e: Experiment }) {
  const t = useT(), l = e.learn, [open, setOpen] = useState<Record<number, boolean>>({});
  return <article className="grid gap-6 text-[15px]">
    <section><H>{t(UI.what)}</H>{l.what.map((w, i) => <p key={i} className="mt-0 mb-2.5">{t(w)}</p>)}</section>
    <section><H>{t(UI.formulas)}</H><div className="grid gap-3">{l.formulas.map((f, i) => <div key={i}><Tex t={f.tex} block /><p className="m-0 text-sm text-mute">{t(f.note)}</p></div>)}</div></section>
    <section><H>{t(UI.steps)}</H><ol className="m-0 grid list-decimal gap-1.5 pl-5">{l.steps.map((w, i) => <li key={i}>{t(w)}</li>)}</ol></section>
    <section><H>{t(UI.questions)}</H><div className="grid gap-3">{l.questions.map((q, i) => <div key={i}><p className="m-0 mb-1.5">{t(q.q)}</p>{open[i] ? <p className="m-0 text-cyan">{t(q.a)}</p> : <button type="button" className="btn min-h-8 text-[13px]" onClick={() => setOpen({ ...open, [i]: true })}>{t(UI.showA)}</button>}</div>)}</div></section>
    <section><H>{t(UI.meaning)}</H><dl className="m-0 grid gap-2">{e.params.map((q) => <div key={q.key}><dt className="font-medium">{t(q.label)} {q.sym && <span className="text-mute"><Tex t={q.sym} /></span>}</dt><dd className="m-0 text-sm text-mute">{t(q.desc)}</dd></div>)}</dl></section>
    <section><H>{t(UI.honest)}</H><p className="mt-0 mb-3">{t(l.reality)}</p><dl className="m-0 grid gap-2 text-sm">{([[UI.assume, l.assume], [UI.method, l.method], [UI.units, l.units]] as [L, L][]).map(([a, b], i) => <div key={i}><dt className="font-medium">{t(a)}</dt><dd className="m-0 text-mute">{t(b)}</dd></div>)}</dl></section>
  </article>;
}
function Compare({ e }: { e: Experiment }) {
  const t = useT(), s = useStore(), pin = s.pin; useTick(200);
  const cur = s.params[e.id] ?? defaults(e); const show = (k: string, v: any) => { const q = e.params.find((x) => x.key === k)!; return q.type === 'select' ? t(q.options.find((o) => o.v === v)!.label) : q.type === 'bool' ? t(v ? UI.on : UI.off) : `${+Number(v).toFixed(4)} ${q.unit ?? ''}`; };
  const diff = pin ? e.params.filter((q) => pin.p[q.key] !== cur[q.key]) : [];
  return <div className="grid gap-5">
    <div className="flex flex-wrap gap-2"><button type="button" className="btn" onClick={s.doPin}>{t(UI.pinNow)}</button>{pin && <button type="button" className="btn" onClick={() => s.set({ pin: null })}>{t(UI.pinClear)}</button>}</div>
    <div className="flex items-center justify-between gap-3 text-sm"><span>{t(UI.autoPin)}</span><button type="button" role="switch" aria-checked={s.autoPin} aria-label={t(UI.autoPin)} className="switch" onClick={() => s.set({ autoPin: !s.autoPin })} /></div>
    {!pin ? <Empty>{t(UI.pinEmpty)}</Empty> : <>
      <section><H>{t(UI.changed)}</H>{diff.length ? <ul className="m-0 grid list-none gap-1.5 p-0 text-sm">{diff.map((q) => <li key={q.key}>{t(q.label)}: <span className="num text-mute">{show(q.key, pin.p[q.key])}</span> <Arrow /> <span className="num text-cyan">{show(q.key, cur[q.key])}</span></li>)}</ul> : <p className="m-0 text-sm text-mute">{t(UI.none)}</p>}</section>
      <table className="w-full border-collapse text-sm"><thead><tr className="text-left text-mute"><th className="pb-1.5 font-normal">{t(UI.quantity)}</th><th className="pb-1.5 text-right font-normal">{t(UI.before)}</th><th className="pb-1.5 text-right font-normal">{t(UI.after)}</th></tr></thead>
        <tbody>{[['t', ['Thời gian', 'Time'], typeof e.timeUnit === 'string' ? e.timeUnit : t(e.timeUnit), 2] as const, ...e.readouts.map((r) => [r.key, r.label, r.unit, r.digits ?? 3] as const)].map(([k, l, u, d]) => { const a = k === 't' ? pin.t : pin.read[k], b = k === 't' ? lab.sim?.t ?? 0 : lab.last[k], ch = Math.abs(a - b) > 1e-3 * Math.max(Math.abs(a), Math.abs(b), 1e-9); return <tr key={k} className="border-t border-line/60"><td className="py-1.5 pr-2 leading-tight">{t(l as L)}{u && <span className="text-mute"> {u}</span>}</td><td className="num py-1.5 text-right text-mute">{fmt(a, d)}</td><td className={`num py-1.5 pl-2 text-right ${ch ? 'text-cyan' : ''}`}>{fmt(b, d)}</td></tr>; })}</tbody></table>
    </>}
  </div>;
}
const Arrow = () => <svg width="14" height="10" viewBox="0 0 14 10" className="inline" aria-hidden="true"><path d="M1 5h11M8 1l4 4-4 4" fill="none" stroke="#9db0d6" strokeWidth="1.4" /></svg>;
export function Side({ e }: { e: Experiment }) {
  const t = useT(), want = useStore((s) => s.tab), tab = want === 'calc' && !e.calc ? 'params' : want, set = useStore((s) => s.set), T = [['params', UI.params], ...(e.calc ? [['calc', UI.calc] as const] : []), ['learn', UI.learn], ['compare', UI.compare]] as const;
  return <div className="flex h-full flex-col"><div role="tablist" className="flex border-b border-line/70 px-2">{T.map(([k, l]) => <button key={k} role="tab" type="button" aria-selected={tab === k} className={`tech relative flex-auto border-0 bg-transparent px-1 py-3 text-[15px] whitespace-nowrap font-medium ${tab === k ? 'text-ink' : 'text-mute hover:text-ink'}`} onClick={() => set({ tab: k })}>{t(l as L)}{tab === k && <i className="absolute inset-x-3 bottom-[-1px] h-0.5 bg-cyan" />}</button>)}</div>
    <div role="tabpanel" className="scroll-y flex-1 p-4" key={tab + e.id}>{tab === 'params' ? <Params e={e} /> : tab === 'calc' ? <Working e={e} /> : tab === 'learn' ? <Learn e={e} /> : <Compare e={e} />}</div></div>;
}
