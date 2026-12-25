import type { Experiment } from '../../core/types';
import { Wells } from '../../engine/quantum/sims1d';
import { WAVE_VIEWS } from '../../render/WaveView';
import { C } from '../../render/theme';
import { WELL_METHOD, WL, WellScene, wellProfile } from '../_well';
import { num, sel, ser } from '../_kit';

const c = (i: number, def: number) => num('c' + i, [`Trọng số trạng thái ${i}`, `Weight of state ${i}`], ['Biên độ của trạng thái riêng này trong hỗn hợp. Tổng luôn được chuẩn hóa.', 'Amplitude of this eigenstate in the mix. Always normalised.'], 0, 1, 0.01, def, '', { sym: 'c_' + i });
export default {
  id: 'superposition', order: 15, cat: 'quantum', level: 2, rate: 3, timeUnit: 'fs', camera: { pos: [3, 2.4, 11.5], target: [0, 0.2, 0] }, Scene: ({ sim }) => <WellScene sim={sim} single={false} />, create: (p) => new Wells(p),
  title: ['Chồng chập và đo lường', 'Superposition and measurement'], short: ['Trộn nhiều trạng thái, xem electron lắc qua lại, rồi đo năng lượng để nó chọn một.', 'Mix several states, watch the electron slosh, then measure its energy and force a choice.'], hint: ['Bấm Đo năng lượng: chuyển động dừng lại ngay', 'Press Measure energy: the motion stops at once'],
  params: [c(1, 1), c(2, 1), c(3, 0), c(4, 0),
    num('phase', ['Pha tương đối của trạng thái 2', 'Relative phase of state 2'], ['Quyết định electron nghiêng về bên nào lúc đầu.', 'Decides which side the electron starts on.'], 0, 360, 1, 0, '°', { sym: '\\phi' }),
    sel('kind', ['Loại giếng', 'Type of well'], ['Hình dạng thế năng.', 'Shape of the trap.'], [['inf', ['Vô hạn', 'Infinite']], ['harm', ['Điều hòa', 'Harmonic']], ['double', ['Giếng đôi', 'Double well']]], 'inf'),
    num('w', ['Bề rộng', 'Width'], ['Giếng hẹp thì dao động nhanh.', 'A narrow well oscillates faster.'], 0.8, 5, 0.05, 2, 'nm', { sym: 'w' }),
    num('V0', ['Độ sâu', 'Depth'], ['Thế năng tại mép giếng.', 'Potential at the edge.'], 0.3, 5, 0.05, 2, 'eV', { sym: 'V_0', when: (p) => p.kind !== 'inf' })],
  layers: WL, views: [WAVE_VIEWS[3], WAVE_VIEWS[0], WAVE_VIEWS[1], WAVE_VIEWS[2]],
  readouts: [{ key: 'x', label: ['Vị trí trung bình', 'Mean position'], unit: 'nm' }, { key: 'E', label: ['Năng lượng trung bình', 'Mean energy'], unit: 'eV', digits: 4 }, { key: 'dE', label: ['Độ bất định năng lượng', 'Energy uncertainty'], unit: 'eV', digits: 4 }, { key: 'T', label: ['Chu kỳ hai mức đầu', 'Period of first two levels'], unit: 'fs', digits: 2 }, { key: 'dx', label: ['Δx', 'Δx'], unit: 'nm' }, { key: 'norm', label: ['Tổng xác suất', 'Total probability'], digits: 6 }],
  charts: [
    { type: 'time', key: 'x', title: ['Vị trí trung bình', 'Mean position'], unit: 'nm', series: [ser('x', '⟨x⟩', '⟨x⟩', C.cyan)] },
    { type: 'profile', key: 'd', title: ['Mật độ xác suất và phép đo', 'Probability density and measurements'], xLabel: ['x (nm)', 'x (nm)'], get: wellProfile },
    { type: 'profile', key: 'c', title: ['Xác suất từng mức năng lượng', 'Probability of each energy'], xLabel: ['n', 'n'], get: (s: Wells) => { const n = s.eHist.reduce((a, b) => a + b, 0); return { x: [0, ...s.E.map((_, i) => i + 1), s.E.length + 1], lines: [{ y: [0, ...s.c.map((q) => q.a ** 2), 0], label: ['|cₙ|²', '|cₙ|²'], color: C.violet, bars: true }], points: n ? s.eHist.map((h, i) => ({ x: i + 1, y: h / n, color: C.orange })) : [], yMax: 1.05 }; } },
  ],
  actions: [{ key: 'E', label: ['Đo năng lượng', 'Measure energy'], tip: ['Kết quả là một Eₙ, xác suất |cₙ|², trạng thái sụp đổ về đó', 'Yields one Eₙ with probability |cₙ|² and collapses to it'], run: (s) => s.measureE() }, { key: 'En', label: ['Đo năng lượng 1000 bản sao', 'Measure energy of 1000 copies'], tip: ['Chấm cam là tần suất đo được', 'Orange dots are measured frequencies'], run: (s) => s.ensembleE(1000) }, { key: 'x', label: ['Đo vị trí 5000 bản sao', 'Measure position of 5000 copies'], tip: ['Kiểm chứng |ψ|² tại lúc này', 'Checks |ψ|² at this instant'], run: (s) => s.ensemble(5000) }],
  presets: [
    { name: ['Hai trạng thái', 'Two states'], note: ['Electron lắc trái phải với tần số (E₂ − E₁)/h.', 'Sloshes left and right at (E₂ − E₁)/h.'], p: {} },
    { name: ['Một trạng thái', 'One state'], note: ['Không có gì chuyển động: cần ít nhất hai mức.', 'Nothing moves: you need at least two levels.'], p: { c1: 0 } },
    { name: ['Bốn trạng thái', 'Four states'], note: ['Gói sóng dội qua lại giữa hai tường.', 'A packet bounces between the walls.'], p: { c1: 0.6, c2: 1, c3: 0.9, c4: 0.5 } },
    { name: ['Giếng đôi', 'Double well'], note: ['Electron xuyên hầm qua lại giữa hai giếng.', 'The electron tunnels back and forth between two wells.'], p: { kind: 'double', w: 2, V0: 3 } },
  ],
  learn: {
    what: [['Trạng thái chồng chập không phải là "lúc ở mức này, lúc ở mức kia". Nó ở cả hai cùng lúc, và chính sự lệch pha giữa hai phần tạo ra chuyển động.', 'A superposition is not switching between levels. It is in both at once, and the phase difference between the parts creates the motion.'], ['Khi đo năng lượng, bạn chỉ nhận một giá trị. Sau đó hệ ở hẳn mức ấy, mọi chuyển động dừng lại.', 'Measure the energy and you get a single value. Afterwards the system is in that level only and the motion stops.']],
    formulas: [{ tex: '\\psi(x,t) = \\sum_n c_n\\varphi_n(x)\\,e^{-iE_nt/\\hbar}', note: ['Mỗi phần quay pha với tốc độ riêng.', 'Each part turns at its own rate.'] }, { tex: 'P(E_n) = |c_n|^2', note: ['Xác suất đo được mức n.', 'Chance of measuring level n.'] }, { tex: 'T = \\frac{h}{E_2-E_1}', note: ['Chu kỳ dao động của hỗn hợp hai mức.', 'Oscillation period of a two-level mix.'] }],
    steps: [['Để Hai trạng thái chạy, so chu kỳ trên biểu đồ với số đọc.', 'Let Two states run and compare the chart period with the readout.'], ['Bấm Đo năng lượng. Ghi lại mức nhận được, chạy lại, đo tiếp.', 'Press Measure energy. Note the level, restart, measure again.'], ['Đo 1000 bản sao: chấm cam phải nằm sát đầu cột tím.', 'Measure 1000 copies: orange dots should sit at the bar tops.']],
    questions: [{ q: ['Đổi pha tương đối từ 0° sang 180° thì gì thay đổi, gì giữ nguyên?', 'Move the relative phase from 0° to 180°. What changes and what stays?'], a: ['Electron bắt đầu ở phía bên kia. Xác suất đo từng mức năng lượng giữ nguyên.', 'The electron starts on the other side. Energy probabilities are unchanged.'] }],
    assume: ['Hệ cô lập, phép đo năng lượng lý tưởng.', 'Isolated system, ideal energy measurement.'], method: WELL_METHOD, units: ['eV, nm, fs.', 'eV, nm, fs.'],
    reality: ['Ngoài đời, tương tác với môi trường phá hủy chồng chập rất nhanh. Đó là khó khăn chính của máy tính lượng tử.', 'In practice the environment destroys superpositions quickly, which is the main difficulty of quantum computers.'],
  },
} satisfies Experiment as Experiment;
