import type { Experiment, P } from '../../core/types';
import { type Body, G0, NBody } from '../../engine/classical/nbody';
import { C } from '../../render/theme';
import { GLAYERS, GravityScene } from '../_gravity';
import { KUP, num, sel, ser } from '../_kit';
const k = Math.sqrt(G0), COL = [C.cyan, C.orange, C.violet];
function bodies(p: P, d: number): Body[] {
  const m = [p.m1, p.m2, p.m3], mk = (i: number, x: number, z: number, vx: number, vz: number): Body => ({ name: '', m: m[i], x: x + (i === 0 ? d : 0), y: 0, z, vx: vx * k, vy: 0, vz: vz * k, r: 0.2 + 0.1 * Math.cbrt(m[i]), color: COL[i] }); const f = p.vf;
  if (p.kind === 'eight') { const a = 0.97000436, b = 0.24308753, u = -0.93240737, w = -0.86473146; return [mk(0, a, -b, (-u / 2) * f, (-w / 2) * f), mk(1, -a, b, (-u / 2) * f, (-w / 2) * f), mk(2, 0, 0, u * f, w * f)]; }
  if (p.kind === 'pyth') return [mk(0, 0.5, 1.5, 0, 0), mk(1, -1, -0.5, 0, 0), mk(2, 0.5, -0.5, 0, 0)];
  if (p.kind === 'moon') { const v2 = Math.sqrt(m[0] / 1.8), vm = Math.sqrt(m[1] / 0.18); return [mk(0, 0, 0, 0, 0), mk(1, 1.8, 0, 0, v2 * f), mk(2, 1.98, 0, 0, (v2 + vm) * f)]; }
  const M = m[0] + m[1] + m[2], s = 1.7, w = Math.sqrt(M / s ** 3) * f, pt = [0, 1, 2].map((i) => [Math.cos((i * 2 * Math.PI) / 3) * (s / Math.sqrt(3)), Math.sin((i * 2 * Math.PI) / 3) * (s / Math.sqrt(3))]), cx = pt.reduce((a, q, i) => a + (q[0] * m[i]) / M, 0), cz = pt.reduce((a, q, i) => a + (q[1] * m[i]) / M, 0);
  return pt.map(([x, z], i) => mk(i, x - cx, z - cz, -w * (z - cz), w * (x - cx))) as Body[];
}
const mkSim = (p: P) => { const d = Number(p.delta), a = new NBody(p, NBody.toCOM(bodies(p, 0)), 1 / 12000, 0.01); a.twin = new NBody(p, NBody.toCOM(bodies(p, d)), 1 / 12000, 0.01); return a; };
export default {
  id: 'three-body', order: 12, cat: 'classical', level: 3, rate: 0.16, timeUnit: ['năm', 'yr'], camera: { pos: [0, 11, 8.5], target: [0, -0.6, 0] }, create: mkSim,
  Scene: ({ sim }) => <GravityScene sim={sim} S={3.4} vs={0.12} as={0.012} stars={() => true} />,
  title: ['Bài toán ba vật', 'The three-body problem'], short: ['Ba ngôi sao kéo nhau: có nghiệm đẹp như số 8, và có hỗn loạn không đoán trước được.', 'Three stars pulling on each other: some solutions are a perfect figure eight, others are chaos.'], hint: ['Kéo một ngôi sao để phá vỡ cân bằng', 'Drag a star to break the balance'],
  params: [
    sel('kind', ['Cấu hình', 'Configuration'], ['Vị trí và vận tốc ban đầu.', 'Starting positions and velocities.'], [['eight', ['Hình số 8', 'Figure eight']], ['tri', ['Tam giác Lagrange', 'Lagrange triangle']], ['pyth', ['Tam giác 3-4-5', 'Pythagorean 3-4-5']], ['moon', ['Sao, hành tinh, mặt trăng', 'Star, planet, moon']]], 'eight', { reset: true }),
    num('m1', ['Khối lượng A (cyan)', 'Mass A (cyan)'], ['Lực hấp dẫn nó gây ra tỉ lệ với khối lượng.', 'Its pull scales with its mass.'], 0.01, 5, 0.01, 1, 'M☉', { sym: 'm_1' }), num('m2', ['Khối lượng B (cam)', 'Mass B (orange)'], ['Đổi khi đang chạy để thử độ bền của quỹ đạo.', 'Change it mid-run to test the orbit.'], 0.01, 5, 0.01, 1, 'M☉', { sym: 'm_2' }), num('m3', ['Khối lượng C (tím)', 'Mass C (violet)'], ['Như trên.', 'Same as above.'], 0.0001, 5, 0.01, 1, 'M☉', { sym: 'm_3' }),
    num('vf', ['Hệ số vận tốc', 'Speed factor'], ['Nhân mọi vận tốc ban đầu. Khác 1 là lệch khỏi nghiệm chính xác.', 'Multiplies all starting velocities. Anything but 1 leaves the exact solution.'], 0.6, 1.3, 0.005, 1, '×', { reset: true }),
    sel('delta', ['Độ lệch bản sao', 'Offset of the copy'], ['Hệ thứ hai xuất phát lệch đúng chừng này ở sao A, vẽ bằng nét xám.', 'A second system starts with star A shifted by this much, drawn in grey.'], [['1e-9', ['150 m', '150 m']], ['1e-6', ['150 km', '150 km']], ['0.001', ['150 000 km', '150 000 km']]], '1e-6', { reset: true }),
    num('G', ['Hằng số hấp dẫn', 'Gravitational constant'], ['So với giá trị thật.', 'Relative to the real value.'], 0.2, 2, 0.05, 1, '× G', { sym: 'G' }),
  ],
  layers: [...GLAYERS.map((l) => (l.key === 'force' ? { ...l, def: false } : l)), { key: 'twin', label: ['Bản sao lệch', 'Shifted copy'], color: '#8ea2cc', def: true }],
  readouts: [{ key: 'div', label: ['Khoảng cách hai bản', 'Gap between copies'], unit: 'AU', digits: 6 }, { key: 'K', label: ['Động năng', 'Kinetic energy'], digits: 1 }, { key: 'U', label: ['Thế năng', 'Potential energy'], digits: 1 }, { key: 'E', label: ['Tổng năng lượng', 'Total energy'], digits: 2 }, { key: 'dE', label: ['Sai số năng lượng', 'Energy error'] }, { key: 'Lz', label: ['Mô men động lượng', 'Angular momentum'], digits: 3 }],
  charts: [{ type: 'time', key: 'd', title: ['Hai bản sao rời xa nhau, thang log', 'Copies drifting apart, log scale'], unit: 'AU', log: true, series: [ser('div', 'Khoảng cách', 'Gap', C.orange)] }, { type: 'time', key: 'e', title: ['Năng lượng', 'Energy'], series: [KUP.K, KUP.U, KUP.E] }],
  presets: [
    { name: ['Hình số 8', 'Figure eight'], note: ['Nghiệm Chenciner và Montgomery: ba sao đuổi nhau trên một đường.', 'The Chenciner and Montgomery solution: three stars chase each other on one curve.'], p: {} },
    { name: ['Tam giác Lagrange', 'Lagrange triangle'], note: ['Cân bằng nhưng không bền: lệch nhỏ sẽ lớn dần rồi vỡ.', 'Balanced but unstable: a tiny offset grows until it breaks.'], p: { kind: 'tri', delta: '0.001' } },
    { name: ['Bài toán Pythagoras', 'Pythagorean problem'], note: ['Khối lượng 3, 4, 5 thả từ đứng yên. Hỗn loạn, rồi một sao bị văng đi.', 'Masses 3, 4, 5 released from rest. Chaos, then one star is thrown out.'], p: { kind: 'pyth', m1: 3, m2: 4, m3: 5 } },
    { name: ['Sao, hành tinh, mặt trăng', 'Star, planet, moon'], note: ['Phân cấp rõ nên bền: vì sao Hệ Mặt Trời tồn tại lâu.', 'A clear hierarchy is stable: why solar systems last.'], p: { kind: 'moon', m1: 2, m2: 0.1, m3: 0.0001 } },
  ],
  learn: {
    what: [['Hai vật hấp dẫn nhau có nghiệm gọn. Thêm vật thứ ba thì nói chung không còn công thức đóng: phải tính từng bước.', 'Two bodies have a neat solution. Add a third and in general there is no simple closed formula: you must compute step by step.'], ['Ở nhiều cấu hình, sai lệch ban đầu cực nhỏ tăng theo hàm mũ. Biểu đồ log đi lên gần như đường thẳng chính là dấu hiệu của hỗn loạn.', 'In many configurations a minute initial difference grows exponentially. A nearly straight climb on the log chart is the signature of chaos.']],
    formulas: [{ tex: '\\ddot{\\vec r}_i = \\sum_{j\\ne i} \\frac{G m_j(\\vec r_j-\\vec r_i)}{|\\vec r_j-\\vec r_i|^3}', note: ['Mỗi vật chịu lực từ hai vật còn lại.', 'Each body feels the other two.'] }, { tex: '|\\delta(t)| \\approx |\\delta_0|\\,e^{\\lambda t}', note: ['λ dương nghĩa là hỗn loạn.', 'Positive λ means chaos.'] }],
    steps: [['Xem hình số 8 chạy vài vòng.', 'Watch the figure eight for a few laps.'], ['Tăng hệ số vận tốc lên 1,1 và xem nó mất trật tự.', 'Raise the speed factor to 1.1 and watch it lose order.'], ['Chọn bài toán Pythagoras, đổi độ lệch bản sao và so thời điểm hai bản tách nhau.', 'Pick the Pythagorean problem, change the copy offset and compare when the copies part.']],
    questions: [{ q: ['Giảm độ lệch ban đầu 1000 lần thì dự báo được lâu hơn 1000 lần không?', 'Does a 1000 times smaller offset let you predict 1000 times longer?'], a: ['Không. Thời gian dự báo chỉ tăng thêm một lượng cố định, cỡ ln(1000)/λ.', 'No. It only adds a fixed amount, about ln(1000)/λ.'] }],
    assume: ['Chất điểm, hấp dẫn Newton, làm mềm 0,01 AU nên cú sượt rất gần nhẹ hơn thực tế.', 'Point masses, Newtonian gravity, 0.01 AU softening, so very close passes are gentler than real ones.'], method: ['Yoshida symplectic bậc 4, bước 1/12000 năm, hai hệ chạy song song.', '4th-order symplectic Yoshida, 1/12000 year step, two systems in parallel.'], units: ['AU, năm, khối lượng Mặt Trời. 1 AU dài 3,4 đơn vị màn hình.', 'AU, years, solar masses. 1 AU is 3.4 screen units.'],
    reality: ['Trong vùng hỗn loạn, quỹ đạo cụ thể sau thời gian dài phụ thuộc cả vào sai số làm tròn. Hành vi thống kê thì đúng, đường đi chính xác thì không ai dự báo được, kể cả ngoài đời.', 'In the chaotic regime the exact path after a long time depends even on rounding error. The statistics hold; the exact path cannot be predicted, in reality either.'],
  },
} satisfies Experiment as Experiment;
