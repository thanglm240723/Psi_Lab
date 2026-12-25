import type { Experiment, P } from '../../core/types';
import { type Body, EARTH, G0, NBody } from '../../engine/classical/nbody';
import { C } from '../../render/theme';
import { GLAYERS, GravityScene } from '../_gravity';
import { KUP, num, sel, ser } from '../_kit';

const S = 4.2, mk = (name: string, m: number, x: number, vz: number, r: number, color: string): Body => ({ name, m, x, y: 0, z: 0, vx: 0, vy: 0, vz, r, color });
const turn = (b: Body, a: number) => { const c = Math.cos(a), s = Math.sin(a), { x, vz } = b; return { ...b, x: x * c, z: x * s, vx: -vz * s, vz: vz * c }; };
function build(p: P) {
  const G = G0 * p.G, v = (M: number, r: number) => Math.sqrt((G * M) / r); let b: Body[];
  if (p.sys === 'inner') b = [mk('', p.M, 0, 0, 0.42, '#ffcf6b'), turn(mk('', 0.055 * EARTH, 0.387, v(p.M, 0.387), 0.1, '#c5b8a8'), 0.4), turn(mk('', 0.815 * EARTH, 0.723, v(p.M, 0.723), 0.16, '#ffb56b'), 2.6), turn(mk('', EARTH, 1, v(p.M, 1), 0.17, '#5aa8ff'), 4.3), turn(mk('', 0.107 * EARTH, 1.524, v(p.M, 1.524), 0.13, '#ff6f4f'), 5.6)];
  else if (p.sys === 'binary') { const m2 = 0.6, d = 0.55, w = Math.sqrt((G * (p.M + m2)) / d ** 3); b = [mk('', p.M, (-d * m2) / (p.M + m2), (-w * d * m2) / (p.M + m2), 0.38, '#ffcf6b'), mk('', p.mp * EARTH, p.r0 * 1.5, v(p.M + m2, p.r0 * 1.5) * p.vf, 0.17, '#5aa8ff'), mk('', m2, (d * p.M) / (p.M + m2), (w * d * p.M) / (p.M + m2), 0.32, '#ff8b5e')]; }
  else b = [mk('', p.M, 0, 0, 0.45, '#ffcf6b'), mk('', p.mp * EARTH, p.r0, v(p.M, p.r0) * p.vf, 0.18, '#5aa8ff')];
  return new NBody(p, NBody.toCOM(b));
}
const add = (s: NBody) => { if (s.bodies.length >= 12) return; const r = 0.5 + Math.random() * 1.9, st = s.bodies[0], cols = ['#ff9f45', '#a27bff', '#5ff0b8', '#ff7fae', '#c9d6f2']; const b = turn(mk('', EARTH * s.p.mp, r, Math.sqrt((s.G * st.m) / r), 0.15, cols[s.bodies.length % 5]), Math.random() * 6.28); b.x += st.x; b.z += st.z; b.vx += st.vx; b.vz += st.vz; s.bodies.push(b); s.sel = s.bodies.length - 1; s.rebase(); };
export default {
  id: 'gravity', order: 2, cat: 'classical', level: 1, rate: 0.22, timeUnit: ['năm', 'yr'], camera: { pos: [1, 9.5, 11], target: [0, -0.6, 0] },
  Scene: ({ sim }) => <GravityScene sim={sim} S={S} vs={0.19} as={0.03} />,
  title: ['Hấp dẫn và quỹ đạo hành tinh', 'Gravity and planetary orbits'], short: ['Phóng hành tinh quanh Mặt Trời, bẻ cong trường thế và kiểm chứng ba định luật Kepler.', "Launch planets around the Sun, bend the potential field and check Kepler's three laws."],
  hint: ['Kéo hành tinh hoặc ngôi sao sang chỗ khác', 'Drag a planet or the star somewhere else'], create: build,
  params: [
    sel('sys', ['Hệ', 'System'], ['Tập hợp thiên thể ban đầu.', 'Starting set of bodies.'], [['one', ['Một hành tinh', 'One planet']], ['inner', ['Bốn hành tinh đá', 'Four rocky planets']], ['binary', ['Hành tinh của sao đôi', 'Planet of a binary star']]], 'one', { reset: true }),
    num('M', ['Khối lượng sao', 'Star mass'], ['Đổi khi đang chạy để thấy quỹ đạo thắt lại hoặc nở ra.', 'Change it mid-run and the orbit tightens or widens.'], 0.1, 3, 0.05, 1, 'M☉', { sym: 'M' }),
    num('r0', ['Khoảng cách ban đầu', 'Starting distance'], ['Khoảng cách từ sao lúc phóng.', 'Distance from the star at launch.'], 0.4, 2.2, 0.05, 1, 'AU', { reset: true, sym: 'r_0', when: (p) => p.sys !== 'inner' }),
    num('vf', ['Vận tốc phóng', 'Launch speed'], ['Tỉ số so với vận tốc quỹ đạo tròn. Từ 1,414 trở lên thì thoát ly.', 'Relative to circular-orbit speed. At 1.414 and above it escapes.'], 0.3, 1.6, 0.01, 0.85, '× v₀', { reset: true, sym: 'v/v_c', when: (p) => p.sys !== 'inner' }),
    num('mp', ['Khối lượng hành tinh', 'Planet mass'], ['Đủ lớn thì ngôi sao cũng lắc lư thấy rõ. Sao Mộc bằng 318.', 'When large enough the star visibly wobbles. Jupiter is 318.'], 1, 30000, 1, 1, 'M⊕', { reset: true, sym: 'm', when: (p) => p.sys !== 'inner' }),
    num('G', ['Hằng số hấp dẫn', 'Gravitational constant'], ['So với giá trị thật. Một vũ trụ khác sẽ ra sao?', 'Relative to the real value. What would another universe do?'], 0.1, 3, 0.05, 1, '× G', { sym: 'G' }),
  ],
  layers: GLAYERS,
  readouts: [{ key: 'r', label: ['Khoảng cách tới sao', 'Distance to star'], unit: 'AU' }, { key: 'v', label: ['Tốc độ', 'Speed'], unit: 'km/s', digits: 2 }, { key: 'acc', label: ['Gia tốc', 'Acceleration'], unit: 'm/s²', digits: 5 }, { key: 'a', label: ['Bán trục lớn', 'Semi-major axis'], unit: 'AU' }, { key: 'e', label: ['Tâm sai', 'Eccentricity'] }, { key: 'T', label: ['Chu kỳ', 'Period'], unit: 'yr' }, { key: 'sweep', label: ['Tốc độ quét diện tích', 'Areal velocity'], unit: 'AU²/yr' }, { key: 'dE', label: ['Sai số năng lượng', 'Energy error'] }],
  charts: [{ type: 'time', key: 'r', title: ['Khoảng cách', 'Distance'], unit: 'AU', series: [ser('r', 'r', 'r', C.cyan)] }, { type: 'time', key: 'v', title: ['Tốc độ', 'Speed'], unit: 'km/s', series: [ser('v', 'v', 'v', C.orange)] }, { type: 'time', key: 's', title: ['Định luật Kepler II: tốc độ quét', 'Kepler II: areal velocity'], unit: 'AU²/yr', series: [ser('sweep', 'dA/dt', 'dA/dt', C.violet)] }, { type: 'time', key: 'e', title: ['Năng lượng', 'Energy'], unit: 'M☉·AU²/yr²', series: [KUP.K, KUP.U, KUP.E] }],
  actions: [{ key: 'add', label: ['Thêm hành tinh', 'Add a planet'], tip: ['Hành tinh mới ở quỹ đạo tròn ngẫu nhiên', 'New planet on a random circular orbit'], run: add }, { key: 'rm', label: ['Xóa vật đang chọn', 'Remove selected'], tip: ['Bấm vào một hành tinh để chọn', 'Click a planet to select it'], run: (s: NBody) => { if (s.bodies.length > 2 && s.sel > 0) { s.bodies.splice(s.sel, 1); s.sel = 1; s.rebase(); } } }],
  presets: [
    { name: ['Trái Đất', 'Earth'], note: ['Quỹ đạo tròn, một vòng mất đúng một năm.', 'Circular orbit, one lap takes exactly one year.'], p: { vf: 1 } },
    { name: ['Sao chổi', 'Comet'], note: ['Elip rất dẹt: chậm ở xa, vụt nhanh khi gần sao.', 'A stretched ellipse: slow far out, fast near the star.'], p: { r0: 2, vf: 0.45 } },
    { name: ['Vận tốc thoát ly', 'Escape velocity'], note: ['Tổng năng lượng không còn âm: hành tinh không quay lại.', 'Total energy is no longer negative: the planet never returns.'], p: { r0: 0.6, vf: 1.42 } },
    { name: ['Bốn hành tinh đá', 'Rocky planets'], note: ['Sao Thủy, Kim, Trái Đất, Hỏa với khối lượng và bán kính quỹ đạo thật.', 'Mercury, Venus, Earth and Mars with real masses and orbit sizes.'], p: { sys: 'inner' } },
    { name: ['Sao đôi', 'Binary star'], note: ['Hành tinh quay quanh hai mặt trời.', 'A planet circling two suns.'], p: { sys: 'binary', r0: 1.2, vf: 1 } },
    { name: ['Hành tinh khổng lồ', 'Massive planet'], note: ['Hai vật cùng quay quanh khối tâm chung.', 'Both bodies orbit their common centre of mass.'], p: { mp: 30000, vf: 1, r0: 1.4 } },
  ],
  learn: {
    what: [['Hành tinh luôn rơi về phía sao, nhưng nó đi ngang đủ nhanh nên cứ rơi trượt mãi. Quỹ đạo chính là một cú rơi không bao giờ chạm đất.', 'A planet is always falling towards its star, but moves sideways fast enough to keep missing it. An orbit is a fall that never lands.'], ['Tấm lưới cong biểu diễn thế hấp dẫn: càng sâu, lực kéo càng mạnh. Hành tinh nhẹ không tạo vết lõm nhìn thấy được vì nó thật sự quá nhẹ so với sao.', 'The curved sheet shows gravitational potential: the steeper, the stronger the pull. A light planet leaves no visible dent because it really is that light compared with the star.']],
    formulas: [{ tex: '\\vec F = -\\frac{G M m}{r^2}\\,\\hat r', note: ['Lực giảm theo bình phương khoảng cách.', 'Force falls with the square of distance.'] }, { tex: 'T^2 = \\frac{4\\pi^2}{G(M+m)}\\,a^3', note: ['Kepler III: quỹ đạo càng rộng, chu kỳ càng dài.', 'Kepler III: wider orbits take longer.'] }, { tex: '\\frac{dA}{dt} = \\frac{L}{2m} = \\text{const}', note: ['Kepler II: quét diện tích bằng nhau trong thời gian bằng nhau.', 'Kepler II: equal areas in equal times.'] }, { tex: 'v_{esc} = \\sqrt{\\frac{2GM}{r}} = \\sqrt2\\, v_c', note: ['Vận tốc tối thiểu để thoát khỏi sao.', 'Least speed that escapes the star.'] }],
    steps: [['Chọn Trái Đất, đợi một vòng, đọc chu kỳ.', 'Pick Earth, wait for one lap, read the period.'], ['Giảm vận tốc phóng xuống 0,7 và so tốc độ ở gần và ở xa.', 'Lower launch speed to 0.7 and compare speed near and far.'], ['Xem biểu đồ tốc độ quét: đường phải nằm ngang dù tốc độ thay đổi.', 'Watch the areal-velocity chart: it stays flat although the speed changes.']],
    questions: [{ q: ['Đặt khoảng cách 1,59 AU với quỹ đạo tròn. Chu kỳ là bao nhiêu? Vì sao?', 'Set a circular orbit at 1.59 AU. What is the period, and why?'], a: ['Khoảng 2 năm, vì 1,59³ ≈ 4 = 2².', 'About 2 years, since 1.59³ ≈ 4 = 2².'] }, { q: ['Đột ngột giảm nửa khối lượng sao khi hành tinh đang ở quỹ đạo tròn. Điều gì xảy ra?', 'Suddenly halve the star mass while the planet is on a circular orbit. What happens?'], a: ['Vận tốc hiện tại vừa bằng vận tốc thoát ly mới: hành tinh bay ra theo parabol.', 'Its current speed equals the new escape speed: it leaves on a parabola.'] }],
    assume: ['Hấp dẫn Newton giữa các chất điểm, làm mềm ở khoảng cách 0,004 AU. Không va chạm, không thuyết tương đối.', 'Newtonian gravity between point masses, softened below 0.004 AU. No collisions, no relativity.'],
    method: ['Cộng lực trực tiếp từng cặp, tích phân symplectic Yoshida bậc 4, bước 1/2000 năm (khoảng 4,4 giờ). Test tự động: sai số năng lượng dưới 10⁻⁸ sau 20 năm.', 'Direct pairwise sum, 4th-order symplectic Yoshida integrator, 1/2000 year step (about 4.4 hours). Automated test: energy error under 10⁻⁸ after 20 years.'],
    units: ['AU, năm, khối lượng Mặt Trời, nên G = 4π². 1 AU dài 4,2 đơn vị màn hình.', 'AU, years and solar masses, so G = 4π². 1 AU is 4.2 screen units.'],
    reality: ['Kích thước sao và hành tinh được phóng to nhiều lần để nhìn thấy. Khoảng cách thì đúng tỉ lệ. Quỹ đạo thật còn lệch nhỏ do các hành tinh khác và thuyết tương đối rộng.', 'Star and planet sizes are greatly enlarged so you can see them. Distances are to scale. Real orbits also shift slightly from other planets and general relativity.'],
  },
} satisfies Experiment as Experiment;
