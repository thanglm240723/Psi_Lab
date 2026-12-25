import type { Experiment } from '../../core/types';
import { Packet } from '../../engine/quantum/sims1d';
import { Grid } from '../../render/Stage';
import { Arrow } from '../../render/lines';
import { useScene } from '../../render/context';
import { PotentialView, WAVE_VIEWS, WaveView } from '../../render/WaveView';
import { C } from '../../render/theme';
import { num, sel, ser } from '../_kit';

const SX = 0.3;
function Scene({ sim }: { sim: Packet }) {
  const { layers, view } = useScene(), q = sim.q, p = sim.p, amp = 1.35 * (2 * Math.PI * p.sig ** 2) ** 0.25, sy = p.pot === 'harm' ? 0.35 : 1.6;
  return <group position-y={-0.3}>
    {layers.grid && <Grid y={-1.9} size={50} />}
    {layers.pot && p.pot !== 'free' && <group position-y={-1.8}><PotentialView V={() => q.V} x0={q.x0} dx={q.dx} sx={SX} sy={sy} depth={3.2} /></group>}
    <WaveView key={p.sig} re={() => q.re} im={() => q.im} N={q.N} x0={q.x0} dx={q.dx} sx={SX} amp={amp} view={view} n={1000} />
    {layers.width && [1, -1].map((s) => <Arrow key={s} color={C.yellow} width={0.03} max={12} get={(o, d) => { const w = sim.mean(); o.set(w.x * SX, -1.55, 0.9); d.set(s * w.dx * SX, 0, 0); }} />)}
    {layers.vel && <Arrow color={C.cyan} get={(o, d) => { const w = sim.mean(); o.set(w.x * SX, 2.1, 0); d.set(w.vg * 3, 0, 0); }} />}
    {!isNaN(sim.lastX) && <mesh position={[sim.lastX * SX, -1.55, 0]}><sphereGeometry args={[0.14, 16, 12]} /><meshBasicMaterial color={C.white} /></mesh>}
  </group>;
}
export default {
  id: 'wave-packet', order: 6, cat: 'wave', level: 2, rate: 9, timeUnit: 'fs', camera: { pos: [4.5, 3.6, 12.5], target: [0, 0, 0] }, Scene, create: (p) => new Packet(p),
  title: ['Hàm sóng và gói sóng', 'Wave function and wave packet'], short: ['Xem ψ xoắn trong không gian phức, lan truyền, tự nở rộng và sụp đổ khi bị đo.', 'See ψ spiral through the complex plane, travel, spread and collapse when measured.'], hint: ['Đổi chế độ hiển thị ở thanh trên, rồi bấm Đo vị trí', 'Switch the display mode above, then press Measure position'],
  params: [
    num('E', ['Động năng', 'Kinetic energy'], ['Năng lượng cao thì bước sóng ngắn và đi nhanh.', 'More energy means shorter wavelength and faster travel.'], 0, 1, 0.01, 0.15, 'eV', { reset: true, sym: 'E' }),
    num('sig', ['Độ rộng ban đầu', 'Initial width'], ['Gói hẹp thì nở nhanh hơn, vì động lượng kém xác định.', 'A narrow packet spreads faster because its momentum is less certain.'], 0.4, 5, 0.1, 1.8, 'nm', { reset: true, sym: '\\sigma_0' }),
    num('xc', ['Vị trí ban đầu', 'Initial position'], ['Tâm gói sóng lúc bắt đầu.', 'Centre of the packet at the start.'], -20, 20, 0.5, -14, 'nm', { reset: true, sym: 'x_0' }),
    num('mass', ['Khối lượng hạt', 'Particle mass'], ['Hạt nặng nở chậm: vì sao quả bóng không nhòe đi.', 'Heavy particles spread slowly: why a ball never blurs.'], 0.2, 10, 0.1, 1, 'mₑ', { reset: true, sym: 'm' }),
    sel('dir', ['Hướng', 'Direction'], ['Hướng chuyển động ban đầu.', 'Initial direction of travel.'], [['right', ['Sang phải', 'Right']], ['left', ['Sang trái', 'Left']]], 'right', { reset: true }),
    sel('pot', ['Thế năng', 'Potential'], ['Môi trường mà hạt đi qua.', 'The landscape the particle crosses.'], [['free', ['Tự do', 'Free']], ['harm', ['Lò xo lượng tử', 'Harmonic']], ['step', ['Bậc thang', 'Step']], ['ramp', ['Dốc đều', 'Ramp']], ['well', ['Giếng', 'Well']]], 'free', { reset: true }),
    num('V', ['Độ lớn thế năng', 'Potential strength'], ['Chiều cao, độ sâu hoặc độ dốc.', 'Height, depth or slope.'], 0, 1.5, 0.01, 0.3, 'eV', { sym: 'V', when: (p) => p.pot !== 'free' }),
  ],
  layers: [{ key: 'pot', label: ['Thế năng', 'Potential'], color: C.orange, def: true }, { key: 'width', label: ['Độ rộng ±Δx', 'Width ±Δx'], color: C.yellow, def: true }, { key: 'vel', label: ['Vận tốc nhóm', 'Group velocity'], color: C.cyan, def: true }, { key: 'grid', label: ['Lưới', 'Grid'], def: true }],
  views: WAVE_VIEWS,
  readouts: [{ key: 'x', label: ['Vị trí trung bình', 'Mean position'], unit: 'nm', digits: 2 }, { key: 'dx', label: ['Độ rộng Δx', 'Width Δx'], unit: 'nm' }, { key: 'th', label: ['Δx lý thuyết khi tự do', 'Theory Δx when free'], unit: 'nm' }, { key: 'dk', label: ['Δp', 'Δp'], unit: 'ħ/nm' }, { key: 'hup', label: ['Δx·Δp', 'Δx·Δp'], unit: 'ħ' }, { key: 'vg', label: ['Vận tốc nhóm', 'Group velocity'], unit: 'nm/fs' }, { key: 'vp', label: ['Vận tốc pha', 'Phase velocity'], unit: 'nm/fs' }, { key: 'E', label: ['Năng lượng trung bình', 'Mean energy'], unit: 'eV', digits: 4 }, { key: 'norm', label: ['Tổng xác suất', 'Total probability'], digits: 6 }],
  charts: [
    { type: 'profile', key: 'psi', title: ['Phần thực, phần ảo và |ψ|', 'Real part, imaginary part and |ψ|'], xLabel: ['x (nm)', 'x (nm)'], get: (s: Packet) => { const q = s.q, x: number[] = [], a: number[] = [], b: number[] = [], c: number[] = []; for (let i = 0; i < q.N; i += 2) { x.push(q.x(i)); a.push(q.re[i]); b.push(q.im[i]); c.push(Math.hypot(q.re[i], q.im[i])); } return { x, lines: [{ y: a, label: ['Re ψ', 'Re ψ'], color: C.cyan }, { y: b, label: ['Im ψ', 'Im ψ'], color: C.violet }, { y: c, label: ['|ψ|', '|ψ|'], color: C.white }] }; } },
    { type: 'profile', key: 'd', title: ['Mật độ xác suất và phép đo', 'Probability density and measurements'], xLabel: ['x (nm)', 'x (nm)'], get: (s: Packet) => { const x = s.hist.centers(), d = s.q.density(); return { x, lines: [...(s.hist.total ? [{ y: s.hist.density(), label: ['Đo được', 'Measured'] as [string, string], color: C.orange, bars: true }] : []), { y: x.map((v) => d[Math.round((v - s.q.x0) / s.q.dx)]), label: ['|ψ|²', '|ψ|²'], color: C.cyan, fill: true }] }; } },
    { type: 'time', key: 'w', title: ['Gói sóng nở rộng', 'Packet spreading'], unit: 'nm', series: [ser('dx', 'Δx tính được', 'Computed Δx', C.yellow), ser('th', 'Lý thuyết tự do', 'Free theory', C.white, true)] },
    { type: 'profile', key: 'k', title: ['Phân bố động lượng', 'Momentum distribution'], xLabel: ['p (ħ/nm)', 'p (ħ/nm)'], get: (s: Packet) => { const f = s.q.momentum(), x: number[] = [], y: number[] = []; for (let j = 0; j < f.length; j++) { const k = s.q.kAt(j); if (Math.abs(k) < 6.5) { x.push(k); y.push(f[j]); } } return { x, lines: [{ y, label: ['|φ(p)|²', '|φ(p)|²'], color: C.blue, fill: true }] }; } },
  ],
  actions: [{ key: 'm', label: ['Đo vị trí', 'Measure position'], tip: ['Lấy mẫu một vị trí theo |ψ|², rồi hàm sóng sụp đổ', 'Samples one position from |ψ|², then the wave collapses'], run: (s) => s.measure() }, { key: 'e', label: ['Đo 5000 bản sao', 'Measure 5000 copies'], tip: ['Thống kê trên các hệ giống hệt, trạng thái đang xem giữ nguyên', 'Statistics over identical systems; the shown state is untouched'], run: (s) => s.ensemble(5000) }],
  presets: [
    { name: ['Hạt tự do', 'Free particle'], note: ['Gói đi đều và nở dần.', 'The packet moves steadily and slowly widens.'], p: {} },
    { name: ['Gói rất hẹp', 'Very narrow packet'], note: ['Δx nhỏ thì Δp lớn: nở bung ra tức thì.', 'Small Δx means large Δp: it bursts outward.'], p: { sig: 0.5, E: 0, xc: 0 } },
    { name: ['Dao động tử', 'Harmonic oscillator'], note: ['Gói sóng lắc qua lại như con lắc.', 'The packet swings back and forth like a pendulum.'], p: { pot: 'harm', V: 0.6, E: 0, xc: -9, sig: 1.1 } },
    { name: ['Rơi trên dốc', 'Down a ramp'], note: ['Bước sóng ngắn dần khi hạt tăng tốc.', 'The wavelength shrinks as it accelerates.'], p: { pot: 'ramp', V: 0.25, E: 0, xc: 14, sig: 1.8 } },
    { name: ['Đi qua giếng', 'Over a well'], note: ['Bị phản xạ một phần dù chỉ là cái hố.', 'Partly reflected, even by a hole.'], p: { pot: 'well', V: 0.4, E: 0.08 } },
  ],
  learn: {
    what: [['Hàm sóng là số phức tại mỗi điểm. Vẽ phần thực theo chiều đứng, phần ảo theo chiều sâu, nó thành một lò xo xoắn. Độ xoắn cho biết động lượng, bán kính cho biết xác suất.', 'The wave function is a complex number at each point. Plot the real part up and the imaginary part in depth and it becomes a coil. The twist tells you momentum, the radius tells you probability.'], ['Màu sắc là pha. Pha không đo trực tiếp được, nhưng chính nó làm sóng chuyển động và giao thoa.', 'Colour is phase. You cannot measure it directly, yet it is what makes the wave move and interfere.']],
    formulas: [{ tex: '\\psi(x,0) = \\frac{e^{-(x-x_0)^2/4\\sigma_0^2}\\,e^{ik_0x}}{(2\\pi\\sigma_0^2)^{1/4}}', note: ['Trạng thái đầu.', 'Initial state.'] }, { tex: '\\Delta x(t) = \\sigma_0\\sqrt{1+\\left(\\frac{\\hbar t}{2m\\sigma_0^2}\\right)^2}', note: ['Tốc độ nở của gói tự do, vẽ nét đứt trên biểu đồ.', 'Spreading of a free packet, dashed on the chart.'] }, { tex: 'v_g = \\frac{\\hbar k}{m} = 2v_p', note: ['Đỉnh gói đi nhanh gấp đôi các gợn sóng bên trong.', 'The packet moves twice as fast as its inner ripples.'] }, { tex: 'P(x) = |\\psi(x)|^2', note: ['Quy tắc Born.', 'The Born rule.'] }],
    steps: [['Bấm từng bước ở chế độ Hàm sóng phức để thấy vòng xoắn quay.', 'Step through in Complex wave mode to see the coil turn.'], ['Đợi gói nở rộng rồi bấm Đo vị trí. Gói co lại đột ngột và nở nhanh hơn.', 'Let it widen, then press Measure position. It snaps narrow and spreads faster.'], ['Bấm Đo 5000 bản sao và so cột cam với đường cyan.', 'Press Measure 5000 copies and compare the orange bars with the cyan curve.']],
    questions: [{ q: ['Sau khi đo, vì sao gói sóng nở nhanh hơn trước?', 'After measuring, why does the packet spread faster than before?'], a: ['Phép đo làm vị trí rõ hơn, nên động lượng kém xác định hơn.', 'The measurement sharpened position, so momentum became less certain.'] }, { q: ['Trong dao động tử, độ rộng nào làm gói không đổi hình?', 'In the oscillator, which width keeps the packet shape constant?'], a: ['Độ rộng của trạng thái cơ bản, √(ħ/2mω). Đó là trạng thái kết hợp.', 'The ground-state width √(ħ/2mω). That is a coherent state.'] }],
    assume: ['Một hạt, một chiều, không tương đối tính. Phép đo có độ phân giải 0,6 nm.', 'One particle, one dimension, non-relativistic. Measurement resolution 0.6 nm.'],
    method: ['Split-operator Fourier, 1024 điểm trên 60 nm, bước 0,05 fs. Tổng xác suất giữ đúng tới 6 chữ số trong test.', 'Split-operator Fourier, 1024 points over 60 nm, 0.05 fs step. Total probability holds to 6 digits in tests.'],
    units: ['eV, nm, fs. 1 nm dài 0,3 đơn vị màn hình.', 'eV, nm, fs. 1 nm is 0.3 screen units.'],
    reality: ['Hai biên có lớp hấp thụ nên sóng rời khung hình thay vì dội lại. Trục đứng và trục sâu là giá trị của ψ, không phải vị trí trong không gian thật.', 'Absorbing edges let the wave leave instead of bouncing back. The vertical and depth axes show the value of ψ, not places in real space.'],
  },
} satisfies Experiment as Experiment;
