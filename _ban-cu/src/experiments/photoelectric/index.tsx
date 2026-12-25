import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { Experiment } from '../../core/types';
import { GAP, HC, METALS, Photo } from '../../engine/quantum/photo';
import { useScene } from '../../render/context';
import { Arrow } from '../../render/lines';
import { C } from '../../render/theme';
import { num, sel, ser } from '../_kit';

/** Approximate display colour of a wavelength; ultraviolet is shown violet. */
function lightColor(l: number) { const f = (a: number, b: number) => Math.max(0, Math.min(1, (l - a) / (b - a))); return l < 380 ? new THREE.Color('#b18cff') : l > 700 ? new THREE.Color('#ff4a3d') : new THREE.Color(l < 440 ? 0.7 - f(380, 440) * 0.4 : f(510, 580), l < 440 ? 0.25 : l < 490 ? 0.25 + 0.75 * f(440, 490) : l < 580 ? 1 : 1 - f(580, 645) * 0.9, l < 490 ? 1 : 1 - f(490, 510)); }
function Scene({ sim }: { sim: Photo }) {
  const { layers } = useScene(), ph = useRef<THREE.InstancedMesh>(null!), el = useRef<THREE.InstancedMesh>(null!), o = useMemo(() => new THREE.Object3D(), []), X = -GAP / 2, col = lightColor(sim.p.lam), mc = METALS[sim.p.metal].color;
  useFrame(() => {
    let a = 0, b = 0;
    for (const q of sim.parts) {
      if (q.k === 0 && a < 600) { const u = q.v; o.position.set(3.4 * (1 - u) + X, 5.2 + (q.vy - 5.2) * u, q.z); o.lookAt(X, q.vy - 0.6, q.z); o.updateMatrix(); ph.current.setMatrixAt(a++, o.matrix); }
      else if (q.k === 1 && b < 600) { o.position.set(q.x + X, q.y, q.z); o.rotation.set(0, 0, 0); o.updateMatrix(); el.current.setMatrixAt(b++, o.matrix); }
    }
    ph.current.count = a; el.current.count = b; ph.current.instanceMatrix.needsUpdate = el.current.instanceMatrix.needsUpdate = true;
  });
  return <group position-y={-0.6}>
    <mesh position={[X - 0.12, 0, 0]}><boxGeometry args={[0.22, 3, 3.2]} /><meshStandardMaterial color={mc} metalness={0.75} roughness={0.35} emissive={mc} emissiveIntensity={0.08} /></mesh>
    <mesh position={[-X + 0.12, 0, 0]}><boxGeometry args={[0.22, 3, 3.2]} /><meshStandardMaterial color="#4a68b0" metalness={0.7} roughness={0.35} /></mesh>
    <mesh rotation-z={Math.PI / 2}><cylinderGeometry args={[2.35, 2.35, 7.6, 48, 1, true]} /><meshStandardMaterial color="#7fb2ff" transparent opacity={0.07} side={THREE.DoubleSide} depthWrite={false} /></mesh>
    <group position={[3.4 + X, 5.2, 0]} rotation-z={-0.58}><mesh><cylinderGeometry args={[0.55, 1.1, 0.9, 32, 1, true]} /><meshStandardMaterial color="#22396e" side={THREE.DoubleSide} metalness={0.5} /></mesh><mesh position-y={-0.1}><sphereGeometry args={[0.42, 24, 16]} /><meshBasicMaterial color={col} /></mesh></group>
    <instancedMesh ref={ph} args={[undefined, undefined, 600]} frustumCulled={false}><boxGeometry args={[0.05, 0.05, 0.34]} /><meshBasicMaterial color={col} /></instancedMesh>
    <instancedMesh ref={el} args={[undefined, undefined, 600]} frustumCulled={false}><sphereGeometry args={[0.085, 12, 10]} /><meshBasicMaterial color={C.cyan} /></instancedMesh>
    {layers.field && [-0.9, 0, 0.9].map((z) => <Arrow key={z} color={C.orange} width={0.02} get={(p, d) => { p.set(0, -1.75, z); d.set(sim.p.U * 0.9, 0, 0); }} />)}
  </group>;
}
export default {
  id: 'photoelectric', order: 18, cat: 'quantum', level: 1, rate: 1, timeUnit: 's', camera: { pos: [1.5, 3.4, 12.5], target: [0, 0.9, 0] }, Scene, create: (p) => new Photo(p),
  title: ['Lưỡng tính sóng hạt: hiệu ứng quang điện', 'Wave-particle duality: photoelectric effect'], short: ['Ánh sáng đỏ chói đến mấy cũng không bứt được electron. Tia tím yếu thì được.', 'No amount of bright red light frees an electron. A faint violet beam does.'], hint: ['Kéo bước sóng tới khi electron đầu tiên bật ra', 'Move the wavelength until the first electron pops out'],
  params: [
    num('lam', ['Bước sóng', 'Wavelength'], ['Bước sóng ngắn thì mỗi photon mang nhiều năng lượng.', 'Shorter waves carry more energy per photon.'], 180, 750, 1, 400, 'nm', { sym: '\\lambda' }),
    num('inten', ['Cường độ sáng', 'Light intensity'], ['Nhiều photon hơn, nhưng mỗi photon không mạnh hơn.', 'More photons, but none of them stronger.'], 0.2, 8, 0.1, 3, '', { sym: 'I_0' }),
    sel('metal', ['Kim loại', 'Metal'], ['Công thoát: năng lượng tối thiểu để electron rời kim loại.', 'Work function: least energy needed to leave the metal.'], [['Cs', ['Xesi, 2,14 eV', 'Caesium, 2.14 eV']], ['Na', ['Natri, 2,36 eV', 'Sodium, 2.36 eV']], ['Zn', ['Kẽm, 4,30 eV', 'Zinc, 4.30 eV']], ['Cu', ['Đồng, 4,70 eV', 'Copper, 4.70 eV']], ['Pt', ['Bạch kim, 5,65 eV', 'Platinum, 5.65 eV']]], 'Na'),
    num('U', ['Hiệu điện thế', 'Voltage'], ['Âm thì kéo electron ngược lại. Đủ âm là dòng điện tắt.', 'Negative pulls electrons back. Negative enough stops the current.'], -4, 4, 0.01, 0, 'V', { sym: 'U' }),
    num('qe', ['Hiệu suất', 'Quantum efficiency'], ['Xác suất một photon bứt được electron. Thực tế thường dưới 0,1.', 'Chance that a photon frees an electron. Usually below 0.1 in reality.'], 0.05, 1, 0.05, 0.7),
  ],
  layers: [{ key: 'field', label: ['Lực điện lên electron', 'Electric force on electrons'], color: C.orange, def: true }],
  readouts: [{ key: 'Eph', label: ['Năng lượng photon', 'Photon energy'], unit: 'eV' }, { key: 'W', label: ['Công thoát', 'Work function'], unit: 'eV', digits: 2 }, { key: 'lam0', label: ['Bước sóng giới hạn', 'Threshold wavelength'], unit: 'nm', digits: 0 }, { key: 'Kth', label: ['Động năng cực đại', 'Maximum kinetic energy'], unit: 'eV' }, { key: 'Kmax', label: ['Lớn nhất đã ghi', 'Largest recorded'], unit: 'eV' }, { key: 'vmax', label: ['Tốc độ cực đại', 'Top speed'], unit: 'km/s', digits: 0 }, { key: 'I', label: ['Dòng electron', 'Electron current'], unit: '1/s', digits: 1 }, { key: 'emitted', label: ['Đã bật ra', 'Emitted'], digits: 0 }],
  charts: [
    { type: 'time', key: 'I', title: ['Dòng electron tới cực thu', 'Electron current'], unit: '1/s', series: [ser('I', 'Đếm được', 'Counted', C.cyan), ser('Ith', 'Trung bình lý thuyết', 'Theoretical mean', C.white, true)] },
    { type: 'profile', key: 'K', title: ['Động năng cực đại theo tần số', 'Maximum energy against frequency'], xLabel: ['Tần số (THz)', 'Frequency (THz)'], get: (s: Photo) => { const x = Array.from({ length: 100 }, (_, i) => 390 + i * 13), f = 299792.458 / s.p.lam; return { x, lines: [{ y: x.map((q) => Math.max(0, (HC * q) / 299792.458 - s.W)), label: ['hf − W', 'hf − W'], color: C.violet }], points: [{ x: f, y: s.Kmax, color: C.orange }], marks: [{ x: (s.W / HC) * 299792.458, label: 'f₀', color: C.yellow }] }; } },
    { type: 'profile', key: 'U', title: ['Dòng theo điện áp', 'Current against voltage'], xLabel: ['U (V)', 'U (V)'], get: (s: Photo) => { const x = Array.from({ length: 161 }, (_, i) => -4 + i * 0.05); return { x, lines: [{ y: x.map((u) => s.rate(u)), label: ['I(U)', 'I(U)'], color: C.blue, fill: true }], points: [{ x: s.p.U, y: s.I, color: C.orange }] }; } },
  ],
  presets: [
    { name: ['Tím chiếu natri', 'Violet on sodium'], note: ['Photon 3,1 eV thắng công thoát 2,36 eV.', 'A 3.1 eV photon beats the 2.36 eV work function.'], p: {} },
    { name: ['Đỏ cực mạnh', 'Very bright red'], note: ['Cường độ tối đa, không một electron nào.', 'Maximum intensity, not one electron.'], p: { lam: 690, inten: 8 } },
    { name: ['Hãm dòng điện', 'Stopping voltage'], note: ['Kéo U âm dần tới khi dòng tắt hẳn: đó là động năng cực đại.', 'Lower U until the current dies: that reads off the maximum energy.'], p: { U: -0.6 } },
    { name: ['Tử ngoại chiếu kẽm', 'UV on zinc'], note: ['Lặp lại thí nghiệm lịch sử của Hallwachs.', "Repeats Hallwachs' historic experiment."], p: { metal: 'Zn', lam: 230 } },
  ],
  learn: {
    what: [['Nếu ánh sáng chỉ là sóng, chiếu mạnh và lâu là đủ bứt electron. Thực tế không phải vậy: năng lượng đến theo từng gói, mỗi gói một photon.', 'If light were only a wave, bright light for long enough would do. It does not: energy arrives in packets, one photon each.'], ['Mỗi electron nhận năng lượng từ đúng một photon. Không đủ trả công thoát thì không ra, dù có bao nhiêu photon khác. Thí nghiệm hai khe cho thấy mặt sóng của cùng ánh sáng này.', 'Each electron is paid by exactly one photon. If that does not cover the work function it stays, however many others arrive. The double slit shows the wave side of this same light.']],
    formulas: [{ tex: 'E = hf = \\frac{hc}{\\lambda}', note: ['Năng lượng một photon.', 'Energy of one photon.'] }, { tex: 'K_{max} = hf - W', note: ['Phương trình Einstein, giải Nobel 1921.', "Einstein's equation, Nobel Prize 1921."] }, { tex: 'eU_h = K_{max}', note: ['Hiệu điện thế hãm.', 'Stopping voltage.'] }, { tex: '\\lambda = h/p', note: ['De Broglie: hạt cũng có bước sóng.', 'De Broglie: particles have a wavelength too.'] }],
    steps: [['Bắt đầu từ 690 nm, giảm bước sóng tới khi electron xuất hiện. So với bước sóng giới hạn.', 'Start at 690 nm and lower it until electrons appear. Compare with the threshold.'], ['Tăng cường độ: dòng tăng, động năng cực đại không đổi.', 'Raise intensity: current grows, maximum energy does not.'], ['Đặt U âm và tìm điểm dòng vừa tắt.', 'Set U negative and find where the current just stops.']],
    questions: [{ q: ['Giữ nguyên cường độ, giảm bước sóng: số photon mỗi giây thay đổi thế nào?', 'At fixed intensity, shorten the wavelength. How does the photon count change?'], a: ['Giảm. Mỗi photon mang nhiều năng lượng hơn nên cùng công suất thì cần ít photon hơn.', 'It falls. Each photon carries more energy, so the same power needs fewer.'] }],
    assume: ['Điện trường đều giữa hai bản, electron bay thẳng, phần năng lượng mất trong kim loại là ngẫu nhiên.', 'Uniform field, electrons leave straight, energy lost inside the metal is random.'],
    method: ['Monte Carlo: photon tới theo quá trình Poisson, động năng lấy mẫu trong khoảng 0 tới hf − W, rồi tích phân chuyển động từng electron. Dòng điện là số electron thực sự tới cực thu trong 3 giây gần nhất.', 'Monte Carlo: photons arrive as a Poisson process, kinetic energy is sampled between 0 and hf − W, then each electron is integrated. Current is the number actually collected over the last 3 seconds.'],
    units: ['eV, nm, V. Cường độ theo đơn vị tùy ý. Chuyển động trên màn hình được làm chậm rất nhiều và số hạt được giảm để nhìn thấy.', 'eV, nm, V. Intensity in arbitrary units. On-screen motion is slowed enormously and particle numbers are reduced to be visible.'],
    reality: ['Vệt sáng chỉ cho biết có photon đang tới, không phải đường bay đo được. Công thoát thật đổi theo bề mặt và độ sạch của kim loại.', 'The light streaks only mark photons arriving, not measured paths. Real work functions vary with surface and cleanliness.'],
  },
} satisfies Experiment as Experiment;
