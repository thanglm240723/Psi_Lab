import type { ComponentType } from 'react';

/** Every user-facing string is a [Vietnamese, English] pair. */
export type L = [vi: string, en: string];
export type P = Record<string, any>;

/** Contract between a physics engine and the rest of the app. Engines never import React or Three.js. */
export abstract class Sim {
  t = 0;
  /** Fixed physics step, in simulation time units. */
  abstract dt: number;
  /** Bumped when the set of objects changes so that scenes re-mount them. */
  version = 0;
  constructor(public p: P) {}
  abstract step(): void;
  /** Live scalar quantities; all of them are recorded for the time charts. */
  abstract read(): Record<string, number>;
  abstract save(): any;
  abstract load(s: any): void;
  onParam?(key: string): void;
  /** For engines that live in a worker: called once per frame after step() calls. */
  flush?(): void;
  dispose?(): void;
}

export interface ParamBase { key: string; label: L; desc: L; sym?: string; reset?: boolean; when?: (p: P) => boolean }
export type Param =
  | (ParamBase & { type?: 'num'; min: number; max: number; step: number; def: number; unit?: string })
  | (ParamBase & { type: 'select'; options: { v: string; label: L }[]; def: string })
  | (ParamBase & { type: 'bool'; def: boolean });

export interface Readout { key: string; label: L; unit?: string; digits?: number }
export interface Series { key: string; label: L; color: string; dash?: boolean }
export interface Profile { x: ArrayLike<number>; lines: { y: ArrayLike<number>; label: L; color: string; dash?: boolean; fill?: boolean; bars?: boolean }[]; marks?: { x: number; label?: string; color: string }[]; points?: { x: number; y: number; color: string }[]; yMax?: number; yMin?: number }
export type Chart =
  | { type: 'time'; key: string; title: L; unit?: string; series: Series[]; log?: boolean }
  | { type: 'profile'; key: string; title: L; xLabel: L; yLabel?: L; get: (sim: any) => Profile };

/** One line of a worked calculation: formula, the same formula with numbers in it, result. `bar` draws a 0..1 share. */
export type CalcStep = { label: L; tex: string; sub: string; res: string; key?: boolean; bar?: number } | { note: L };
export interface Calc { topics: { key: string; label: L }[]; steps: (topic: string, sim: any) => CalcStep[] }
/** Part of the window not covered by panels, in CSS pixels. */
export interface Free { l: number; t: number; w: number; h: number }
export interface FlatProps<S = any> { sim: S; topic: string; free: Free | null }

export interface Preset { name: L; note: L; p: P; view?: string }
export interface Learn {
  what: L[];
  formulas: { tex: string; note: L }[];
  steps: L[];
  questions: { q: L; a: L }[];
  assume: L; method: L; units: L; reality: L;
}
export interface Experiment {
  id: string;
  order: number;
  cat: 'classical' | 'quantum' | 'wave';
  level: 1 | 2 | 3;
  title: L; short: L;
  params: Param[];
  layers: { key: string; label: L; color?: string; def: boolean }[];
  /** A `flat` view covers the 3D scene with the experiment's `Flat` diagram. */
  views?: { key: string; label: L; flat?: boolean }[];
  Flat?: ComponentType<FlatProps>;
  /** Worked calculations for the current state, shown in their own side tab. */
  calc?: Calc;
  /** Simulation seconds (or fs, years...) per real second at 1x. */
  rate: number;
  timeUnit: string | L;
  create: (p: P, prev?: any) => Sim | Promise<Sim>;
  Scene: ComponentType<{ sim: any }>;
  camera: { pos: [number, number, number]; target?: [number, number, number] };
  readouts: Readout[];
  charts: Chart[];
  actions?: { key: string; label: L; tip: L; run: (sim: any) => void }[];
  presets: Preset[];
  learn: Learn;
  /** What a drag or click in the scene does. */
  hint?: L;
}
export const defaults = (e: Experiment): P => Object.fromEntries(e.params.map((q) => [q.key, q.def]));
