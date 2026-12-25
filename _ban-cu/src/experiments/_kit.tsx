import { useState } from 'react';
import { useFrame } from '@react-three/fiber';
import type { L, P, Param, Sim, Series } from '../core/types';
type X = { reset?: boolean; sym?: string; when?: (p: P) => boolean };
export const num = (key: string, label: L, desc: L, min: number, max: number, step: number, def: number, unit = '', x: X = {}): Param => ({ key, label, desc, min, max, step, def, unit, ...x });
export const sel = (key: string, label: L, desc: L, options: [string, L][], def: string, x: X = {}): Param => ({ key, label, desc, type: 'select', options: options.map(([v, l]) => ({ v, label: l })), def, ...x });
export const bool = (key: string, label: L, desc: L, def: boolean, x: X = {}): Param => ({ key, label, desc, type: 'bool', def, ...x });
export const ser = (key: string, vi: string, en: string, color: string, dash = false): Series => ({ key, label: [vi, en], color, dash });
/** Re-render a scene when the engine adds or removes objects. */
export function useVersion(sim: Sim) { const [v, set] = useState(sim.version); useFrame(() => { if (sim.version !== v) set(sim.version); }); return v; }
export const KUP: { K: Series; U: Series; E: Series } = { K: ser('K', 'Động năng', 'Kinetic', '#46dcff'), U: ser('U', 'Thế năng', 'Potential', '#a27bff'), E: ser('E', 'Tổng', 'Total', '#ffd75e') };
