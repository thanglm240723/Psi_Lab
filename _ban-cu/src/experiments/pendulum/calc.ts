import type { Calc, CalcStep, L } from '../../core/types';
import { CD, pendulumPeriod, type Pendulum } from '../../engine/classical/simple';

/** Closed-form quantities of an undamped pendulum released from rest at A, evaluated at angle th (radians). */
export function closed(L: number, m: number, g: number, A: number, th: number) {
  const c = Math.cos(th), v2 = Math.max(0, 2 * g * L * (c - Math.cos(A))), T0 = 2 * Math.PI * Math.sqrt(L / g), k = 1 + A ** 2 / 16 + (11 * A ** 4) / 3072, at = -g * Math.sin(th), an = v2 / L;
  return { T0, k, T: T0 * k, Tex: pendulumPeriod(L, g, Math.abs(A)), s: L * th, x: L * Math.sin(th), h: L * (1 - c), v: Math.sqrt(v2), vm: Math.sqrt(2 * g * L * (1 - Math.cos(A))), at, an, a: Math.hypot(at, an), P: m * g, Pt: -m * g * Math.sin(th), Pn: m * g * c, Fn: m * an, ten: m * g * c + m * an, K: (m * v2) / 2, U: m * g * L * (1 - c), W: m * g * L * (1 - Math.cos(A)) };
}
const f = (v: number, d = 3) => (Number.isFinite(v) ? v.toFixed(d).replace(/^-(0\.?0*)$/, '$1') : '-'), r = (v: number) => String(+v.toFixed(5)), par = (v: string) => (v.startsWith('-') ? `(${v})` : v);
const DEG = 180 / Math.PI, step = (label: L, tex: string, sub: string, res: string, x: { key?: boolean; bar?: number } = {}): CalcStep => ({ label, tex, sub, res, ...x });

export const calc: Calc = {
  topics: [{ key: 'T', label: ['Chu kỳ', 'Period'] }, { key: 'x', label: ['Vị trí', 'Position'] }, { key: 'v', label: ['Vận tốc', 'Velocity'] }, { key: 'F', label: ['Lực', 'Forces'] }, { key: 'W', label: ['Năng lượng', 'Energy'] }, { key: 'D', label: ['Tắt dần', 'Damping'] }],
  steps: (topic, sim: Pendulum) => {
    const { L: len, m, rho = 0, fr = 0, r: rad = 4 } = sim.p, g = sim.g, A = sim.th0, th = sim.y[0], t = sim.t - sim.t0, c = closed(len, m, g, A, th), q = sim.read(), l = r(len), gg = r(g), mm = r(m), a = f(th * DEG, 1), a0 = r(+(A * DEG).toFixed(2)), cs = `\\cos ${par(a)}^\\circ`, sn = `\\sin ${par(a)}^\\circ`;
    const lossy: CalcStep[] = rho || fr ? [{ note: ['Đang có lực cản. Các công thức này bỏ qua lực cản nên lệch dần so với mô phỏng.', 'Drag is on. These formulas ignore it, so they drift away from the simulation.'] }] : [];
    if (topic === 'T') return [
      step(['Đổi góc thả sang radian', 'Release angle in radians'], '\\theta_0[\\text{rad}] = \\theta_0[^\\circ]\\cdot\\frac{\\pi}{180}', `${a0}\\cdot\\frac{\\pi}{180}`, f(A) + ' rad'),
      step(['Chu kỳ khi góc nhỏ', 'Small-angle period'], 'T_0 = 2\\pi\\sqrt{\\frac{L}{g}}', `2\\pi\\sqrt{\\frac{${l}}{${gg}}}`, f(c.T0) + ' s'),
      step(['Hiệu chỉnh vì góc thả lớn', 'Large-angle correction'], 'T \\approx T_0\\left(1+\\frac{\\theta_0^2}{16}+\\frac{11\\theta_0^4}{3072}\\right)', `${f(c.T0)}\\cdot ${f(c.k, 4)}`, f(c.T) + ' s', { key: true }),
      step(['Giá trị chính xác, tích phân elliptic', 'Exact value, elliptic integral'], 'T = \\frac{T_0}{\\operatorname{agm}(1,\\cos\\frac{\\theta_0}{2})}', `\\frac{${f(c.T0)}}{${f(c.T0 / c.Tex, 4)}}`, f(c.Tex) + ' s'),
      step(['Tần số', 'Frequency'], 'f = \\frac{1}{T}', `\\frac{1}{${f(c.Tex)}}`, f(1 / c.Tex) + ' Hz'),
      { note: Number.isFinite(sim.period) ? [`Mô phỏng đo được ${f(sim.period, 4)} s.`, `The simulation measured ${f(sim.period, 4)} s.`] : ['Để con lắc chạy hết hai vòng, mô phỏng sẽ đo được chu kỳ để so sánh.', 'Let it swing for two cycles and the simulation will measure the period.'] },
      { note: ['Khối lượng không có trong công thức, nên đổi khối lượng không đổi chu kỳ.', 'Mass does not appear, so changing it leaves the period alone.'] }];
    if (topic === 'x') return [
      step(['Góc lệch lúc này, giải bằng mô phỏng', 'Current angle, solved numerically'], '\\ddot\\theta = -\\frac{g}{L}\\sin\\theta', `${a}^\\circ`, f(th) + ' rad'),
      step(['Li độ cung', 'Arc displacement'], 's = L\\theta', `${l}\\cdot ${par(f(th))}`, f(c.s) + ' m', { key: true }),
      step(['Tọa độ ngang', 'Horizontal position'], 'x = L\\sin\\theta', `${l}\\cdot ${sn}`, f(c.x) + ' m'),
      step(['Độ cao so với vị trí cân bằng', 'Height above equilibrium'], 'h = L(1-\\cos\\theta)', `${l}(1-${cs})`, f(c.h) + ' m'),
      step(['Nếu dùng công thức góc nhỏ', 'With the small-angle formula'], '\\theta \\approx \\theta_0\\cos\\left(\\sqrt{g/L}\\;t\\right)', `${a0}^\\circ\\cos(${f(Math.sqrt(g / len))}\\cdot ${f(t, 2)})`, f(q.small, 1) + '°'), ...lossy];
    if (topic === 'v') return [
      step(['Tốc độ lúc này', 'Current speed'], 'v = \\sqrt{2gL(\\cos\\theta-\\cos\\theta_0)}', `\\sqrt{2\\cdot ${gg}\\cdot ${l}(${f(Math.cos(th))}-${par(f(Math.cos(A)))})}`, f(c.v) + ' m/s', { key: true }),
      step(['Tốc độ lớn nhất, tại vị trí cân bằng', 'Top speed, at the bottom'], 'v_{\\max} = \\sqrt{2gL(1-\\cos\\theta_0)}', `\\sqrt{2\\cdot ${gg}\\cdot ${l}(1-${par(f(Math.cos(A)))})}`, f(c.vm) + ' m/s'),
      step(['Gia tốc tiếp tuyến', 'Tangential acceleration'], 'a_t = -g\\sin\\theta', `-${gg}\\cdot ${sn}`, f(c.at) + ' m/s²'),
      step(['Gia tốc hướng tâm', 'Centripetal acceleration'], 'a_n = \\frac{v^2}{L}', `\\frac{${f(c.v)}^2}{${l}}`, f(c.an) + ' m/s²'),
      step(['Gia tốc toàn phần', 'Total acceleration'], 'a = \\sqrt{a_t^2+a_n^2}', `\\sqrt{${f(Math.abs(c.at), 2)}^2+${f(c.an, 2)}^2}`, f(c.a) + ' m/s²'),
      { note: [`Mô phỏng: v = ${f(Math.abs(q.v))} m/s.`, `Simulation: v = ${f(Math.abs(q.v))} m/s.`] }, ...lossy];
    if (topic === 'F') return [
      step(['Trọng lực', 'Weight'], 'P = mg', `${mm}\\cdot ${gg}`, f(c.P) + ' N'),
      step(['Thành phần tiếp tuyến, kéo vật về cân bằng', 'Tangential part, the restoring force'], 'P_t = -mg\\sin\\theta', `-${f(c.P)}\\cdot ${sn}`, f(c.Pt) + ' N'),
      step(['Thành phần dọc theo dây', 'Part along the string'], 'P_n = mg\\cos\\theta', `${f(c.P)}\\cdot ${cs}`, f(c.Pn) + ' N'),
      step(['Hợp lực hướng tâm', 'Net centripetal force'], 'F_n = \\frac{mv^2}{L}', `\\frac{${mm}\\cdot ${f(c.v)}^2}{${l}}`, f(c.Fn) + ' N'),
      step(['Lực căng dây', 'Tension'], 'T = mg\\cos\\theta+\\frac{mv^2}{L}', `${par(f(c.Pn))}+${f(c.Fn)}`, f(c.ten) + ' N', { key: true }),
      { note: [`Mô phỏng: T = ${f(q.ten)} N. Lực hướng tâm không phải một lực riêng, nó là hợp lực theo phương của dây.`, `Simulation: T = ${f(q.ten)} N. The centripetal force is not a separate force, it is the net force along the string.`] }, ...lossy];
    if (topic === 'W') return [
      step(['Động năng', 'Kinetic energy'], 'W_k = \\tfrac12 mv^2', `\\tfrac12\\cdot ${mm}\\cdot ${f(c.v)}^2`, f(c.K, 4) + ' J', { bar: c.K / c.W }),
      step(['Thế năng', 'Potential energy'], 'W_t = mgL(1-\\cos\\theta)', `${mm}\\cdot ${gg}\\cdot ${l}(1-${par(f(Math.cos(th)))})`, f(c.U, 4) + ' J', { bar: c.U / c.W }),
      step(['Cơ năng', 'Total energy'], 'W = W_k+W_t', `${f(c.K, 4)}+${f(c.U, 4)}`, f(c.K + c.U, 4) + ' J', { key: true }),
      step(['Kiểm tra bằng lúc thả', 'Check against the release'], 'W = mgL(1-\\cos\\theta_0)', `${mm}\\cdot ${gg}\\cdot ${l}(1-${par(f(Math.cos(A)))})`, f(c.W, 4) + ' J'), ...lossy];
    const S = Math.PI * (rad / 100) ** 2;
    return [
      step(['Tiết diện cản gió', 'Frontal area'], 'S = \\pi r^2', `\\pi\\cdot ${r(rad / 100)}^2`, f(S * 1e4, 2) + ' cm²'),
      step(['Lực cản không khí lúc này', 'Air drag right now'], 'F_{kk} = \\tfrac12\\rho C S v^2', `\\tfrac12\\cdot ${r(rho)}\\cdot ${CD}\\cdot ${r(S)}\\cdot ${f(Math.abs(q.v))}^2`, f(q.Fair, 2) + ' mN'),
      step(['Ma sát điểm treo, quy về quả nặng', 'Pivot friction, referred to the bob'], 'F_{ms} = \\frac{M}{L}', `\\frac{${r(fr)}\\text{ mN·m}}{${l}}`, f(fr / len, 2) + ' mN'),
      step(['Cơ năng còn lại', 'Energy left'], '\\frac{W}{W_0}', `\\frac{${f(q.E, 4)}}{${f(sim.E0, 4)}}`, f(q.Epc, 1) + ' %', { key: true, bar: q.Epc / 100 }),
      step(['Biên độ hiện tại', 'Current amplitude'], '\\cos\\theta_{\\max} = 1-\\frac{W}{mgL}', `1-\\frac{${f(q.E, 4)}}{${f(m * g * len, 4)}}`, f(q.amp, 1) + '°'),
      { note: rho || fr ? ['Cả hai lực luôn ngược chiều vận tốc nên lấy dần cơ năng. Lực cản không khí yếu đi nhanh khi vật chậm lại, còn ma sát điểm treo giữ nguyên độ lớn và làm vật dừng hẳn.', 'Both forces always oppose the motion and drain energy. Air drag fades quickly as the bob slows, pivot friction keeps its size and brings it to a complete stop.'] : ['Cả hai đang bằng 0 nên con lắc dao động mãi. Tăng mật độ không khí hoặc ma sát điểm treo ở thẻ Tham số để thấy nó tắt dần.', 'Both are zero, so it swings forever. Raise the air density or pivot friction in the Parameters tab to see it die out.'] }];
  },
};
