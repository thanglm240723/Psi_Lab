import { useEffect, useRef } from 'react';
import type { Chart, Profile } from '../core/types';
import type { Runner } from '../core/runner';
import { useStore, useT } from '../core/store';

export const fmt = (v: number, d = 3): string => { if (v === undefined || !isFinite(v)) return '–'; const a = Math.abs(v); if (a !== 0 && (a >= 1e5 || a < 1e-3)) return v.toExponential(2).replace(/e([+-])(\d+)/, (_, s, n) => '·10' + (s === '-' ? '⁻' : '') + [...n].map((c) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[+c]).join('')); return v.toFixed(a >= 1000 ? 0 : a >= 100 ? Math.min(d, 1) : a >= 10 ? Math.min(d, 2) : d); };
const nice = (lo: number, hi: number, n: number) => { const s = (hi - lo) / n, p = 10 ** Math.floor(Math.log10(s)), m = s / p, st = (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * p, o: number[] = []; for (let v = Math.ceil(lo / st) * st; v <= hi + st * 1e-6; v += st) o.push(Math.abs(v) < st * 1e-9 ? 0 : v); return o; };
const tick = (v: number) => (v === 0 ? '0' : Math.abs(v) >= 1e4 || Math.abs(v) < 0.01 ? v.toExponential(0).replace('e+', 'e') : String(+v.toPrecision(3)));

/** Canvas chart fed only by the runner's recorded history or the engine's current state. */
export function LiveChart({ chart, runner }: { chart: Chart; runner: Runner }) {
  const cv = useRef<HTMLCanvasElement>(null!), hover = useRef<number | null>(null), t = useT(), pin = useStore((s) => s.pin), pr = useRef(pin); pr.current = pin; const tr = useRef(t); tr.current = t;
  useEffect(() => {
    let raf = 0, last = 0; const el = cv.current, g = el.getContext('2d')!;
    const draw = (now: number) => {
      raf = requestAnimationFrame(draw); if (now - last < 45 || !runner.sim) return; last = now; const w = el.clientWidth, h = el.clientHeight, r = Math.min(2, devicePixelRatio); if (!w || !h) return; if (el.width !== Math.round(w * r) || el.height !== Math.round(h * r)) { el.width = Math.round(w * r); el.height = Math.round(h * r); } g.setTransform(r, 0, 0, r, 0, 0); g.clearRect(0, 0, w, h);
      const L = 44, R = w - 8, T = 6, B = h - 18; g.font = '500 11px "Saira Variable", sans-serif'; g.lineJoin = 'round';
      type Ln = { x: ArrayLike<number>; y: ArrayLike<number>; color: string; dash?: boolean; fill?: boolean; bars?: boolean; dim?: boolean; label: string }; const lines: Ln[] = []; let extra: Profile | null = null, x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity, cur = -1; const log = chart.type === 'time' && chart.log;
      if (chart.type === 'time') { const H = runner.hist, P = pr.current; if (P) for (const s of chart.series) if (P.hist.v[s.key]) lines.push({ x: P.hist.t, y: P.hist.v[s.key], color: s.color, dash: true, dim: true, label: '' }); for (const s of chart.series) if (H.v[s.key]) lines.push({ x: H.t, y: H.v[s.key], color: s.color, dash: s.dash, label: tr.current(s.label) }); x0 = H.t[0] ?? 0; x1 = Math.max(H.t[H.t.length - 1] ?? 1, x0 + runner.def.rate * 4); if (runner.cursor >= 0) cur = H.t[runner.cursor]; }
      else { extra = chart.get(runner.sim); for (const l of extra.lines) lines.push({ x: extra.x, y: l.y, color: l.color, dash: l.dash, fill: l.fill, bars: l.bars, label: tr.current(l.label) }); x0 = extra.x[0]; x1 = extra.x[extra.x.length - 1]; }
      const f = (v: number) => (log ? Math.log10(Math.max(v, 1e-14)) : v);
      for (const l of lines) for (let i = 0; i < l.y.length; i++) { if (l.x[i] < x0 || l.x[i] > x1) continue; const v = f(l.y[i]); if (isFinite(v)) { if (v < y0) y0 = v; if (v > y1) y1 = v; } } if (extra?.yMax !== undefined) y1 = extra.yMax; if (extra?.yMin !== undefined) y0 = extra.yMin; for (const l of lines) if (l.fill || l.bars) y0 = Math.min(0, y0);
      if (chart.type === 'time' && !log) { const all: number[] = []; for (const l of lines) { const st = Math.max(1, Math.floor(l.y.length / 300)); for (let i = 0; i < l.y.length; i += st) if (isFinite(l.y[i])) all.push(l.y[i]); } if (all.length > 60) { all.sort((a, b) => a - b); const a = all[Math.floor(all.length * 0.02)], b = all[Math.floor(all.length * 0.98)], q = b - a; if (q > 1e-9 && y1 - y0 > 5 * q) { y0 = Math.max(y0, a - 0.6 * q); y1 = Math.min(y1, b + 0.6 * q); } } }
      if (!isFinite(y0) || Math.max(Math.abs(y0), Math.abs(y1)) < 1e-9) { y0 = 0; y1 = 1; } const span = y1 - y0, mag = Math.max(Math.abs(y0), Math.abs(y1), 1e-12); if (span < mag * 0.02) { y0 -= mag * 0.1; y1 += mag * 0.1; } else { if (y0 !== 0) y0 -= span * 0.06; y1 += span * 0.08; }
      const X = (v: number) => L + ((v - x0) / (x1 - x0)) * (R - L), Y = (v: number) => B - ((v - y0) / (y1 - y0)) * (B - T);
      g.lineWidth = 1; g.fillStyle = '#90a5cd'; g.strokeStyle = 'rgba(120,150,215,.14)'; g.textAlign = 'right'; g.textBaseline = 'middle'; for (const v of nice(y0, y1, 4)) { const y = Y(v); g.beginPath(); g.moveTo(L, y); g.lineTo(R, y); g.stroke(); g.fillText(log ? (Number.isInteger(+v.toFixed(3)) ? fmt(10 ** Math.round(v)).replace(/^1\.00·/, '') : '') : tick(v), L - 6, y); }
      g.textAlign = 'center'; g.textBaseline = 'alphabetic'; let px = -99; for (const v of nice(x0, x1, Math.max(3, w / 80))) if (X(v) - px > 30 && (px = X(v))) g.fillText(tick(v), Math.min(R - 8, Math.max(L + 4, X(v))), h - 4); if (y0 < 0 && y1 > 0 && !log) { g.strokeStyle = 'rgba(150,180,240,.4)'; g.beginPath(); g.moveTo(L, Y(0)); g.lineTo(R, Y(0)); g.stroke(); }
      g.save(); g.beginPath(); g.rect(L, T - 2, R - L, B - T + 4); g.clip();
      for (const l of lines) {
        g.strokeStyle = g.fillStyle = l.color; const n = Math.min(l.x.length, l.y.length);
        if (l.bars) { const bw = Math.max(1, ((R - L) / n) * 0.8); g.globalAlpha = 0.55; for (let i = 0; i < n; i++) { const y = Y(l.y[i]); g.fillRect(X(l.x[i]) - bw / 2, y, bw, Y(0) - y); } g.globalAlpha = 1; continue; }
        const st = Math.max(1, Math.floor(n / ((R - L) * 1.5))); g.beginPath(); let up = true, fx = 0, lx = 0; for (let i = 0; i < n; i += st) { const v = f(l.y[i]); if (!isFinite(v)) { up = true; continue; } const x = X(l.x[i]), y = Y(v); if (up) { g.moveTo(x, y); if (i === 0) fx = x; up = false; } else g.lineTo(x, y); lx = x; }
        g.globalAlpha = l.dim ? 0.4 : 1; g.setLineDash(l.dash ? [5, 4] : []); g.lineWidth = l.dim ? 1.3 : 1.9; g.stroke(); g.setLineDash([]); if (l.fill) { g.lineTo(lx, Y(0)); g.lineTo(fx, Y(0)); g.globalAlpha = 0.16; g.fill(); } g.globalAlpha = 1;
      }
      for (const m of extra?.marks ?? []) { g.strokeStyle = g.fillStyle = m.color; g.setLineDash([3, 3]); g.beginPath(); g.moveTo(X(m.x), T); g.lineTo(X(m.x), B); g.stroke(); g.setLineDash([]); if (m.label) { g.textAlign = X(m.x) > R - 60 ? 'right' : 'left'; g.fillText(m.label, X(m.x) + (X(m.x) > R - 60 ? -4 : 4), T + 10); } }
      for (const p of extra?.points ?? []) { g.fillStyle = p.color; g.beginPath(); g.arc(X(p.x), Y(p.y), 4.5, 0, 7); g.fill(); g.strokeStyle = '#0a1428'; g.lineWidth = 1.5; g.stroke(); }
      if (cur >= 0) { g.strokeStyle = '#eef4ff'; g.lineWidth = 1; g.beginPath(); g.moveTo(X(cur), T); g.lineTo(X(cur), B); g.stroke(); }
      if (hover.current !== null && hover.current > L && hover.current < R) { const v = x0 + ((hover.current - L) / (R - L)) * (x1 - x0); g.strokeStyle = 'rgba(238,244,255,.5)'; g.lineWidth = 1; g.beginPath(); g.moveTo(hover.current, T); g.lineTo(hover.current, B); g.stroke(); const rows = lines.filter((l) => !l.dim).map((l) => { let a = 0, b = l.x.length - 1; while (a < b) { const m = (a + b) >> 1; if (l.x[m] < v) a = m + 1; else b = m; } return { c: l.color, s: fmt(l.y[a]) }; }); const bw = 74, left = hover.current > (L + R) / 2 ? hover.current - bw - 8 : hover.current + 8; g.fillStyle = 'rgba(8,16,36,.94)'; g.fillRect(left, T, bw, 15 * (rows.length + 1) + 4); g.textAlign = 'left'; g.fillStyle = '#90a5cd'; g.fillText(fmt(v, 2), left + 6, T + 13); rows.forEach((q, i) => { g.fillStyle = q.c; g.fillText(q.s, left + 6, T + 28 + i * 15); }); }
      g.restore();
    };
    raf = requestAnimationFrame(draw); return () => cancelAnimationFrame(raf);
  }, [chart, runner]);
  const legend = chart.type === 'time' ? chart.series.map((s) => ({ label: s.label, color: s.color, dash: s.dash })) : runner.sim ? chart.get(runner.sim).lines : [];
  return <figure className="m-0 flex h-full min-w-[270px] flex-1 flex-col">
    <figcaption className="flex flex-wrap items-baseline gap-x-3 px-1 pb-1 text-[13px] leading-tight"><b className="font-medium text-ink">{t(chart.title)}{chart.type === 'time' && chart.unit ? ` (${chart.unit})` : ''}</b>{legend.length > 1 && legend.map((s, i) => <span key={i} className="flex items-center gap-1.5 text-mute"><i className="inline-block h-0 w-3.5 border-t-2" style={{ borderColor: s.color, borderStyle: s.dash ? 'dashed' : 'solid' }} />{t(s.label)}</span>)}</figcaption>
    <canvas ref={cv} className="min-h-0 w-full flex-1" style={{ height: 60 }} role="img" aria-label={t(chart.title)} onPointerMove={(e) => (hover.current = e.nativeEvent.offsetX)} onPointerLeave={() => (hover.current = null)} />
    <span className="pr-2 text-right text-[12px] leading-none text-mute">{chart.type === 'time' ? `t (${typeof runner.def.timeUnit === 'string' ? runner.def.timeUnit : t(runner.def.timeUnit)})` : t(chart.xLabel)}</span>
  </figure>;
}
