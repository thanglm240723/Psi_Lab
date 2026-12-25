import { C, phaseColor } from './theme';
import { Curve, Extrude } from './lines';
import * as THREE from 'three';
import type { L } from '../core/types';

export const WAVE_VIEWS: { key: string; label: L }[] = [{ key: 'complex', label: ['Hàm sóng phức', 'Complex wave'] }, { key: 'reim', label: ['Phần thực và ảo', 'Real and imaginary'] }, { key: 'phase', label: ['Biên độ và pha', 'Amplitude and phase'] }, { key: 'density', label: ['Mật độ xác suất', 'Probability density'] }];
const col = (h: string) => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
const cy = col(C.cyan), bl = col('#2f6bff');

/** Draws psi(x) on a 1D grid. n display points are taken from the solver grid; nothing is invented between steps. */
export function WaveView({ re, im, N, x0, dx, sx, amp, view, n = 512, lo = 0, hi = N, y = 0, depth = 1.6 }: { re: () => ArrayLike<number>; im: () => ArrayLike<number>; N: number; x0: number; dx: number; sx: number; amp: number; view: string; n?: number; lo?: number; hi?: number; y?: number; depth?: number }) {
  const st = (hi - lo - 1) / (n - 1), id = (i: number) => Math.min(N - 1, Math.round(lo + i * st)), X = (j: number) => (x0 + j * dx) * sx, a2 = amp * amp;
  const line = (f: (r: number, m: number, j: number) => [number, number], tint?: string, w = 2.6, o = 1) => <Curve key={view + tint + w} max={n} width={w} color={tint} opacity={o} fill={(l) => { const R = re(), M = im(); for (let i = 0; i < n; i++) { const j = id(i), q = f(R[j], M[j], j); l.p[3 * i] = X(j); l.p[3 * i + 1] = q[0]; l.p[3 * i + 2] = q[1]; const m = Math.hypot(R[j], M[j]) * amp; if (!tint) phaseColor(Math.atan2(M[j], R[j]), l.c, 4 * i, 1.15); l.c[4 * i + 3] = Math.min(1, 0.1 + m * 1.6); } return n; }} />;
  const dens = (sq: boolean, o: number, ph: boolean, d = depth) => <Extrude key={'e' + view} n={n} depth={d} opacity={o} fill={(x, h, c) => { const R = re(), M = im(); for (let i = 0; i < n; i++) { const j = id(i), p = R[j] ** 2 + M[j] ** 2; x[i] = X(j); h[i] = sq ? p * a2 * 1.5 : Math.sqrt(p) * amp * 1.3; if (ph) phaseColor(Math.atan2(M[j], R[j]), c, 3 * i); else { const u = Math.min(1, h[i] / 1.6); for (let k = 0; k < 3; k++) c[3 * i + k] = bl[k] + (cy[k] - bl[k]) * u; } } }} />;
  return <group position-y={y}>
    {view === 'complex' && <>{line((r, m) => [r * amp * 1.3, m * amp * 1.3], undefined, 3.2)}{line(() => [0, 0], C.mute, 1.2, 0.8)}</>}
    {view === 'reim' && <>{line((r) => [r * amp * 1.3, 0], C.cyan, 3)}{line((_, m) => [0, m * amp * 1.3], C.violet, 3)}{line((r, m) => [Math.hypot(r, m) * amp * 1.3, 0], C.white, 1.2, 0.5)}</>}
    {view === 'phase' && dens(false, 0.85, true)}
    {view === 'density' && dens(true, 0.8, false)}
  </group>;
}
/** Static potential landscape from solver values. */
export const PotentialView = ({ V, x0, dx, sx, sy, n = 600, depth = 2.6, color = C.orange, lo = 0, hi }: { V: () => ArrayLike<number>; x0: number; dx: number; sx: number; sy: number; n?: number; depth?: number; color?: string; lo?: number; hi?: number }) => { const c = col(color); return <Extrude n={n} depth={depth} opacity={0.22} fill={(x, h, k) => { const v = V(), b = hi ?? v.length; for (let i = 0; i < n; i++) { const j = Math.min(v.length - 1, Math.round(lo + (i * (b - lo - 1)) / (n - 1))); x[i] = (x0 + j * dx) * sx; h[i] = v[j] * sy; k.set(c, 3 * i); } }} />; };
