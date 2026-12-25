import type { Experiment } from '../../core/types';
import { Tunnel } from '../../engine/quantum/sims1d';
import { Curve } from '../../render/lines';
import { Grid, Tag } from '../../render/Stage';
import { useScene } from '../../render/context';
import { PotentialView, WAVE_VIEWS, WaveView } from '../../render/WaveView';
import { C } from '../../render/theme';
import { num, sel, ser } from '../_kit';

const SX = 0.27, SY = 2.4, lo = 230, hi = 2048 - 230;
function Scene({ sim }: { sim: Tunnel }) {
  const { layers, view } = useScene(), q = sim.q, amp = 0.86 * (2 * Math.PI * sim.p.sig ** 2) ** 0.25;
  return <group position-y={-0.9}>
    {layers.grid && <Grid y={-1.7} size={50} />}
    {layers.pot && <PotentialView V={() => q.V} x0={q.x0} dx={q.dx} sx={SX} sy={SY} lo={lo} hi={hi} n={900} />}
    {layers.energy && <><Curve max={2} width={1.6} color={C.yellow} opacity={0.7} fill={(l) => { l.p.set([-9.7, sim.p.E * SY, -1.3, 9.7, sim.p.E * SY, -1.3]); return 2; }} /><Tag at={[-9.7, sim.p.E * SY + 0.25, -1.3]} color={C.yellow}>E</Tag></>}
    <WaveView key={sim.p.sig} re={() => q.re} im={() => q.im} N={q.N} x0={q.x0} dx={q.dx} sx={SX} amp={amp} view={view} n={900} lo={lo} hi={hi} />
    {!isNaN(sim.lastX) && <mesh position={[sim.lastX * SX, 0, 0.9]}><sphereGeometry args={[0.13, 16, 12]} /><meshBasicMaterial color={C.white} /></mesh>}
  </group>;
}
export default {
  id: 'tunneling', order: 5, cat: 'quantum', level: 2, rate: 14, timeUnit: 'fs', camera: { pos: [3.4, 4.4, 12.5], target: [0, 0.5, 0] }, Scene, create: (p) => new Tunnel(p),
  title: ['Xuyên hầm lượng tử', 'Quantum tunnelling'], short: ['Electron không đủ năng lượng để vượt rào, vậy mà một phần sóng vẫn sang bên kia.', 'The electron lacks the energy to climb the barrier, yet part of the wave gets through.'], hint: ['Đổi bề rộng rào chắn khi đang chạy để xem T thay đổi', 'Change the barrier width and watch T respond'],
  params: [
    num('E', ['Năng lượng electron', 'Electron energy'], ['Động năng trung bình của gói sóng tới.', 'Mean kinetic energy of the incoming packet.'], 0.05, 1.5, 0.01, 0.3, 'eV', { reset: true, sym: 'E' }),
    num('V0', ['Chiều cao rào', 'Barrier height'], ['Cao hơn E thì cơ học cổ điển cấm vượt qua.', 'Above E, classical mechanics forbids crossing.'], 0, 2, 0.01, 0.4, 'eV', { sym: 'V_0' }),
    num('w', ['Bề rộng rào', 'Barrier width'], ['Xác suất giảm theo hàm mũ khi rào dày lên.', 'Probability falls exponentially with thickness.'], 0.2, 4, 0.05, 0.8, 'nm', { sym: 'w', when: (p) => p.kind !== 'step' }),
    sel('kind', ['Dạng rào', 'Barrier shape'], ['Hình dạng của thế năng.', 'Shape of the potential.'], [['rect', ['Chữ nhật', 'Rectangular']], ['double', ['Rào kép', 'Double barrier']], ['gauss', ['Gauss', 'Gaussian']], ['step', ['Bậc thang', 'Step']]], 'rect'),
    num('gap', ['Khe giữa hai rào', 'Gap between barriers'], ['Tạo ra cộng hưởng ở vài năng lượng.', 'Creates resonances at certain energies.'], 0.5, 6, 0.1, 2, 'nm', { sym: 'g', when: (p) => p.kind === 'double' }),
    num('sig', ['Độ rộng gói sóng', 'Packet width'], ['Gói rộng thì năng lượng xác định rõ hơn.', 'A wider packet has a sharper energy.'], 1, 7, 0.1, 3, 'nm', { reset: true, sym: '\\sigma' }),
  ],
  layers: [{ key: 'pot', label: ['Thế năng', 'Potential'], color: C.orange, def: true }, { key: 'energy', label: ['Mức năng lượng E', 'Energy level E'], color: C.yellow, def: true }, { key: 'grid', label: ['Lưới', 'Grid'], def: true }],
  views: [WAVE_VIEWS[3], WAVE_VIEWS[0], WAVE_VIEWS[1], WAVE_VIEWS[2]],
  readouts: [{ key: 'T', label: ['Bên phải rào', 'Right of barrier'], digits: 4 }, { key: 'R', label: ['Bên trái rào', 'Left of barrier'], digits: 4 }, { key: 'B', label: ['Trong rào', 'Inside barrier'], digits: 4 }, { key: 'Tth', label: ['Lý thuyết cho gói này', 'Theory for this packet'], digits: 4 }, { key: 'Tpl', label: ['Lý thuyết sóng phẳng', 'Theory, plane wave'], digits: 4 }, { key: 'sum', label: ['Tổng xác suất', 'Total probability'], digits: 5 }, { key: 'kappa', label: ['Hệ số suy giảm κ', 'Decay constant κ'], unit: '1/nm', digits: 2 }, { key: 'lam', label: ['Bước sóng', 'Wavelength'], unit: 'nm', digits: 2 }],
  charts: [
    { type: 'time', key: 'p', title: ['Xác suất từng vùng', 'Probability by region'], series: [ser('T', 'Bên phải rào', 'Right of barrier', C.cyan), ser('R', 'Bên trái rào', 'Left of barrier', C.orange), ser('B', 'Trong rào', 'Inside', C.violet), ser('Tth', 'T lý thuyết', 'T theory', C.white, true)] },
    { type: 'profile', key: 'T', title: ['Hệ số truyền qua T(E)', 'Transmission T(E)'], xLabel: ['Năng lượng (eV)', 'Energy (eV)'], get: (s: Tunnel) => ({ x: s.TofE.x, lines: [{ y: s.TofE.y, label: ['T(E)', 'T(E)'], color: C.violet, fill: true }], marks: [{ x: s.p.V0, label: 'V₀', color: C.orange }], points: [{ x: s.p.E, y: s.Tplane, color: C.yellow }], yMax: 1.02 }) },
    { type: 'profile', key: 'd', title: ['Mật độ xác suất và phép đo', 'Probability density and measurements'], xLabel: ['x (nm)', 'x (nm)'], get: (s: Tunnel) => { const d = s.q.density(), x: number[] = [], y: number[] = []; for (let i = 100; i < 1948; i += 4) { x.push(s.q.x(i)); y.push(d[i]); } const h = s.hist.density(), n = s.hist.bins; return { x, lines: [...(s.hist.total ? [{ y: x.map((v) => h[Math.min(n - 1, Math.max(0, Math.floor(((v + 45) / 90) * n)))]), label: ['Đo được', 'Measured'] as [string, string], color: C.orange }] : []), { y, label: ['|ψ|²', '|ψ|²'], color: C.cyan, fill: true }] }; } },
  ],
  actions: [{ key: 'm', label: ['Đo vị trí', 'Measure position'], tip: ['Hàm sóng sụp đổ quanh nơi tìm thấy electron', 'The wave collapses around where the electron is found'], run: (s) => s.measure() }, { key: 'e', label: ['Đo 5000 bản sao', 'Measure 5000 copies'], tip: ['5000 hệ chuẩn bị giống hệt, đo tại lúc này', '5000 identically prepared systems measured now'], run: (s) => s.ensemble(5000) }],
  presets: [
    { name: ['Rào mỏng', 'Thin barrier'], note: ['Một phần đáng kể sóng lọt qua dù E < V₀.', 'A sizeable part leaks through although E < V₀.'], p: {} },
    { name: ['Rào dày', 'Thick barrier'], note: ['Gần như phản xạ toàn bộ.', 'Almost total reflection.'], p: { w: 2.5 } },
    { name: ['Cộng hưởng rào kép', 'Double-barrier resonance'], note: ['Đồ thị T(E) có các đỉnh nhọn: ở năng lượng đó hai rào gần như trong suốt.', 'T(E) shows sharp peaks where two barriers become nearly transparent.'], p: { kind: 'double', w: 0.4, V0: 0.6, gap: 2, E: 0.23, sig: 6 } },
    { name: ['E lớn hơn V₀', 'E above V₀'], note: ['Đủ năng lượng để vượt, mà vẫn phản xạ một phần.', 'Enough energy to cross, yet part still reflects.'], p: { E: 0.5, V0: 0.4, w: 1.2 } },
    { name: ['Bậc thang thế', 'Potential step'], note: ['Bước sóng dài ra khi electron chậm lại.', 'The wavelength stretches as the electron slows.'], p: { kind: 'step', E: 0.5, V0: 0.35 } },
  ],
  learn: {
    what: [['Trong cơ học cổ điển, bóng không đủ năng lượng thì lăn ngược lại. Với electron, sóng xác suất không dừng ngay ở mép rào mà tắt dần bên trong. Nếu rào đủ mỏng, phần chưa tắt hết ló ra phía sau.', 'Classically a ball without enough energy rolls back. For an electron the probability wave does not stop at the edge; it fades inside. If the barrier is thin enough, what is left emerges behind it.'], ['Xuyên hầm giúp Mặt Trời cháy, làm nên kính hiển vi quét STM và bộ nhớ flash.', 'Tunnelling keeps the Sun burning and powers the scanning tunnelling microscope and flash memory.']],
    formulas: [{ tex: 'i\\hbar\\,\\partial_t\\psi = -\\frac{\\hbar^2}{2m}\\partial_x^2\\psi + V(x)\\psi', note: ['Phương trình Schrödinger được giải trực tiếp.', 'The Schrödinger equation, solved directly.'] }, { tex: '\\kappa = \\frac{\\sqrt{2m(V_0-E)}}{\\hbar}', note: ['Tốc độ tắt của sóng bên trong rào.', 'How fast the wave fades inside.'] }, { tex: 'T = \\left[1+\\frac{V_0^2\\sinh^2(\\kappa w)}{4E(V_0-E)}\\right]^{-1}', note: ['Rào chữ nhật, sóng phẳng.', 'Rectangular barrier, plane wave.'] }],
    steps: [['Chạy Rào mỏng tới khi gói sóng tách đôi. So T với đường nét đứt.', 'Run Thin barrier until the packet splits. Compare T with the dashed line.'], ['Tăng bề rộng từng 0,2 nm và ghi lại T.', 'Widen it by 0.2 nm at a time and note T.'], ['Thử rào kép và kéo E tới đúng một đỉnh trên đồ thị T(E).', 'Try the double barrier and move E onto a peak of T(E).']],
    questions: [{ q: ['Vì sao T của gói sóng khác T của sóng phẳng cùng năng lượng?', 'Why does T for the packet differ from the plane-wave value?'], a: ['Gói sóng gồm nhiều năng lượng. Phần năng lượng cao lọt qua dễ hơn nên trung bình khác đi.', 'A packet mixes many energies. The higher ones pass more easily, shifting the average.'] }, { q: ['Phần xuyên qua có mất bớt năng lượng không?', 'Does the transmitted part lose energy?'], a: ['Không. Nó yếu đi về xác suất chứ không chậm lại.', 'No. It is less probable, not slower.'] }],
    assume: ['Một electron, một chiều, rào đứng yên, không tương tác với môi trường.', 'One electron, one dimension, static barrier, no environment.'],
    method: ['Split-operator Fourier, 2048 điểm trên 90 nm, bước 0,05 fs, lớp hấp thụ ở hai biên (phần hấp thụ được cộng vào T, R). Lý thuyết tính bằng ma trận truyền. Test: chênh lệch dưới 0,012 cho cả bốn dạng rào.', 'Split-operator Fourier, 2048 points over 90 nm, 0.05 fs step, absorbing layers at both ends (absorbed part is counted in T and R). Theory uses transfer matrices. Test: difference below 0.012 for all four shapes.'],
    units: ['eV, nm, fs với khối lượng electron thật. 1 nm dài 0,27 đơn vị màn hình, 1 eV cao 2,4.', 'eV, nm, fs with the real electron mass. 1 nm is 0.27 screen units, 1 eV is 2.4 high.'],
    reality: ['Rào thật có ba chiều, có tạp chất và nhiệt. Phép đo vị trí ở đây được mô hình bằng một gói Gauss rộng 0,6 nm. Đổi rào khi sóng đang ở trong đó thì đường lý thuyết không còn áp dụng cho lần chạy ấy.', 'Real barriers are three-dimensional with impurities and heat. The position measurement here is modelled by a 0.6 nm Gaussian. If you change the barrier while the wave is inside it, the theory line no longer applies to that run.'],
  },
} satisfies Experiment as Experiment;
