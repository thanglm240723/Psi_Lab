import type { L, Profile } from '../core/types';
import type { Wells } from '../engine/quantum/sims1d';
import { Curve } from '../render/lines';
import { Grid, Tag } from '../render/Stage';
import { useScene } from '../render/context';
import { PotentialView, WaveView } from '../render/WaveView';
import { C } from '../render/theme';
import { useVersion } from './_kit';

export function WellScene({ sim, single }: { sim: Wells; single: boolean }) {
  const v = useVersion(sim), { layers, view } = useScene(), last = sim.E.length - 1, sx = 8.4 / sim.Lbox;
  const shown = sim.E[Math.min(last, single ? Math.max(3, Math.min(sim.p.n, sim.E.length) - 1) : 3)] * 1.25, top = Math.max(shown, sim.p.kind === 'inf' ? 0 : Math.min(sim.p.V0, sim.E[last] * 1.3)), sy = 4.8 / top;
  const mean = sim.c.reduce((s, q, i) => s + q.a * q.a * sim.E[i], 0), half = (sim.Lbox / 2) * sx, amp = 0.72 * Math.sqrt(sim.p.w / 2);
  return <group position-y={-2.4} key={v}>
    {layers.grid && <Grid y={-0.02} size={34} />}
    {sim.p.kind === 'inf' ? [-1, 1].map((s) => <mesh key={s} position={[s * (half + 0.2), 2.7, 0]}><boxGeometry args={[0.4, 5.4, 2.4]} /><meshStandardMaterial color={C.orange} transparent opacity={0.35} emissive={C.orange} emissiveIntensity={0.2} depthWrite={false} /></mesh>) : layers.pot && <PotentialView V={() => sim.V.map((q) => Math.min(q, top * 1.1))} x0={sim.x0} dx={sim.dx} sx={sx} sy={sy} n={400} />}
    {layers.levels && sim.E.map((e, i) => { if (e * sy > 5.6) return null; const on = sim.c[i].a > 0.02; return <group key={i}>
      <Curve max={2} width={on ? 2 : 1.1} color={on ? C.yellow : C.mute} opacity={0.9} fill={(l) => { l.p.set([-half, e * sy, -1, half, e * sy, -1]); return 2; }} /><Tag at={[half + 0.8, e * sy, -1]} color={on ? C.yellow : C.mute}>{`n=${i + 1}`}</Tag>
      {single && layers.others && <Curve max={300} width={1.3} color="#7fa2ff" opacity={0.45} fill={(l) => { const f = sim.phi[i]; if (!f) return 0; for (let k = 0; k < 300; k++) l.p.set([(sim.x0 + 2 * k * sim.dx) * sx, e * sy + f[2 * k] * amp * 0.55, -1], 3 * k); return 300; }} />}
    </group>; })}
    <group position-y={mean * sy}><WaveView re={() => sim.re} im={() => sim.im} N={sim.N} x0={sim.x0} dx={sim.dx} sx={sx} amp={amp} view={view} n={400} depth={1.3} /></group>
  </group>;
}
export const wellProfile = (s: Wells): Profile => { const x = s.hist.centers(), d = s.density(); return { x, lines: [...(s.hist.total ? [{ y: s.hist.density(), label: ['Đo được', 'Measured'] as L, color: C.orange, bars: true }] : []), { y: x.map((v) => d[Math.max(0, Math.min(s.N - 1, Math.round((v - s.x0) / s.dx)))]), label: ['|ψ|²', '|ψ|²'], color: C.cyan, fill: true }] }; };
export const WL = [{ key: 'levels', label: ['Các mức năng lượng', 'Energy levels'] as L, color: C.yellow, def: true }, { key: 'pot', label: ['Thế năng', 'Potential'] as L, color: C.orange, def: true }, { key: 'grid', label: ['Lưới', 'Grid'] as L, def: false }];
export const WELL_METHOD: L = ['Hamilton sai phân hữu hạn 600 điểm, tìm trị riêng bằng chia đôi Sturm và lặp nghịch đảo. Mỗi trạng thái riêng tiến hóa chính xác bằng thừa số pha, không tích lũy sai số thời gian.', 'Finite-difference Hamiltonian on 600 points, eigenvalues by Sturm bisection and inverse iteration. Each eigenstate evolves exactly by a phase factor, with no time-stepping error.'];
