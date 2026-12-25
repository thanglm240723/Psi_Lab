import type { Experiment } from '../../core/types';
import { Wells } from '../../engine/quantum/sims1d';
import { WAVE_VIEWS } from '../../render/WaveView';
import { C } from '../../render/theme';
import { WELL_METHOD, WL, WellScene, wellProfile } from '../_well';
import { num, sel, ser } from '../_kit';

export default {
  id: 'well', order: 14, cat: 'quantum', level: 2, rate: 3, timeUnit: 'fs', camera: { pos: [3, 2.4, 11.5], target: [0, 0.2, 0] }, Scene: ({ sim }) => <WellScene sim={sim} single />, create: (p) => new Wells(p),
  title: ['Hạt trong giếng thế', 'Particle in a well'], short: ['Nhốt electron lại và năng lượng của nó chỉ còn nhận vài giá trị rời rạc.', 'Trap an electron and only certain energies are allowed.'], hint: ['Đổi số lượng tử n và đếm số bụng sóng', 'Change the quantum number n and count the humps'],
  params: [
    num('n', ['Số lượng tử', 'Quantum number'], ['Số bụng của hàm sóng. Tự giới hạn khi giếng không chứa đủ mức.', 'Number of humps. Capped when the well holds fewer levels.'], 1, 8, 1, 2, '', { sym: 'n' }),
    sel('kind', ['Loại giếng', 'Type of well'], ['Hình dạng thế năng giam hạt.', 'Shape of the trap.'], [['inf', ['Vô hạn', 'Infinite']], ['finite', ['Hữu hạn', 'Finite']], ['harm', ['Điều hòa', 'Harmonic']], ['double', ['Giếng đôi', 'Double well']]], 'finite'),
    num('w', ['Bề rộng', 'Width'], ['Giếng hẹp đẩy các mức năng lượng lên cao và xa nhau.', 'A narrow well pushes levels up and apart.'], 0.5, 6, 0.05, 2, 'nm', { sym: 'w' }),
    num('V0', ['Độ sâu', 'Depth'], ['Giếng nông chứa ít mức hơn. Với giếng điều hòa: thế năng tại mép.', 'A shallow well holds fewer levels. Harmonic: potential at the edge.'], 0.1, 5, 0.05, 2, 'eV', { sym: 'V_0', when: (p) => p.kind !== 'inf' }),
  ],
  layers: [...WL, { key: 'others', label: ['Hàm sóng các mức khác', 'Other states'], color: '#7fa2ff', def: true }], views: [WAVE_VIEWS[1], WAVE_VIEWS[3], WAVE_VIEWS[0], WAVE_VIEWS[2]],
  readouts: [{ key: 'E', label: ['Năng lượng', 'Energy'], unit: 'eV', digits: 4 }, { key: 'n', label: ['Số mức đã tính', 'Levels computed'], digits: 0 }, { key: 'dx', label: ['Δx', 'Δx'], unit: 'nm' }, { key: 'dk', label: ['Δp', 'Δp'], unit: 'ħ/nm' }, { key: 'out', label: ['Ở ngoài giếng', 'Outside the well'], unit: '%', digits: 2 }, { key: 'lam', label: ['Ánh sáng n=1 → 2', 'Light for n=1 → 2'], unit: 'nm', digits: 0 }, { key: 'phase', label: ['Pha của ψ', 'Phase of ψ'], unit: '°', digits: 0 }, { key: 'norm', label: ['Tổng xác suất', 'Total probability'], digits: 6 }],
  charts: [
    { type: 'profile', key: 'd', title: ['Mật độ xác suất và phép đo', 'Probability density and measurements'], xLabel: ['x (nm)', 'x (nm)'], get: wellProfile },
    { type: 'profile', key: 'E', title: ['Năng lượng theo n', 'Energy against n'], xLabel: ['n', 'n'], get: (s: Wells) => ({ x: [0.5, ...s.E.map((_, i) => i + 1), s.E.length + 0.5], lines: [{ y: [NaN, ...s.E, NaN], label: ['Eₙ (eV)', 'Eₙ (eV)'], color: C.violet }], points: s.E.map((e, i) => ({ x: i + 1, y: e, color: s.c[i].a > 0.5 ? C.yellow : C.violet })) }) },
    { type: 'time', key: 'ph', title: ['Pha quay theo thời gian', 'Phase rotating in time'], unit: '°', series: [ser('phase', 'Pha', 'Phase', C.orange)] },
  ],
  actions: [{ key: 'e', label: ['Đo vị trí 5000 bản sao', 'Measure 5000 copies'], tip: ['Kiểm chứng phân bố |ψ|²', 'Checks the |ψ|² distribution'], run: (s) => s.ensemble(5000) }],
  presets: [
    { name: ['Giếng vô hạn', 'Infinite well'], note: ['Năng lượng tăng theo n².', 'Energy grows as n².'], p: { kind: 'inf', n: 3 } },
    { name: ['Giếng nông', 'Shallow well'], note: ['Hàm sóng tràn ra ngoài đáng kể.', 'The wave leaks far outside.'], p: { V0: 0.2, w: 1.4, n: 1 } },
    { name: ['Dao động tử', 'Harmonic oscillator'], note: ['Các mức cách đều nhau.', 'Evenly spaced levels.'], p: { kind: 'harm', V0: 1, w: 2, n: 3 } },
    { name: ['Giếng đôi', 'Double well'], note: ['Các mức ghép thành cặp gần nhau, như liên kết hóa học.', 'Levels pair up, as in a chemical bond.'], p: { kind: 'double', w: 3, V0: 3, n: 2 } },
  ],
  learn: {
    what: [['Hàm sóng phải khớp với bức tường, giống dây đàn bị giữ hai đầu. Chỉ một số bước sóng vừa khít, nên chỉ một số năng lượng tồn tại.', 'The wave must fit between the walls, like a string held at both ends. Only certain wavelengths fit, so only certain energies exist.'], ['Trạng thái riêng có phần thực và phần ảo quay liên tục, nhưng |ψ|² đứng yên. Vì vậy gọi là trạng thái dừng.', 'In an eigenstate the real and imaginary parts keep turning, but |ψ|² stands still. Hence the name stationary state.']],
    formulas: [{ tex: 'E_n = \\frac{n^2\\pi^2\\hbar^2}{2mw^2}', note: ['Giếng vô hạn.', 'Infinite well.'] }, { tex: 'E_n = \\hbar\\omega\\left(n-\\tfrac12\\right)', note: ['Dao động tử, đếm từ n = 1.', 'Oscillator, counting from n = 1.'] }, { tex: '\\hat H\\varphi_n = E_n\\varphi_n,\\quad \\psi_n(t)=\\varphi_n e^{-iE_nt/\\hbar}', note: ['Trạng thái riêng chỉ đổi pha theo thời gian.', 'An eigenstate only changes phase in time.'] }],
    steps: [['Tăng n từ 1 tới 4, đếm số bụng.', 'Raise n from 1 to 4 and count the humps.'], ['Chọn Giếng vô hạn rồi giảm bề rộng một nửa: năng lượng tăng đúng 4 lần.', 'Pick Infinite well and halve the width: energy rises exactly fourfold.'], ['Chuyển sang giếng hữu hạn, hạ độ sâu tới khi chỉ còn một mức.', 'Switch to a finite well and reduce the depth until one level is left.']],
    questions: [{ q: ['Vì sao năng lượng thấp nhất không bằng 0?', 'Why is the lowest energy not zero?'], a: ['Bị nhốt thì Δx hữu hạn, nên Δp không thể bằng 0 và hạt luôn còn động năng.', 'Confinement limits Δx, so Δp cannot be zero and some kinetic energy always remains.'] }],
    assume: ['Một electron, một chiều, tường đứng yên. Hiển thị tối đa 8 mức.', 'One electron, one dimension, fixed walls. At most 8 levels are shown.'], method: WELL_METHOD,
    units: ['eV, nm, fs. Hàm sóng được nâng lên ngang mức năng lượng của nó cho dễ nhìn.', 'eV, nm, fs. The wave is raised to its energy level for clarity.'],
    reality: ['Chấm lượng tử trong màn hình QLED là giếng thế thật, nhưng ba chiều và electron có khối lượng hiệu dụng khác.', 'Quantum dots in QLED screens are real wells, but three-dimensional and with a different effective electron mass.'],
  },
} satisfies Experiment as Experiment;
