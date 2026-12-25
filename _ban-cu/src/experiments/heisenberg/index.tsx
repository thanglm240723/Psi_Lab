import * as THREE from 'three';
import type { Experiment } from '../../core/types';
import { useStore } from '../../core/store';
import { Heisenberg } from '../../engine/quantum/sims1d';
import { Arrow, Extrude } from '../../render/lines';
import { Grid, Tag } from '../../render/Stage';
import { useScene } from '../../render/context';
import { C } from '../../render/theme';
import { num, sel, ser } from '../_kit';

const rgb = (h: string) => new THREE.Color(h).toArray(), cy = rgb(C.cyan), or = rgb(C.orange), SX = 0.55, SK = 1.5;
function Scene({ sim }: { sim: Heisenberg }) {
  const { layers } = useScene(), vi = useStore((s) => s.lang) === 'vi', q = sim.q;
  const bar = (z: number, col: string, f: () => [number, number]) => <>{[1, -1].map((s) => <Arrow key={s} color={col} width={0.035} max={9} get={(o, d) => { const [m, w] = f(); o.set(m, -0.25, z); d.set(s * w, 0, 0); }} />)}</>;
  return <group position-y={-1}>
    {layers.grid && <Grid y={-0.4} size={34} />}
    <Extrude n={500} depth={1.1} z={2} opacity={0.75} fill={(x, h, c) => { for (let i = 0; i < 500; i++) { const X = -10 + (20 * i) / 499, j = Math.min(q.N - 1, Math.max(0, Math.round((X - q.x0) / q.dx))); x[i] = X * SX; h[i] = (q.re[j] ** 2 + q.im[j] ** 2) * 3.4; c.set(cy, 3 * i); } }} />
    <Extrude n={500} depth={1.1} z={-2.2} opacity={0.75} fill={(x, h, c) => { const f = sim.phi(); for (let i = 0; i < 500; i++) { const K = -3.7 + (7.4 * i) / 499, u = K / ((2 * Math.PI) / q.Lx) + q.N / 2, j = Math.floor(u), w = u - j; x[i] = K * SK; h[i] = (f[j] * (1 - w) + f[j + 1] * w) * 3.4; c.set(or, 3 * i); } }} />
    {layers.width && <>{bar(2.8, C.cyan, () => { const s = sim.stats(); return [s.x * SX, s.dx * SX]; })}{bar(-1.4, C.orange, () => { const s = sim.stats(); return [s.k * SK, s.dk * SK]; })}</>}
    <Tag at={[-6, 0.4, 2]} color={C.cyan}>{vi ? 'Vị trí x' : 'Position x'}</Tag><Tag at={[-6, 0.4, -2.2]} color={C.orange}>{vi ? 'Động lượng p' : 'Momentum p'}</Tag>
  </group>;
}
export default {
  id: 'heisenberg', order: 16, cat: 'quantum', level: 2, rate: 2, timeUnit: 'fs', camera: { pos: [2.5, 5.2, 11.5], target: [0, 0.2, 0] }, Scene, create: (p) => new Heisenberg(p),
  title: ['Nguyên lý bất định Heisenberg', "Heisenberg's uncertainty principle"], short: ['Bóp hẹp vị trí và nhìn động lượng phình ra. Tích của hai độ rộng có sàn cứng.', 'Squeeze position and watch momentum bulge. Their product has a hard floor.'], hint: ['Kéo Độ rộng vị trí qua lại và so hai ngọn đồi', 'Move Position width back and forth and compare the two hills'],
  params: [
    num('sig', ['Độ rộng vị trí', 'Position width'], ['Càng nhỏ, vị trí càng rõ và động lượng càng mờ.', 'Smaller means sharper position and blurrier momentum.'], 0.25, 3, 0.01, 0.8, 'nm', { reset: true, sym: '\\Delta x' }),
    sel('shape', ['Hình dạng gói', 'Packet shape'], ['Chỉ dạng Gauss đạt đúng giới hạn nhỏ nhất.', 'Only the Gaussian reaches the exact minimum.'], [['gauss', ['Gauss', 'Gaussian']], ['box', ['Hộp', 'Box']], ['two', ['Hai đỉnh', 'Two peaks']]], 'gauss', { reset: true }),
    num('k0', ['Động lượng trung bình', 'Mean momentum'], ['Dịch ngọn đồi động lượng, không đổi độ rộng.', 'Shifts the momentum hill without changing its width.'], -2, 2, 0.05, 0, 'ħ/nm', { reset: true, sym: 'p_0' }),
  ],
  layers: [{ key: 'width', label: ['Độ rộng Δx, Δp', 'Widths Δx, Δp'], color: C.yellow, def: true }, { key: 'grid', label: ['Lưới', 'Grid'], def: true }],
  readouts: [{ key: 'dx', label: ['Δx', 'Δx'], unit: 'nm', digits: 4 }, { key: 'dp', label: ['Δp', 'Δp'], unit: 'ħ/nm', digits: 4 }, { key: 'prod', label: ['Δx·Δp', 'Δx·Δp'], unit: 'ħ', digits: 4 }, { key: 'min', label: ['Giới hạn', 'Limit'], unit: 'ħ', digits: 4 }, { key: 'sx', label: ['Δx từ phép đo', 'Δx from data'], unit: 'nm' }, { key: 'sp', label: ['Δp từ phép đo', 'Δp from data'], unit: 'ħ/nm' }],
  charts: [
    { type: 'profile', key: 'x', title: ['Đo vị trí', 'Position measurements'], xLabel: ['x (nm)', 'x (nm)'], get: (s: Heisenberg) => { const x = s.hist.centers(), d = s.q.density(); return { x, lines: [...(s.hist.total ? [{ y: s.hist.density(), label: ['Đo được', 'Measured'] as [string, string], color: C.blue, bars: true }] : []), { y: x.map((v) => d[Math.round((v - s.q.x0) / s.q.dx)]), label: ['|ψ(x)|²', '|ψ(x)|²'], color: C.cyan }] }; } },
    { type: 'profile', key: 'p', title: ['Đo động lượng', 'Momentum measurements'], xLabel: ['p (ħ/nm)', 'p (ħ/nm)'], get: (s: Heisenberg) => { const x = s.hk.centers(), f = s.phi(); return { x, lines: [...(s.hk.total ? [{ y: s.hk.density(), label: ['Đo được', 'Measured'] as [string, string], color: C.violet, bars: true }] : []), { y: x.map((k) => f[Math.round(k / ((2 * Math.PI) / s.q.Lx) + s.q.N / 2)]), label: ['|φ(p)|²', '|φ(p)|²'], color: C.orange }] }; } },
    { type: 'time', key: 'pr', title: ['Tích Δx·Δp', 'Product Δx·Δp'], unit: 'ħ', series: [ser('prod', 'Δx·Δp', 'Δx·Δp', C.yellow), ser('min', 'Giới hạn ½', 'Limit ½', C.white, true)] },
  ],
  actions: [{ key: 'e', label: ['Đo 4000 bản sao mỗi loại', 'Measure 4000 copies each'], tip: ['4000 hệ đo vị trí, 4000 hệ khác đo động lượng', '4000 systems for position, another 4000 for momentum'], run: (s) => s.ensemble(4000) }],
  presets: [
    { name: ['Vị trí rõ', 'Sharp position'], note: ['Đồi cyan nhọn, đồi cam bè ra.', 'Sharp cyan hill, broad orange hill.'], p: { sig: 0.3 } },
    { name: ['Động lượng rõ', 'Sharp momentum'], note: ['Đồi cam nhọn, đồi cyan bè ra.', 'Sharp orange hill, broad cyan hill.'], p: { sig: 2.6 } },
    { name: ['Gói hình hộp', 'Box packet'], note: ['Mép sắc sinh ra động lượng lớn, tích vượt xa ½.', 'Sharp edges need large momenta, so the product is well above ½.'], p: { shape: 'box', sig: 1 } },
    { name: ['Hai đỉnh', 'Two peaks'], note: ['Phân bố động lượng có vân giao thoa.', 'The momentum distribution shows interference fringes.'], p: { shape: 'two', sig: 1 } },
  ],
  learn: {
    what: [['Đây không phải do dụng cụ kém. Một sóng ngắn gọn trong không gian buộc phải trộn nhiều bước sóng, mà mỗi bước sóng là một động lượng.', 'This is not about clumsy instruments. A wave squeezed in space has to mix many wavelengths, and each wavelength is a momentum.'], ['Để chạy, gói Gauss nở ra: Δx tăng trong khi Δp giữ nguyên, nên tích chỉ tăng.', 'Let the Gaussian run and it widens: Δx grows while Δp stays fixed, so the product rises.']],
    formulas: [{ tex: '\\Delta x\\,\\Delta p \\ge \\frac{\\hbar}{2}', note: ['Giới hạn dưới cho mọi trạng thái.', 'Lower bound for every state.'] }, { tex: '\\varphi(p) = \\frac{1}{\\sqrt{2\\pi\\hbar}}\\int\\psi(x)\\,e^{-ipx/\\hbar}\\,dx', note: ['Động lượng là biến đổi Fourier của hàm sóng.', 'Momentum is the Fourier transform of the wave.'] }],
    steps: [['Tạm dừng, chạy lại từ đầu, đọc tích Δx·Δp của gói Gauss: đúng 0,5.', 'Pause, restart, and read Δx·Δp for the Gaussian: exactly 0.5.'], ['Bấm Đo 4000 bản sao, so Δx và Δp từ dữ liệu.', 'Press Measure 4000 copies and compare with the data widths.'], ['Thử hai hình dạng còn lại.', 'Try the other two shapes.']],
    questions: [{ q: ['Vì sao phải dùng hai nhóm bản sao khác nhau để đo x và p?', 'Why use two separate groups to measure x and p?'], a: ['Đo x làm thay đổi trạng thái, nên không thể đo tiếp p của trạng thái ban đầu trên cùng một hệ.', 'Measuring x changes the state, so p of the original state cannot then be measured on the same system.'] }],
    assume: ['Hạt tự do khối lượng electron, một chiều.', 'Free particle of electron mass, one dimension.'],
    method: ['Δx và Δp tính trực tiếp từ ψ và FFT của nó trên 2048 điểm. Phép đo lấy mẫu độc lập từ hai phân bố.', 'Δx and Δp are computed from ψ and its FFT on 2048 points. Measurements are sampled independently from both distributions.'],
    units: ['nm và ħ/nm, nên tích tính bằng ħ. Hai ngọn đồi dùng cùng tỉ lệ chiều cao.', 'nm and ħ/nm, so the product is in units of ħ. Both hills share one height scale.'],
    reality: ['Với gói hình hộp, mép được làm tròn 0,06 nm; mép sắc tuyệt đối sẽ có Δp vô hạn.', 'The box edges are rounded over 0.06 nm; perfectly sharp edges would have infinite Δp.'],
  },
} satisfies Experiment as Experiment;
