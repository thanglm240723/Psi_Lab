import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { EXPERIMENTS } from '../core/registry';
import { lab, useStore, useT } from '../core/store';
import { UI } from '../core/text';
import type { Experiment, L } from '../core/types';
import { Stage } from '../render/Stage';
import { Icon, IconBtn, Level, useRunner, useTick } from './bits';
import { Dock } from './Dock';
import { Side } from './Side';

const CATS: [Experiment['cat'], L][] = [['classical', UI.classical as L], ['quantum', UI.quantum as L], ['wave', UI.wave as L]];
function List({ cur }: { cur: string }) {
  const t = useT(), go = useStore((s) => s.go);
  return <nav className="scroll-y h-full p-2" aria-label={t(UI.experiments as L)}>{CATS.map(([c, l]) => <section key={c} className="mb-3"><h2 className="tech m-0 px-2.5 pt-2 pb-1 text-[15px] font-semibold text-mute">{t(l)}</h2><ul className="m-0 list-none p-0">{EXPERIMENTS.filter((e) => e.cat === c).map((e) => <li key={e.id}><button type="button" aria-current={cur === e.id ? 'page' : undefined} onClick={() => go(e.id)} className={`block w-full rounded-lg border-0 px-2.5 py-2 text-left text-[14.5px] leading-snug ${cur === e.id ? 'bg-cyan/15 text-cyan' : 'bg-transparent hover:bg-blue/15'}`}>{t(e.title)}</button></li>)}</ul></section>)}</nav>;
}
const KEYS: [string, L][] = [['Space', UI.play as L], ['.', UI.step as L], ['R', UI.restart as L], ['F', UI.full as L], ['H', UI.help as L]];
const MOUSE: L[] = [['Kéo nền trống để xoay camera, cuộn để phóng to, kéo chuột phải để di chuyển. Trên màn hình cảm ứng: một ngón xoay, hai ngón phóng và di chuyển.', 'Drag empty space to orbit, scroll to zoom, right-drag to pan. On touch: one finger orbits, two fingers zoom and pan.'], ['Kéo vật thể để tác động lên nó. Bấm vào một vật để biểu đồ theo dõi vật đó.', 'Drag objects to act on them. Click one and the charts follow it.'], ['Các nút tròn màu trên khung hình bật hoặc tắt từng lớp hiển thị, đồng thời là chú thích màu.', 'The coloured chips over the view switch layers on and off, and double as the colour legend.'], ['Kéo dòng thời gian để quay lại một thời điểm trước, rồi bấm Chạy để đi tiếp từ đó.', 'Drag the timeline to go back, then press Play to continue from there.'], ['Đường nét đứt mờ trên biểu đồ là lần chạy trước khi bạn đổi tham số.', 'Faint dashed curves on charts show the run before your last change.']];
function Help({ e }: { e: Experiment }) {
  const t = useT(), set = useStore((s) => s.set), r = useRef<HTMLButtonElement>(null); useEffect(() => r.current?.focus(), []);
  return <motion.div className="fixed inset-0 z-40 grid place-items-center bg-[#030712]/70 p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => set({ help: false })}><div role="dialog" aria-modal="true" aria-label={t(UI.help as L)} className="glass scroll-y max-h-full w-full max-w-[560px] p-5" onClick={(q) => q.stopPropagation()}>
    <div className="mb-3 flex items-center justify-between"><h2 className="tech m-0 text-2xl font-semibold">{t(UI.help as L)}</h2><button ref={r} type="button" className="btn ico" aria-label={t(UI.close as L)} onClick={() => set({ help: false })}><Icon n="close" /></button></div>
    {e.hint && <p className="mt-0 mb-3 text-cyan">{t(e.hint)}.</p>}<ul className="m-0 grid gap-2 pl-5">{MOUSE.map((m, i) => <li key={i}>{t(m)}</li>)}</ul>
    <dl className="mt-4 mb-0 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5">{KEYS.map(([k, l]) => <div key={k} className="contents"><dt><kbd className="num rounded-md border border-line bg-bg px-2 py-0.5">{k}</kbd></dt><dd className="m-0">{k === 'Space' ? `${t(UI.play as L)}, ${t(UI.pause as L).toLowerCase()}` : t(l)}</dd></div>)}</dl></div></motion.div>;
}
function Status() { const t = useT(); useTick(500); return lab.lag && lab.playing ? <span className="rounded-full bg-orange/15 px-3 py-1 text-[13px] text-orange">{t(UI.lag as L)}</span> : null; }

export function Lab({ exp: e }: { exp: Experiment }) {
  const t = useT(), s = useStore(), layers = s.layers[e.id] ?? {}, view = s.view[e.id] ?? e.views?.[0].key ?? '', free = useRef<HTMLDivElement>(null), [rect, setRect] = useState<any>(null), [hint, setHint] = useState(true); useRunner(lab);
  useEffect(() => { setHint(true); const i = setTimeout(() => setHint(false), 9000); return () => clearTimeout(i); }, [e]);
  useEffect(() => { const el = free.current!, m = () => { const r = el.getBoundingClientRect(); setRect({ l: r.left, t: r.top, w: r.width, h: r.height }); }, ro = new ResizeObserver(m); ro.observe(el); ro.observe(document.body); m(); return () => ro.disconnect(); }, []);
  const full = useCallback(() => { const d = document as any; (d.fullscreenElement ? d.exitFullscreen() : document.documentElement.requestFullscreen?.())?.catch?.(() => {}); }, []);
  useEffect(() => { const k = (q: KeyboardEvent) => { const el = q.target as HTMLElement; if (/INPUT|SELECT|TEXTAREA/.test(el.tagName) && (el as HTMLInputElement).type !== 'range') return; if (q.ctrlKey || q.metaKey || q.altKey) return; if (q.key === ' ') { if (el.tagName === 'BUTTON') return; q.preventDefault(); lab.play(); } else if (q.key === '.') lab.stepOnce(); else if (q.key === 'r' || q.key === 'R') lab.rebuild(lab.p); else if (q.key === 'f' || q.key === 'F') full(); else if (q.key === 'h' || q.key === 'H') s.set({ help: !useStore.getState().help }); else if (q.key === 'Escape') s.set({ help: false }); }; addEventListener('keydown', k); return () => removeEventListener('keydown', k); }, []);
  const set = useStore((q) => q.setParam), ready = lab.sim && lab.def === e, Flat = e.views?.find((v) => v.key === view)?.flat ? e.Flat : undefined, topic = s.topic[e.id] ?? e.calc?.topics[0].key ?? '';
  return <main className="fixed inset-0 overflow-hidden">
    <div className="absolute inset-0"><Stage runner={lab} def={e} layers={layers} view={view} free={rect} set={set} noGL={t(UI.noGL as L)} /></div>
    {Flat && ready && <div className="absolute inset-0 bg-bg"><Flat sim={lab.sim} topic={topic} free={rect} /></div>}
    <div className="lab">
      <header className="glass flex flex-wrap items-center gap-2 px-2.5 py-2" style={{ gridArea: 'top' }}>
        <button type="button" className="btn border-transparent bg-transparent px-2" onClick={() => { location.hash = ''; }} aria-label={t(UI.home as L)} title={t(UI.home as L)}><Mark /><span className="tech hidden text-lg font-semibold xl:inline">PsiLab</span></button>
        <IconBtn n="list" label={t(UI.experiments as L)} on={s.left} onClick={() => s.set({ left: !s.left })} />
        <div className="flex-1 basis-20"><h1 className="tech m-0 truncate text-[17px] leading-tight font-semibold sm:text-xl">{t(e.title)}</h1><div className="hidden sm:block"><Level l={e.level} /></div></div>
        {e.views && <div className="scroll-x order-last flex w-full gap-1 lg:order-none lg:w-auto" role="group">{e.views.map((v) => <button key={v.key} type="button" className="btn shrink-0 px-2.5 text-[13.5px]" aria-pressed={view === v.key} onClick={() => useStore.setState((q) => ({ view: { ...q.view, [e.id]: v.key }, ...(v.flat && e.calc ? { tab: 'calc' as const, right: true } : {}) }))}>{t(v.label)}</button>)}</div>}
        <label className="hidden items-center gap-2 text-[13px] text-mute xl:flex">{t(UI.quality as L)}<select id="quality" className="field min-h-9 w-[100px]" value={s.quality} onChange={(q) => s.set({ quality: q.target.value as any, tier: 2 })}><option value="auto">{t(UI.qauto as L)}</option><option value="high">{t(UI.qhigh as L)}</option><option value="low">{t(UI.qlow as L)}</option></select></label>
        <button type="button" className="btn hidden sm:inline-flex" onClick={() => s.set({ lang: s.lang === 'vi' ? 'en' : 'vi' })}>{t(UI.lang as L)}</button>
        <button type="button" className="btn ico sm:hidden" aria-label={t(UI.lang as L)} onClick={() => s.set({ lang: s.lang === 'vi' ? 'en' : 'vi' })}><Icon n="lang" /></button>
        <IconBtn n="help" label={t(UI.help as L)} onClick={() => s.set({ help: true })} /><IconBtn n="full" className="hidden sm:inline-flex" label={t(UI.full as L)} onClick={full} />
        <IconBtn n="sliders" label={t(UI.params as L)} on={s.right} onClick={() => s.set({ right: !s.right })} />
      </header>
      <AnimatePresence initial={false}>{s.left && <motion.aside key="l" className="glass drawer w-[250px] overflow-hidden" style={{ gridArea: 'left' }} initial={{ opacity: 0, x: -24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24, transition: { duration: 0.12 } }}><List cur={e.id} /></motion.aside>}</AnimatePresence>
      <div className="free" ref={free}>
        <div className="pointer-events-auto flex flex-wrap gap-1.5 max-sm:flex-nowrap max-sm:overflow-x-auto">{!Flat && e.layers.map((l) => <button key={l.key} type="button" aria-pressed={!!layers[l.key]} onClick={() => s.toggleLayer(l.key)} className={`flex shrink-0 items-center gap-2 rounded-full border px-2.5 py-1 text-[13px] ${layers[l.key] ? 'border-line bg-deep/80 text-ink' : 'border-line/50 bg-deep/40 text-mute line-through decoration-1'}`}><i className="h-2.5 w-2.5 rounded-full" style={{ background: layers[l.key] ? l.color ?? '#6d83ad' : 'transparent', border: `1.5px solid ${l.color ?? '#6d83ad'}` }} />{t(l.label)}</button>)}</div>
        <div className="absolute inset-x-0 bottom-0 grid justify-items-center gap-2 text-center">{!ready && !lab.error && <span className="glass px-4 py-2 text-sm">{t(UI.loading as L)}</span>}{lab.error && <span className="glass max-w-md px-4 py-2 text-sm text-orange">{t(UI.failed as L)} {lab.error}</span>}<Status />{ready && hint && e.hint && <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="glass px-4 py-1.5 text-sm">{t(e.hint)}</motion.span>}</div>
      </div>
      <AnimatePresence initial={false}>{s.right && <motion.aside key="r" className="glass w-full overflow-hidden max-lg:max-h-[42vh] lg:w-[332px]" style={{ gridArea: 'right', display: 'flex', flexDirection: 'column' }} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 24, transition: { duration: 0.12 } }}><Side e={e} /></motion.aside>}</AnimatePresence>
      <div style={{ gridArea: 'dock' }}><Dock key={e.id} e={e} /></div>
    </div>
    <AnimatePresence>{s.help && <Help key="h" e={e} />}</AnimatePresence>
  </main>;
}
export const Mark = ({ s = 26 }: { s?: number }) => <svg width={s} height={s} viewBox="0 0 32 32" aria-hidden="true"><path d="M2 16c3 0 3-9 6-9s3 18 6 18 3-22 6-22 3 17 5 17 2-4 5-4" fill="none" stroke="#46dcff" strokeWidth="2.6" strokeLinecap="round" /></svg>;
