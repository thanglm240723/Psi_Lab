import { useEffect, useMemo, useRef, useState } from 'react';
import { EXPERIMENTS, byId } from '../core/registry';
import { Runner } from '../core/runner';
import { useStore, useT } from '../core/store';
import { UI } from '../core/text';
import { defaults, type Experiment, type L } from '../core/types';
import { Stage } from '../render/Stage';
import { Icon, Level, ParamControl, useRunner } from '../ui/bits';
import { Mark } from '../ui/Lab';

const HERO = [{ id: 'wave-2d', keys: ['slit', 'sep'], cam: [-6.5, 6, 10] }, { id: 'double-pendulum', keys: ['copies', 'g'], cam: [2.5, 0.5, 13] }, { id: 'gravity', keys: ['M', 'vf'], cam: [1, 8.5, 11.5] }, { id: 'orbital', keys: ['n', 'l', 'm'], cam: [6, 3.4, 9] }] as const;
const thumbs = import.meta.glob<string>('../assets/thumbs/*.jpg', { eager: true, query: '?url', import: 'default' });
const thumb = (id: string) => thumbs[`../assets/thumbs/${id}.jpg`];
const T = {
  h1: ['Kéo một hành tinh. Đo một electron.', 'Drag a planet. Measure an electron.'] as L,
  sub: ['Phòng thí nghiệm vật lý ảo với 20 thí nghiệm 3D. Bạn thay đổi điều kiện, phương trình được giải lại ngay trước mắt.', 'A virtual physics lab with 20 experiments in 3D. You change the conditions, the equations are solved again in front of you.'] as L,
  pick: ['Chọn mô hình', 'Choose a model'] as L, open: ['Mở thí nghiệm này', 'Open this experiment'] as L,
  fields: ['Ba thế giới, ba bộ quy tắc', 'Three worlds, three sets of rules'] as L,
  feat: ['Bắt đầu từ sáu thí nghiệm này', 'Start with these six'] as L, every: ['Toàn bộ thí nghiệm', 'Every experiment'] as L,
  trust: ['Đường cong nào cũng là kết quả tính', 'Every curve is computed'] as L,
  trust2: ['Không có hoạt cảnh dựng sẵn. Các bộ giải được kiểm tra tự động với nghiệm giải tích và định luật bảo toàn. Vài phép kiểm tra:', 'Nothing is pre-animated. The solvers are tested automatically against exact solutions and conservation laws. A few of the checks:'] as L,
  end: ['Chọn một thí nghiệm rồi làm hỏng nó', 'Pick an experiment and break it'] as L,
  foot: ['Mỗi thí nghiệm ghi rõ giả định, đơn vị, phương pháp tính và chỗ khác với thực tế trong mục Bài học.', 'Each experiment states its assumptions, units, numerical method and limits under Lesson.'] as L,
};
const FIELD: [Experiment['cat'], L, L, string, string][] = [
  ['classical', UI.classical as L, ['Lực, va chạm, dao động và quỹ đạo. Mọi thứ có vị trí và vận tốc xác định, vậy mà ba ngôi sao là đủ để không ai đoán được.', 'Forces, collisions, oscillations and orbits. Everything has a definite place and speed, yet three stars are enough to defeat prediction.'], 'gravity', '#ff9f45'],
  ['quantum', UI.quantum as L, ['Hạt đi qua hai khe, chui qua tường và chỉ quyết định vị trí khi bị đo. Bạn tự bấm nút đo.', 'Particles pass two slits, slip through walls and settle on a position only when measured. You press the button.'], 'orbital', '#a27bff'],
  ['wave', UI.wave as L, ['Phần thực, phần ảo, biên độ và pha hiện ra trong không gian ba chiều, từ mặt nước tới sóng electron.', 'Real part, imaginary part, amplitude and phase in three dimensions, from water ripples to electron waves.'], 'wave-packet', '#46dcff'],
];
const CHECKS: [string, L][] = [['10^−8', ['sai số năng lượng tối đa của quỹ đạo sau 20 năm mô phỏng', 'maximum orbital energy error after 20 simulated years']], ['0,012', ['chênh lệch tối đa giữa xác suất xuyên hầm mô phỏng và lý thuyết', 'largest gap between simulated and theoretical tunnelling probability']], ['0,5 ħ', ['tích Δx·Δp của gói Gauss, đúng giới hạn Heisenberg', 'Δx·Δp of a Gaussian packet, exactly the Heisenberg limit']], ['10^−10', ['sai lệch động lượng tối đa sau va chạm', 'largest momentum drift after a collision']]];

function Hero() {
  const t = useT(), [i, setI] = useState(0), h = HERO[i], base = byId(h.id)!, runner = useMemo(() => new Runner(), []), [p, setP] = useState(defaults(base)), box = useRef<HTMLDivElement>(null), hero = useRef<HTMLElement>(null), [rect, setRect] = useState<any>(null), go = useStore((s) => s.go); useRunner(runner);
  const def = useMemo(() => ({ ...base, camera: { ...base.camera, pos: [...h.cam] as [number, number, number] } }), [base]), layers = useMemo(() => Object.fromEntries(base.layers.map((l) => [l.key, l.def && !['grid', 'force'].includes(l.key)])), [base]);
  useEffect(() => { const q = defaults(base); setP(q); runner.load(def, q); }, [def]); useEffect(() => () => runner.dispose(), []);
  useEffect(() => { const m = () => { if (!box.current || !hero.current) return; const a = box.current.getBoundingClientRect(), b = hero.current.getBoundingClientRect(); setRect({ l: a.left - b.left, t: a.top - b.top, w: a.width, h: a.height }); }; const ro = new ResizeObserver(m); ro.observe(hero.current!); ro.observe(box.current!); return () => ro.disconnect(); }, []);
  // The 2D packet leaves the box after a while: relaunch the same initial state so the hero keeps going.
  useEffect(() => { if (h.id !== 'wave-2d') return; const k = setInterval(() => { if ((runner.sim as any)?.s?.inside < 0.25) runner.rebuild(runner.p); }, 700); return () => clearInterval(k); }, [h.id]);
  const set = (k: string, v: any) => { setP((q) => ({ ...q, [k]: v })); runner.setParam(k, v); };
  return <section ref={hero} className="relative flex min-h-[640px] flex-col overflow-hidden" style={{ height: 'min(100vh, 940px)' }}>
    <div className="absolute inset-0"><Stage runner={runner} def={def} layers={layers} view={base.views?.[0].key ?? ''} free={rect} set={set} noGL={t(UI.noGL as L)} /></div>
    <div className="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-bg to-transparent" />
    <Nav />
    <div className="pointer-events-none relative mx-auto grid w-full max-w-[1320px] flex-1 grid-rows-[minmax(0,1fr)_auto] gap-4 px-4 pb-6 sm:px-8 lg:grid-cols-[minmax(0,540px)_minmax(0,1fr)] lg:grid-rows-1 lg:pb-12">
      <div className="order-2 self-end lg:order-1 lg:self-center"><h1 className="tech m-0 text-[clamp(32px,4.3vw,56px)] leading-[1.08] font-semibold" style={{ fontStretch: '100%' }}>{t(T.h1).split('. ').map((s, k) => <span key={k} className="block">{k ? s : s + '.'}</span>)}</h1><p className="mt-4 mb-6 max-w-[46ch] text-[17px] text-[#c6d4f2]">{t(T.sub)}</p>
        <div className="pointer-events-auto flex flex-wrap gap-3"><button type="button" className="btn cta" onClick={() => go('newton')}>{t(UI.start as L)}</button><a className="btn min-h-12 px-5 text-[16px] text-ink no-underline" href="#all" onClick={(e) => { e.preventDefault(); document.getElementById('all')?.scrollIntoView({ behavior: 'smooth' }); }}>{t(UI.browse as L)}</a></div></div>
      <div ref={box} className="relative order-1 min-h-[220px] lg:order-2"><div className="pointer-events-auto glass absolute right-0 bottom-0 w-full max-w-[330px] p-3 max-lg:hidden">{picker(true)}</div></div>
      <div className="pointer-events-auto glass order-3 p-3 lg:hidden">{picker(false)}</div>
    </div>
  </section>;
  function picker(sliders: boolean) {
    return <><div className="scroll-x flex gap-1.5" role="group" aria-label={t(T.pick)}>{HERO.map((q, j) => <button key={q.id} type="button" className="btn h-auto shrink-0 flex-1 p-1" aria-pressed={i === j} title={t(byId(q.id)!.title)} aria-label={t(byId(q.id)!.title)} onClick={() => setI(j)}>{thumb(q.id) ? <img src={thumb(q.id)} alt="" className="h-11 w-full rounded-md object-cover" /> : q.id}</button>)}</div>
      <p className="mt-2.5 mb-2 text-sm text-mute">{base.hint && t(base.hint)}</p>{sliders && <div className="grid gap-1">{h.keys.map((k) => { const q = base.params.find((x) => x.key === k)!; return <ParamControl key={h.id + k} compact q={q} value={p[k] ?? q.def} set={(v) => set(k, v)} />; })}</div>}
      <button type="button" className="btn mt-2 w-full" onClick={() => go(h.id)}>{t(T.open)}</button></>;
  }
}
function Nav() { const t = useT(), lang = useStore((s) => s.lang), set = useStore((s) => s.set), go = useStore((s) => s.go); return <header className="relative z-10 mx-auto flex w-full max-w-[1320px] items-center gap-3 px-4 py-4 sm:px-8"><Mark s={32} /><span className="tech flex-1 text-2xl font-semibold">PsiLab</span><button type="button" className="btn" onClick={() => set({ lang: lang === 'vi' ? 'en' : 'vi' })}>{t(UI.lang as L)}</button><button type="button" className="btn hidden sm:inline-flex" onClick={() => go('newton')}>{t(UI.start as L)}</button></header>; }
function Card({ e, big }: { e: Experiment; big?: boolean }) {
  const t = useT(), go = useStore((s) => s.go);
  return <a href={'#' + e.id} onClick={(q) => { q.preventDefault(); go(e.id); scrollTo(0, 0); }} className="group block text-ink no-underline"><div className={`overflow-hidden rounded-xl border border-line/60 bg-deep transition-colors group-hover:border-cyan ${big ? 'aspect-[16/10]' : 'aspect-[16/9]'}`}>{thumb(e.id) && <img src={thumb(e.id)} alt="" loading="lazy" className="h-full w-full object-cover" />}</div><h3 className={`tech mt-3 mb-1 font-semibold group-hover:text-cyan ${big ? 'text-[21px] leading-tight' : 'text-[17px] leading-tight'}`}>{t(e.title)}</h3><p className="m-0 mb-1.5 text-[15px] text-[#b9c8ea]">{t(e.short)}</p><Level l={e.level} /></a>;
}
export function Home() {
  const t = useT(), lang = useStore((s) => s.lang), go = useStore((s) => s.go), [lv, setLv] = useState(0), [cat, setCat] = useState(''), wrap = 'mx-auto max-w-[1320px] px-4 sm:px-8', H2 = 'tech m-0 text-[clamp(28px,3.4vw,42px)] leading-[1.1] font-semibold text-balance';
  const list = EXPERIMENTS.filter((e) => (!lv || e.level === lv) && (!cat || e.cat === cat));
  return <><Hero /><main>
    <section className={`${wrap} pt-16 pb-20`}><h2 className={H2}>{t(T.fields)}</h2><div className="mt-9 grid gap-10 md:grid-cols-3">{FIELD.map(([c, l, d, id, col]) => <button key={c} type="button" className="group grid content-start border-0 bg-transparent p-0 text-left" onClick={() => { setCat(c); setLv(0); document.getElementById('all')?.scrollIntoView({ behavior: 'smooth' }); }}><span className="block aspect-[4/3] overflow-hidden rounded-[22px]">{thumb(id) && <img src={thumb(id)} alt="" loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]" />}</span><span className="tech mt-4 block text-2xl font-semibold" style={{ color: col }}>{t(l)}</span><span className="mt-1.5 block text-[16px] text-[#c6d4f2]">{t(d)}</span></button>)}</div></section>
    <section className="bg-deep py-20"><div className={wrap}><h2 className={H2}>{t(T.feat)}</h2><div className="mt-9 grid gap-x-7 gap-y-11 sm:grid-cols-2 lg:grid-cols-3">{EXPERIMENTS.slice(0, 6).map((e) => <Card key={e.id} e={e} big />)}</div></div></section>
    <section className={`${wrap} grid gap-10 py-20 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)]`}><div><h2 className={H2}>{t(T.trust)}</h2><p className="mt-4 mb-0 max-w-[48ch] text-[17px] text-[#c6d4f2]">{t(T.trust2)}</p></div><dl className="m-0 grid gap-x-10 gap-y-7 sm:grid-cols-2">{CHECKS.map(([n, l]) => <div key={n}><dt className="num text-[44px] leading-none font-medium text-cyan">{(lang === 'vi' ? n : n.replace(',', '.')).split('^').map((q, k) => (k ? <sup key={k} className="text-[0.55em]">{q}</sup> : q))}</dt><dd className="m-0 mt-2 text-[16px]">{t(l)}</dd></div>)}</dl></section>
    <section id="all" className="bg-deep py-20"><div className={wrap}><h2 className={H2}>{t(T.every)}</h2>
      <div className="mt-6 flex flex-wrap gap-x-6 gap-y-3"><div className="flex flex-wrap gap-1.5" role="group">{([['', UI.all], ['classical', UI.classical], ['quantum', UI.quantum], ['wave', UI.wave]] as [string, L][]).map(([k, l]) => <button key={k} type="button" className="btn" aria-pressed={cat === k} onClick={() => setCat(k)}>{t(l)}</button>)}</div><div className="flex flex-wrap gap-1.5" role="group">{([UI.all, UI.lv1, UI.lv2, UI.lv3] as L[]).map((l, k) => <button key={k} type="button" className="btn" aria-pressed={lv === k} onClick={() => setLv(k)}>{t(l)}</button>)}</div></div>
      <div className="mt-9 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">{list.map((e) => <Card key={e.id} e={e} />)}</div>{!list.length && <p className="text-mute">{lang === 'vi' ? 'Không có thí nghiệm nào ở mức này trong lĩnh vực đã chọn. Hãy chọn mức khác.' : 'No experiment at this level in the chosen field. Pick another level.'}</p>}</div></section>
    <section className={`${wrap} flex flex-wrap items-center justify-between gap-6 py-20`}><h2 className={H2}>{t(T.end)}</h2><button type="button" className="btn cta" onClick={() => go('newton')}>{t(UI.start as L)}<Icon n="fwd" /></button></section>
  </main><footer className="border-t border-line/50"><div className={`${wrap} flex flex-wrap items-center gap-x-6 gap-y-2 py-7 text-[15px] text-mute`}><span className="tech text-lg font-semibold text-ink">PsiLab</span><span className="flex-1 basis-72">{t(T.foot)}</span></div></footer></>;
}
