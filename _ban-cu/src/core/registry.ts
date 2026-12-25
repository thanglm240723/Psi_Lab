import type { Experiment } from './types';
/** Drop a folder with an index.tsx that default-exports an Experiment: it appears everywhere automatically. */
const mods = import.meta.glob<{ default: Experiment }>('../experiments/*/index.tsx', { eager: true });
export const EXPERIMENTS = Object.values(mods).map((m) => m.default).sort((a, b) => a.order - b.order);
export const byId = (id: string) => EXPERIMENTS.find((e) => e.id === id);
