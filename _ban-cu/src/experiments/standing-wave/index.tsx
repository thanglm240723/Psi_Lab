import { useRef } from 'react';
import type * as THREE from 'three';
import type { Experiment } from '../../core/types';
import { NS, StringWave } from '../../engine/waves/waves';
import { Curve } from '../../render/lines';
import { Grid } from '../../render/Stage';
import { useDrag, useScene } from '../../render/context';
import { C } from '../../render/theme';
import { bool, num, sel, ser } from '../_kit';

const S = 6, H = 6;
function Scene({ sim }: { sim: StringWave }) {
  const { layers } = useScene(), X = (i: number) => (sim.x(i) - 1) * S, cache = useRef<{ t: number; v: any }>({ t: -1, v: null });
  const d = useDrag([0, 0, 1], { move: (p: THREE.Vector3) => { sim.held = 1; sim.pluckAt(p.x / S + 1, Math.max(-0.35, Math.min(0.35, p.y / H))); }, end: () => { sim.held = -1; } });
  const line = (f: () => ArrayLike<number>, col: string, w: number, o: number, z: number, sg = 1) => <Curve max={NS} width={w} color={col} opacity={o} fill={(l) => { const y = f(); for (let i = 0; i < NS; i++) l.p.set([X(i), y[i] * H * sg, z], 3 * i); return NS; }} />;
  const sp = () => { const q = cache.current; if (q.t !== sim.t || !q.v) { q.v = sim.split(); q.t = sim.t; } return q.v; };
  return <group>
    {layers.grid && <group rotation-x={Math.PI / 2} position-z={-1.2}><Grid size={34} /></group>}
    {layers.env && <>{line(() => sim.env, C.yellow, 1.5, 0.55, -0.05)}{line(() => sim.env, C.yellow, 1.5, 0.55, -0.05, -1)}</>}
    {layers.right && line(() => sp().r, C.orange, 2, 0.8, 0.5)}{layers.left && line(() => sp().l, C.violet, 2, 0.8, 0.5)}{line(() => sim.u, C.cyan, 5, 1, 0)}
    {layers.nodes && <Curve max={NS} width={9} color={C.white} fill={(l) => { let m = 0; for (const e of sim.env) m = Math.max(m, e); for (let i = 0; i < NS; i++) { l.p.set([X(i), 0, 0.1], 3 * i); l.c[4 * i + 3] = m > 0.01 && sim.env[i] < 0.07 * m ? 1 : 0; } return NS; }} />}
    <mesh position={[-S - 0.15, 0, 0]}><boxGeometry args={[0.3, 0.9, 0.9]} /><meshStandardMaterial color={sim.p.mode === 'drive' ? C.orange : '#34549f'} /></mesh>
    {sim.p.end === 'free' ? <mesh position={[S + 0.1, 0, 0]}><cylinderGeometry args={[0.05, 0.05, 4.6, 12]} /><meshStandardMaterial color="#8fa8dd" metalness={0.6} /></mesh> : <mesh position={[S + 0.15, 0, 0]}><boxGeometry args={[0.3, 0.9, 0.9]} /><meshStandardMaterial color={sim.p.end === 'absorb' ? '#1a2a50' : '#34549f'} /></mesh>}
    <mesh {...d}><planeGeometry args={[2 * S, 2.6]} /><meshBasicMaterial transparent opacity={0} depthWrite={false} /></mesh>
  </group>;
}
export default {
  id: 'standing-wave', order: 20, cat: 'wave', level: 1, rate: 0.12, timeUnit: 's', camera: { pos: [1.5, 2, 11], target: [0, 0, 0] }, Scene, create: (p) => new StringWave(p),
  title: ['Sóng dừng và chồng chập sóng', 'Standing waves and superposition'], short: ['Rung một sợi dây đúng nhịp để nút và bụng hiện ra, hoặc kéo dây rồi thả như đàn.', 'Shake a string at the right pace and nodes appear, or pluck it like a guitar.'], hint: ['Kéo sợi dây lên rồi thả', 'Pull the string and let go'],
  params: [
    sel('mode', ['Cách kích thích', 'How it starts'], ['Cách tạo sóng trên dây.', 'How the wave is made.'], [['drive', ['Rung đầu dây', 'Shake one end']], ['pluck', ['Gảy dây', 'Pluck']], ['mode', ['Họa âm thuần', 'Pure harmonic']], ['pulse', ['Một xung', 'One pulse']], ['cross', ['Hai xung gặp nhau', 'Two pulses meeting']]], 'drive', { reset: true }),
    num('f', ['Tần số rung', 'Drive frequency'], ['Trùng một họa âm thì biên độ lớn vọt.', 'On a harmonic the amplitude shoots up.'], 2, 80, 0.1, 30, 'Hz', { sym: 'f', when: (p) => p.mode === 'drive' }),
    num('n', ['Họa âm', 'Harmonic'], ['Số bụng sóng.', 'Number of loops.'], 1, 10, 1, 3, '', { reset: true, sym: 'n', when: (p) => p.mode === 'mode' }),
    num('A', ['Biên độ', 'Amplitude'], ['Ở chế độ rung, đầu dây chỉ rung 12% giá trị này.', 'When shaking, the end moves only 12% of this.'], 0.02, 0.3, 0.01, 0.2, 'm', { reset: true, sym: 'A' }),
    num('T', ['Lực căng', 'Tension'], ['Căng hơn thì sóng chạy nhanh, âm cao hơn.', 'Tighter means faster waves and higher pitch.'], 5, 100, 1, 16, 'N', { sym: 'T' }),
    num('mu', ['Khối lượng mỗi mét', 'Mass per metre'], ['Dây nặng thì âm trầm.', 'A heavier string sounds lower.'], 0.002, 0.05, 0.001, 0.01, 'kg/m', { sym: '\\mu' }),
    num('damp', ['Tắt dần', 'Damping'], ['Tốc độ mất năng lượng.', 'How fast energy is lost.'], 0, 20, 0.1, 2.5, '1/s', { sym: '\\gamma' }),
    sel('end', ['Đầu bên phải', 'Right end'], ['Đầu cố định phản xạ lật ngược xung, đầu tự do thì không.', 'A fixed end flips the pulse, a free end does not.'], [['fixed', ['Cố định', 'Fixed']], ['free', ['Tự do', 'Free']], ['absorb', ['Hấp thụ', 'Absorbing']]], 'fixed'),
    bool('inv', ['Lật xung thứ hai', 'Flip the second pulse'], ['Hai xung ngược dấu triệt tiêu nhau trong khoảnh khắc.', 'Opposite pulses cancel for an instant.'], false, { reset: true, when: (p) => p.mode === 'cross' }),
  ],
  layers: [{ key: 'right', label: ['Sóng chạy sang phải', 'Right-moving wave'], color: C.orange, def: true }, { key: 'left', label: ['Sóng chạy sang trái', 'Left-moving wave'], color: C.violet, def: true }, { key: 'env', label: ['Đường bao', 'Envelope'], color: C.yellow, def: true }, { key: 'nodes', label: ['Nút sóng', 'Nodes'], color: C.white, def: true }, { key: 'grid', label: ['Lưới', 'Grid'], def: true }],
  readouts: [{ key: 'c', label: ['Tốc độ sóng', 'Wave speed'], unit: 'm/s', digits: 1 }, { key: 'f1', label: ['Tần số cơ bản', 'Fundamental'], unit: 'Hz', digits: 2 }, { key: 'ratio', label: ['f trên tần số cơ bản', 'f over fundamental'], digits: 2 }, { key: 'lam', label: ['Bước sóng', 'Wavelength'], unit: 'm' }, { key: 'amp', label: ['Biên độ lớn nhất', 'Largest amplitude'], unit: 'm' }, { key: 'E', label: ['Năng lượng dây', 'String energy'], unit: 'J' }],
  charts: [
    { type: 'profile', key: 'u', title: ['Hình dạng dây', 'Shape of the string'], xLabel: ['x (m)', 'x (m)'], get: (s: StringWave) => { const { r, l } = s.split(); return { x: Array.from({ length: NS }, (_, i) => s.x(i)), lines: [{ y: r, label: ['Sang phải', 'Right-moving'], color: C.orange }, { y: l, label: ['Sang trái', 'Left-moving'], color: C.violet }, { y: s.u, label: ['Tổng', 'Sum'], color: C.cyan }], yMax: 0.36, yMin: -0.36 }; } },
    { type: 'time', key: 'y', title: ['Dao động tại x = 0,5 m và 1 m', 'Motion at x = 0.5 m and 1 m'], unit: 'm', series: [ser('q', '0,5 m', '0.5 m', C.orange), ser('mid', '1 m', '1 m', C.cyan)] },
    { type: 'time', key: 'E', title: ['Năng lượng', 'Energy'], unit: 'J', series: [ser('K', 'Động năng', 'Kinetic', C.cyan), ser('U', 'Thế năng', 'Potential', C.violet), ser('E', 'Tổng', 'Total', C.yellow)] },
  ],
  presets: [
    { name: ['Cộng hưởng họa âm 3', 'Third-harmonic resonance'], note: ['Tần số 30 Hz bằng 3 lần tần số cơ bản: ba bụng rõ rệt.', '30 Hz is three times the fundamental: three clear loops.'], p: {} },
    { name: ['Lệch nhịp', 'Off resonance'], note: ['35 Hz nằm giữa hai họa âm, dây chỉ lăn tăn.', '35 Hz sits between harmonics and the string barely moves.'], p: { f: 35 } },
    { name: ['Hai xung gặp nhau', 'Two pulses meeting'], note: ['Đi xuyên qua nhau như không có gì xảy ra.', 'They pass through each other untouched.'], p: { mode: 'cross', damp: 0 } },
    { name: ['Phản xạ đầu cố định', 'Reflection at a fixed end'], note: ['Xung quay lại và lộn ngược.', 'The pulse returns upside down.'], p: { mode: 'pulse', damp: 0 } },
    { name: ['Gảy đàn', 'Guitar pluck'], note: ['Nhiều họa âm cùng lúc, góc nhọn chạy dọc dây.', 'Many harmonics at once, with a kink running along the string.'], p: { mode: 'pluck', damp: 0.6 } },
  ],
  learn: {
    what: [['Sóng dừng là hai sóng giống nhau chạy ngược chiều. Ở nút chúng luôn triệt tiêu, ở bụng chúng luôn cộng lại.', 'A standing wave is two equal waves travelling in opposite directions. At nodes they always cancel, at antinodes they always add.'], ['Hai đường cam và tím được tách ra từ chính trạng thái hiện tại của dây, không phải vẽ thêm.', 'The orange and violet curves are extracted from the actual state of the string, not added for show.']],
    formulas: [{ tex: '\\frac{\\partial^2 y}{\\partial t^2} = \\frac{T}{\\mu}\\frac{\\partial^2 y}{\\partial x^2} - \\gamma\\frac{\\partial y}{\\partial t}', note: ['Phương trình sóng trên dây có tắt dần.', 'Wave equation for a damped string.'] }, { tex: 'f_n = \\frac{n}{2L}\\sqrt{\\frac{T}{\\mu}}', note: ['Các họa âm khi hai đầu cố định, L = 2 m.', 'Harmonics with both ends fixed, L = 2 m.'] }, { tex: 'y = F(x-ct) + G(x+ct)', note: ['Khi không tắt dần, mọi sóng trên dây là tổng của hai sóng chạy.', 'Without damping, every string wave is the sum of two travelling waves.'] }],
    steps: [['Tăng tần số rung từ 10 tới 50 Hz, dừng ở mỗi chỗ biên độ vọt lên.', 'Sweep from 10 to 50 Hz and stop wherever the amplitude jumps.'], ['Đếm số bụng và so với f trên tần số cơ bản.', 'Count the loops and compare with f over fundamental.'], ['Kéo dây rồi thả ở các vị trí khác nhau.', 'Pluck the string at different places.']],
    questions: [{ q: ['Hai xung ngược dấu triệt tiêu hoàn toàn trong khoảnh khắc. Năng lượng đi đâu?', 'Opposite pulses cancel completely for an instant. Where is the energy?'], a: ['Toàn bộ nằm ở động năng: dây phẳng nhưng đang chuyển động nhanh nhất.', 'All in motion: the string is flat but moving at its fastest.'] }, { q: ['Muốn âm cao gấp đôi phải tăng lực căng mấy lần?', 'How much more tension for double the pitch?'], a: ['Bốn lần, vì tần số tỉ lệ với căn bậc hai của lực căng.', 'Four times, since frequency scales with the square root of tension.'] }],
    assume: ['Dây lý tưởng dài 2 m, không cứng, biên độ nhỏ nên lực căng coi như không đổi.', 'Ideal 2 m string with no stiffness; small amplitude so tension stays constant.'],
    method: ['Sai phân leapfrog với số Courant bằng 1, chính xác tới sai số làm tròn khi không tắt dần. 401 điểm.', 'Leapfrog differences at Courant number 1, exact to round-off without damping. 401 points.'],
    units: ['SI. Thời gian chạy chậm khoảng 8 lần. 1 m dài 6 đơn vị màn hình.', 'SI. Time runs about 8 times slower. 1 m is 6 screen units.'],
    reality: ['Dây đàn thật có độ cứng nên họa âm cao hơi lệch lên, và âm còn do thùng đàn quyết định.', 'Real strings are stiff, so high harmonics are slightly sharp, and the body shapes the sound.'],
  },
} satisfies Experiment as Experiment;
