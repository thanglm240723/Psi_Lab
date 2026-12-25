import { useEffect, useRef } from 'react';
import { lab, useT } from '../../core/store';
import type { FlatProps } from '../../core/types';
import type { Pendulum } from '../../engine/classical/simple';
import { C, F } from '../../render/theme';
import { closed } from './calc';

const DEG = 180 / Math.PI, COL = { P: F.grav, T: F.normal, v: F.vel, c: C.green, D: C.orange };
const VECS: [string, keyof typeof COL][] = [['Pt', 'c'], ['Pn', 'c'], ['P', 'P'], ['T', 'T'], ['v', 'v'], ['at', 'c'], ['an', 'c'], ['D', 'D']];
const Sub = ({ a, b }: { a: string; b: string }) => <><tspan fontStyle="italic">{a}</tspan><tspan dy="5" fontSize="13">{b}</tspan><tspan dy="-5" data-v="" /></>;
type P2 = [number, number];

/** Textbook-style flat diagram. React mounts the shapes once; every frame only writes attributes, like the 3D scenes. */
export function Flat({ sim, topic, free }: FlatProps<Pendulum>) {
  const svg = useRef<SVGSVGElement>(null!), t = useT(), top = useRef(topic), box = useRef(free), org = useRef<P2>([0, 0]); top.current = topic; box.current = free;
  useEffect(() => {
    const el = svg.current, q = (k: string) => el.querySelector<SVGElement>(`[data-k="${k}"]`)!, cache: Record<string, SVGElement> = {}, E = (k: string) => (cache[k] ??= q(k)); let raf = 0;
    const set = (k: string, o: Record<string, string | number>) => { for (const a in o) E(k).setAttribute(a, String(o[a])); }, vis = (k: string, v: boolean) => { E(k).style.display = v ? '' : 'none'; }, n1 = (v: number) => v.toFixed(1);
    const text = (k: string, x: number, y: number, anchor = 'middle', v?: string) => { set(k, { x: n1(x), y: n1(y), 'text-anchor': anchor }); if (v !== undefined) { const s = E(k).querySelector('[data-v]') ?? E(k); if (s.textContent !== v) s.textContent = v; } };
    const draw = () => {
      raf = requestAnimationFrame(draw); const f = box.current; if (!f || f.w < 60 || f.h < 60) return;
      const { L, m, rho = 0, fr = 0 } = sim.p, g = sim.g, A = sim.th0, th = sim.y[0], c = closed(L, m, g, A, th), r = sim.read(), k = top.current, small = f.w < 480 || f.h < 380, R = small ? 15 : 23, big = Math.abs(A) > Math.PI / 2, forces = k === 'T' || k === 'F', vp = small ? 46 : Math.min(100, f.h * 0.17);
      const Am = Math.min(Math.PI, Math.max(Math.abs(A), Math.abs(th), 0.3)), up = big ? -Math.cos(Am) : 0, room = f.h - (small ? 44 : 60) - (forces ? vp + 26 : 56) - R, l = Math.max(40, Math.min(room / (1 + up), (f.w / 2 - R - (small ? 24 : 70)) / Math.sin(Math.min(Am, Math.PI / 2)))) * (0.72 + 0.28 * Math.min(1, L));
      const O: P2 = [f.l + f.w / 2, f.t + (small ? 40 : 58) + l * up], at = (a: number, d = l): P2 => [O[0] + d * Math.sin(a), O[1] + d * Math.cos(a)], B = at(th), u: P2 = [Math.cos(th), -Math.sin(th)], n: P2 = [-Math.sin(th), -Math.cos(th)], add = (a: P2, d: P2, s: number): P2 => [a[0] + d[0] * s, a[1] + d[1] * s], ln = (a: P2, b: P2) => `M${n1(a[0])} ${n1(a[1])}L${n1(b[0])} ${n1(b[1])}`; org.current = O;
      const arc = (d: number, a: number, b: number) => { let s = ''; for (let i = 0; i <= 48; i++) { const p = at(a + ((b - a) * i) / 48, d); s += `${i ? 'L' : 'M'}${n1(p[0])} ${n1(p[1])}`; } return s; };
      const bw = Math.min(big ? 46 : 150, f.w * 0.3); set('bar', { d: `M${n1(O[0] - bw)} ${n1(O[1])}H${n1(O[0] + bw)}` }); let h = ''; for (let x = -bw + 8; x < bw - 8; x += small ? 15 : 22) if (Math.abs(x) > 15) h += `M${n1(O[0] + x)} ${n1(O[1] - 5)}l${small ? 8 : 12} ${small ? -9 : -14}`; set('hatch', { d: h });
      const e0 = at(0), side = th < 0 ? -1 : 1, on = Math.abs(th) > 0.05; set('axis', { d: ln(O, add(e0, [0, 1], R + 6)) }); set('path', { d: arc(l, -Am, Am) }); set('eq', { cx: e0[0], cy: e0[1], r: R }); set('rope', { d: ln(O, B) }); set('pin', { cx: O[0], cy: O[1], r: small ? 4.5 : 6 }); set('bob', { cx: B[0], cy: B[1], r: R }); set('grip', { cx: B[0], cy: B[1], r: R + 14 });
      const ar = Math.min(l * 0.3, 90); set('ang', { d: arc(ar, 0, th) }); vis('ang', on); text('tth', O[0] - side * 11, O[1] + ar + 6, side > 0 ? 'end' : 'start', ` = ${(th * DEG).toFixed(1)}°`); text('tO', O[0], O[1] - 12); const lm = add(at(th, l * 0.56), u, side * 13); text('tL', lm[0], lm[1], side > 0 ? 'start' : 'end', ` = ${L} m`); text('tm', B[0] + side * (R + 9), B[1] + 6, side > 0 ? 'start' : 'end', ` = ${m} kg`); vis('tm', forces);
      for (const [v] of VECS) { vis('v' + v, false); vis('t' + v, false); }
      const vec = (v: string, d: P2, len: number, off = 17, val?: string) => { if (Math.abs(len) < 8) return; if (len < 0) { d = [-d[0], -d[1]]; len = -len; } const e = add(B, d, len), p = add(e, d, off > 20 ? 14 : off), an = off > 20 && Math.abs(d[0]) > 0.5 ? (d[0] > 0 ? 'start' : 'end') : 'middle'; vis('v' + v, true); vis('t' + v, true); set('v' + v, { d: ln(B, e) }); text('t' + v, p[0], p[1] + 6, an, val); };
      const kf = vp / c.P, dir = Math.sign(sim.y[1]) || 1, sp = Math.abs(r.v);
      if (forces) { vec('P', [0, 1], vp, 17, ` = ${c.P.toFixed(2)} N`); vec('T', n, Math.min(r.ten * kf, l * 0.8), 0, k === 'F' ? ` = ${r.ten.toFixed(2)} N` : ''); const p = add(add(B, n, Math.min(r.ten * kf, l * 0.8)), u, -side * 17); text('tT', p[0], p[1] + 4, side > 0 ? 'end' : 'start'); }
      if (k === 'F') { vec('Pt', u, c.Pt * kf); vec('Pn', n, -c.Pn * kf); if (c.Pn > 0) { const e = add(B, n, -c.Pn * kf); text('tP', B[0] - side * 12, B[1] + vp + 5, side > 0 ? 'end' : 'start'); text('tPn', e[0] + side * 13, e[1] + 5, side > 0 ? 'start' : 'end'); } }
      if (k === 'v' || k === 'W' || k === 'D') vec('v', u, (dir * sp * vp) / (c.vm || 1), 32, ` = ${sp.toFixed(2)} m/s`);
      if (k === 'v') { const ka = (vp * 0.8) / Math.max(g * Math.sin(Math.min(Math.abs(A), Math.PI / 2)), (c.vm * c.vm) / L, 1e-6); vec('at', u, c.at * ka, 20); vec('an', n, c.an * ka); vis('tat', Math.abs(c.at * ka) >= 8 && Math.sign(c.at) !== dir); }
      if (k === 'D' && (rho || fr) && sp > 1e-4) vec('D', u, (-dir * r.Fc * vp * 0.9) / Math.max(sim.maxDrag(), 1e-9), 32, ` = ${r.Fc.toFixed(1)} mN`);
      const pos = k === 'x' && on, hh = pos || (k === 'W' && on); for (const v of ['hx', 'tx', 'hs', 'ts']) vis(v, pos); vis('hh', hh); vis('th', hh);
      if (pos) { set('hx', { d: ln([O[0], B[1]], B) }); text('tx', (O[0] + B[0]) / 2, B[1] - 9, 'middle', ` = ${c.x.toFixed(2)} m`); set('hs', { d: arc(l, 0, th) }); const z = at(th / 2, l + 22); text('ts', z[0] - side * 6, z[1] + 14, 'middle', ` = ${c.s.toFixed(2)} m`); }
      if (hh) { const X = B[0] + side * (R + 13); set('hh', { d: `M${n1(X)} ${n1(B[1])}V${n1(e0[1])}M${n1(X - 6)} ${n1(B[1])}h12M${n1(X - 6)} ${n1(e0[1])}h12M${n1(O[0])} ${n1(e0[1])}H${n1(X)}` }); text('th', X + side * 9, (B[1] + e0[1]) / 2 + 6, side > 0 ? 'start' : 'end', ` = ${c.h.toFixed(3)} m`); }
      text('teq', e0[0], e0[1] + R + 24); const near = Math.hypot(B[0] - e0[0], B[1] - e0[1]); vis('teq', !(forces && near < 170) && !(pos && near < 220));
    };
    draw(); return () => cancelAnimationFrame(raf);
  }, [sim]);
  const drag = useRef(false), move = (e: React.PointerEvent) => { const b = svg.current.getBoundingClientRect(), O = org.current; sim.hold(Math.atan2(e.clientX - b.left - O[0], e.clientY - b.top - O[1])); lab.last = sim.read(); }, stop = () => { if (drag.current) { drag.current = false; sim.release(); lab.last = sim.read(); } };
  const dash = { fill: 'none', stroke: C.mute, strokeWidth: 1.8, strokeDasharray: '8 7' }, it = (s: string) => <><tspan fontStyle="italic">{s}</tspan><tspan data-v="" /></>;
  return <svg ref={svg} className="flat" role="img" aria-label={t(['Sơ đồ 2D của con lắc đơn', '2D diagram of a simple pendulum'])}>
    <defs>{Object.entries(COL).map(([k, c]) => <marker key={k} id={'fl-' + k} viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="16" markerHeight="16" markerUnits="userSpaceOnUse" orient="auto"><path d="M0 .6 10 5 0 9.4z" fill={c} /></marker>)}
      <pattern id="fl-g" width="100" height="100" patternUnits="userSpaceOnUse"><path d="M20 0V100M40 0V100M60 0V100M80 0V100M0 20H100M0 40H100M0 60H100M0 80H100" stroke="#0f1d40" /><path d="M100 0H0V100" fill="none" stroke="#1b2f63" /></pattern></defs>
    <rect width="100%" height="100%" fill="url(#fl-g)" />
    <path data-k="hatch" stroke={C.mute} strokeWidth="1.8" /><path data-k="bar" stroke={C.white} strokeWidth="7" /><path data-k="axis" {...dash} /><path data-k="path" {...dash} /><circle data-k="eq" {...dash} />
    <path data-k="hx" stroke={C.yellow} strokeWidth="1.8" /><path data-k="hh" stroke={C.yellow} strokeWidth="1.8" fill="none" /><path data-k="hs" stroke={C.yellow} strokeWidth="3.5" fill="none" /><path data-k="ang" stroke={C.yellow} strokeWidth="3.5" fill="none" />
    <path data-k="rope" stroke="#c8d8ff" strokeWidth="3.5" /><circle data-k="pin" fill={C.white} /><circle data-k="bob" fill="#1f7fa0" stroke={C.cyan} strokeWidth="2.5" />
    {VECS.map(([k, c]) => <path key={k} data-k={'v' + k} stroke={COL[c]} strokeWidth={c === 'c' ? 2.8 : 4} strokeDasharray={c === 'c' ? '7 4' : undefined} markerEnd={`url(#fl-${c})`} />)}
    <text data-k="tO">O</text><text data-k="tth" fill={C.yellow}>{it('θ')}</text><text data-k="tL">{it('L')}</text><text data-k="tm">{it('m')}</text><text data-k="teq">{t(['Vị trí cân bằng', 'Equilibrium'])}</text>
    <text data-k="tx" fill={C.yellow}>{it('x')}</text><text data-k="ts" fill={C.yellow}>{it('s')}</text><text data-k="th" fill={C.yellow}>{it('h')}</text>
    <text data-k="tP" fill={COL.P}>{it('P')}</text><text data-k="tT" fill={COL.T}>{it('T')}</text><text data-k="tv" fill={COL.v}>{it('v')}</text>
    <text data-k="tPt" fill={COL.c}><Sub a="P" b="t" /></text><text data-k="tPn" fill={COL.c}><Sub a="P" b="n" /></text><text data-k="tat" fill={COL.c}><Sub a="a" b="t" /></text><text data-k="tan" fill={COL.c}><Sub a="a" b="n" /></text><text data-k="tD" fill={COL.D}><Sub a="F" b="c" /></text>
    <circle data-k="grip" fill="transparent" className="cursor-grab active:cursor-grabbing" onPointerDown={(e) => { drag.current = true; e.currentTarget.setPointerCapture(e.pointerId); move(e); }} onPointerMove={(e) => { if (drag.current) move(e); }} onPointerUp={stop} onPointerCancel={stop} />
  </svg>;
}
