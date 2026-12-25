import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { RoundedBox } from '@react-three/drei';
import * as THREE from 'three';
import type { Experiment } from '../../core/types';
import { HALF, NewtonLab, TRACK, loadRapier } from '../../engine/classical/newton';
import { Arrow, Curve, Trail } from '../../render/lines';
import { Grid, Tag } from '../../render/Stage';
import { useDrag, useScene } from '../../render/context';
import { BALLS, C, F } from '../../render/theme';
import { KUP, num, sel, ser, useVersion } from '../_kit';

const FS = 0.08;
function Box({ sim, i }: { sim: NewtonLab; i: number }) {
  const g = useRef<THREE.Group>(null!), it = sim.items[i], drag = useDrag('camera', { start: (p) => { sim.sel = i; sim.drag = { i, to: [p.x, p.y, p.z] }; }, move: (p) => { sim.drag = { i, to: [p.x, p.y, p.z] }; }, end: () => { sim.drag = null; } });
  useFrame(() => { const it = sim.items[i]; if (!it) return; const p = it.body.translation(), q = it.body.rotation(); g.current.position.set(p.x, p.y, p.z); g.current.quaternion.set(q.x, q.y, q.z, q.w); });
  const col = BALLS[it.hue % 8]; return <group ref={g}><RoundedBox args={[1, 1, 1]} radius={0.07} {...drag}><meshStandardMaterial color={col} roughness={0.35} metalness={0.25} emissive={col} emissiveIntensity={0.12} /></RoundedBox><Tag at={[0, 0, 0.55]}>{it.m} kg</Tag></group>;
}
function Vectors({ sim, i }: { sim: NewtonLab; i: number }) {
  const { layers } = useScene(), at = (o: THREE.Vector3, k = 0) => { const it = sim.items[i]; if (!it) return o.set(0, 0, 0); const p = it.body.translation(); return o.set(p.x - sim.n[0] * k, p.y - sim.n[1] * k, p.z + 0.56); }, zero = [0, 0, 0];
  const f = (k: 'grav' | 'nor' | 'fric' | 'app' | 'net') => (sim.items[i] ? sim.forces(i)[k] : zero) as number[];
  return <>
    {layers.grav && <Arrow color={F.grav} get={(o, d) => { at(o); const v = f('grav'); d.set(v[0], v[1], v[2]).multiplyScalar(FS); }} />}
    {layers.normal && <Arrow color={F.normal} get={(o, d) => { at(o, HALF); o.x += sim.s[0] * 0.2; o.y += sim.s[1] * 0.2; const v = f('nor'); d.set(v[0], v[1], v[2]).multiplyScalar(FS); }} />}
    {layers.fric && <Arrow color={F.fric} get={(o, d) => { at(o, HALF * 0.9); const v = f('fric'); d.set(v[0], v[1], v[2]).multiplyScalar(FS); }} />}
    {layers.app && <Arrow color={F.app} get={(o, d) => { at(o); const v = f('app'); d.set(v[0], v[1], v[2]).multiplyScalar(FS); }} />}
    {layers.net && <Arrow color={F.net} width={0.03} get={(o, d) => { at(o, -HALF * 0.6); const v = f('net'); d.set(v[0], v[1], v[2]).multiplyScalar(FS); }} />}
    {layers.vel && <Arrow color={F.vel} get={(o, d) => { at(o, -HALF - 0.45); const v = sim.items[i]?.v ?? zero; d.set(v[0], v[1], v[2]).multiplyScalar(0.35); }} />}
    {layers.acc && <Arrow color={F.acc} get={(o, d) => { at(o, -HALF - 0.75); const v = sim.items[i]?.a ?? zero; d.set(v[0], v[1], v[2]).multiplyScalar(0.25); }} />}
    {layers.trail && <Trail color={BALLS[sim.items[i].hue % 8]} get={(v) => { const p = sim.items[i]?.body.translation(); if (p) v.set(p.x, p.y, p.z); }} />}
  </>;
}
function Scene({ sim }: { sim: NewtonLab }) {
  const v = useVersion(sim), { layers } = useScene(), a = Math.atan2(sim.s[1], sim.s[0]);
  return <group>
    {layers.grid && <Grid y={-6} size={60} />}
    <group rotation-z={a}><mesh position={[0, -0.25, 0]} receiveShadow><boxGeometry args={[TRACK * 2, 0.5, 8]} /><meshStandardMaterial color="#142447" roughness={0.8} metalness={0.2} /></mesh>
      {Array.from({ length: 21 }, (_, i) => <mesh key={i} position={[i - 10, 0.006, 3.6]} rotation-x={-Math.PI / 2}><planeGeometry args={[0.03, i % 5 === 0 ? 0.8 : 0.4]} /><meshBasicMaterial color="#6f93e8" /></mesh>)}
      {[-1, 1].map((s) => <mesh key={s} position={[s * (TRACK + 0.25), 1, 0]}><boxGeometry args={[0.5, 3, 8]} /><meshStandardMaterial color="#1c315f" transparent opacity={0.55} /></mesh>)}</group>
    {sim.items.map((it, i) => <group key={v + '-' + it.hue}><Box sim={sim} i={i} /><Vectors sim={sim} i={i} /></group>)}
    {sim.spring && <Curve max={90} width={2.4} color={C.yellow} fill={(l) => { if (!sim.items[1]) return 0; const p = sim.items[0].body.translation(), q = sim.items[1].body.translation(), x0 = p.x + HALF, gap = Math.min(1, q.x - p.x - 1); for (let k = 0; k < 90; k++) { const u = k / 89; l.p.set([x0 + u * gap, p.y + 0.16 * Math.cos(u * 40), 0.16 * Math.sin(u * 40)], 3 * k); } return 90; }} />}
    <Curve max={2} width={2} color={C.yellow} fill={(l) => { const d = sim.drag; if (!d || !sim.items[d.i]) return 0; const p = sim.items[d.i].body.translation(); l.p.set([p.x, p.y, p.z, ...d.to]); return 2; }} />
  </group>;
}
export default {
  id: 'newton', order: 1, cat: 'classical', level: 1, rate: 1, timeUnit: 's', camera: { pos: [2, 5.2, 17], target: [0, 0.9, 0] }, Scene,
  title: ['Định luật Newton', "Newton's laws"], short: ['Kéo, đẩy và thả khối trên mặt nghiêng, xem từng lực hiện thành mũi tên.', 'Pull, push and drop blocks on a tilting track and see every force as an arrow.'],
  hint: ['Kéo một khối bằng chuột để tác động lực', 'Drag a block to pull on it'],
  create: async (p) => new NewtonLab(p, await loadRapier()),
  params: [
    sel('setup', ['Bố trí', 'Setup'], ['Số khối và cách đặt ban đầu.', 'Number of blocks and how they start.'], [['one', ['Một khối', 'One block']], ['push', ['Hai khối đẩy nhau', 'Two blocks in contact']], ['pair', ['Lò xo bật hai khối', 'Spring between two blocks']], ['stack', ['Hai khối chồng nhau', 'Stacked blocks']]], 'one', { reset: true }),
    num('m', ['Khối lượng khối 1', 'Mass of block 1'], ['Quán tính: cùng một lực, khối nặng hơn tăng tốc chậm hơn.', 'Inertia: under the same force a heavier block speeds up more slowly.'], 0.5, 10, 0.5, 2, 'kg', { sym: 'm_1' }),
    num('m2', ['Khối lượng khối 2', 'Mass of block 2'], ['Khối thứ hai trong các bố trí hai khối.', 'The second block in two-block setups.'], 0.5, 10, 0.5, 4, 'kg', { sym: 'm_2', when: (p) => p.setup !== 'one' }),
    num('F', ['Lực đẩy', 'Applied force'], ['Lực không đổi đặt lên khối 1, dọc theo mặt phẳng.', 'Constant force on block 1 along the track.'], -60, 60, 1, 8, 'N', { sym: 'F', when: (p) => p.setup !== 'pair' }),
    num('mu', ['Hệ số ma sát', 'Friction coefficient'], ['Lực ma sát tối đa bằng hệ số này nhân phản lực.', 'Largest friction force divided by the normal force.'], 0, 1, 0.01, 0.2, '', { sym: '\\mu' }),
    num('incl', ['Góc nghiêng', 'Incline angle'], ['Độ dốc của đường trượt.', 'Slope of the track.'], 0, 45, 1, 0, '°', { reset: true, sym: '\\theta' }),
    num('g', ['Gia tốc trọng trường', 'Gravity'], ['Trái Đất 9,81. Mặt Trăng 1,62. Sao Mộc 24,8.', 'Earth 9.81. Moon 1.62. Jupiter 24.8.'], 0, 25, 0.01, 9.81, 'm/s²', { sym: 'g' }),
    num('v0', ['Vận tốc ban đầu', 'Initial velocity'], ['Vận tốc của khối 1 lúc bắt đầu.', 'Velocity of block 1 at the start.'], -10, 10, 0.5, 0, 'm/s', { reset: true, sym: 'v_0' }),
    num('rest', ['Độ đàn hồi', 'Restitution'], ['0: không nảy. 1: nảy lại gần như nguyên vẹn.', '0: no bounce. 1: bounces back almost fully.'], 0, 1, 0.05, 0, '', { sym: 'e' }),
  ],
  layers: [{ key: 'grav', label: ['Trọng lực', 'Gravity'], color: F.grav, def: true }, { key: 'normal', label: ['Phản lực', 'Normal'], color: F.normal, def: true }, { key: 'fric', label: ['Ma sát', 'Friction'], color: F.fric, def: true }, { key: 'app', label: ['Lực đẩy, kéo', 'Applied'], color: F.app, def: true }, { key: 'net', label: ['Hợp lực', 'Net force'], color: F.net, def: false }, { key: 'vel', label: ['Vận tốc', 'Velocity'], color: F.vel, def: true }, { key: 'acc', label: ['Gia tốc', 'Acceleration'], color: F.acc, def: false }, { key: 'trail', label: ['Quỹ đạo', 'Path'], def: false }, { key: 'grid', label: ['Lưới', 'Grid'], def: true }],
  readouts: [{ key: 'x', label: ['Vị trí', 'Position'], unit: 'm' }, { key: 'v', label: ['Vận tốc', 'Velocity'], unit: 'm/s' }, { key: 'a', label: ['Gia tốc', 'Acceleration'], unit: 'm/s²' }, { key: 'Fg', label: ['Trọng lực', 'Weight'], unit: 'N', digits: 1 }, { key: 'N', label: ['Phản lực', 'Normal force'], unit: 'N', digits: 1 }, { key: 'Ff', label: ['Ma sát', 'Friction'], unit: 'N', digits: 1 }, { key: 'Fnet', label: ['Hợp lực dọc đường', 'Net force along track'], unit: 'N', digits: 1 }, { key: 'pm', label: ['Động lượng', 'Momentum'], unit: 'kg·m/s', digits: 2 }, { key: 'P', label: ['Tổng động lượng hệ', 'System momentum'], unit: 'kg·m/s', digits: 2 }],
  charts: [{ type: 'time', key: 'f', title: ['Lực dọc đường trượt', 'Forces along the track'], unit: 'N', series: [ser('Fa', 'Đẩy, kéo', 'Applied', F.app), ser('Ff', 'Ma sát', 'Friction', F.fric), ser('Fnet', 'Hợp lực', 'Net', F.net)] }, { type: 'time', key: 'v', title: ['Vận tốc và gia tốc', 'Velocity and acceleration'], unit: 'm/s, m/s²', series: [ser('v', 'v', 'v', F.vel), ser('a', 'a', 'a', F.acc)] }, { type: 'time', key: 'x', title: ['Vị trí', 'Position'], unit: 'm', series: [ser('x', 'x', 'x', C.violet)] }, { type: 'time', key: 'e', title: ['Năng lượng', 'Energy'], unit: 'J', series: [KUP.K, KUP.U, KUP.E] }],
  actions: [{ key: 'drop', label: ['Thả thêm khối', 'Drop a block'], tip: ['Thả một khối mới từ độ cao 4 m', 'Drops a new block from 4 m'], run: (s) => s.drop() }, { key: 'rm', label: ['Xóa khối đang chọn', 'Remove selected'], tip: ['Xóa khối bạn vừa bấm vào', 'Removes the block you last clicked'], run: (s) => s.remove() }],
  presets: [
    { name: ['Định luật I: quán tính', 'First law: inertia'], note: ['Không lực, không ma sát: khối trượt đều mãi cho tới khi chạm tường.', 'No force, no friction: the block keeps its speed until the wall.'], p: { F: 0, mu: 0, v0: 3 } },
    { name: ['Định luật II: F = ma', 'Second law: F = ma'], note: ['Lực đều cho gia tốc đều. Đổi khối lượng và xem đồ thị v đổi độ dốc.', 'Constant force, constant acceleration. Change the mass and watch the slope of v.'], p: { F: 10, mu: 0, m: 2 } },
    { name: ['Định luật III: tương tác', 'Third law: interaction'], note: ['Lò xo đẩy hai khối bằng hai lực bằng nhau, ngược chiều. Tổng động lượng giữ bằng 0.', 'The spring pushes both blocks with equal and opposite forces. Total momentum stays zero.'], p: { setup: 'pair', mu: 0, m: 1, m2: 3 } },
    { name: ['Mặt phẳng nghiêng', 'Inclined plane'], note: ['Trượt xuống khi tan θ lớn hơn μ.', 'It slides when tan θ exceeds μ.'], p: { incl: 30, F: 0, mu: 0.3 } },
    { name: ['Trên Mặt Trăng', 'On the Moon'], note: ['Phản lực nhỏ nên ma sát cũng nhỏ.', 'A small normal force means small friction.'], p: { g: 1.62, F: 6, mu: 0.4 } },
  ],
  learn: {
    what: [['Vật không cần lực để tiếp tục chuyển động, chỉ cần lực để thay đổi chuyển động. Đó là lý do khối trên đường không ma sát trượt mãi.', 'An object needs no force to keep moving, only to change its motion. That is why a block on a frictionless track never stops by itself.'], ['Mỗi mũi tên là một lực thật đang tác dụng. Cộng tất cả lại được hợp lực, và hợp lực chia cho khối lượng chính là gia tốc bạn thấy.', 'Each arrow is a real force. Add them up to get the net force; divide by the mass to get the acceleration you see.']],
    formulas: [{ tex: '\\sum\\vec F = m\\,\\vec a', note: ['Hợp lực quyết định gia tốc.', 'Net force sets the acceleration.'] }, { tex: '\\vec F_{12} = -\\vec F_{21}', note: ['Lực và phản lực bằng nhau, ngược chiều, đặt lên hai vật khác nhau.', 'Action and reaction are equal, opposite, and act on different bodies.'] }, { tex: 'f \\le \\mu N,\\quad N = mg\\cos\\theta', note: ['Ma sát tỉ lệ với phản lực vuông góc.', 'Friction scales with the normal force.'] }, { tex: 'a = g(\\sin\\theta - \\mu\\cos\\theta)', note: ['Gia tốc khi trượt xuống mặt nghiêng, không phụ thuộc khối lượng.', 'Acceleration down an incline, independent of mass.'] }],
    steps: [['Chọn kịch bản Định luật II và đọc gia tốc.', 'Pick the Second law preset and read the acceleration.'], ['Tăng gấp đôi khối lượng. Gia tốc phải còn một nửa.', 'Double the mass. The acceleration should halve.'], ['Bật lớp Hợp lực rồi tăng ma sát đến khi khối đứng yên.', 'Turn on Net force and raise friction until the block stops.'], ['Kéo khối bằng chuột và xem lực bạn tạo ra trên biểu đồ.', 'Drag the block and see your own force on the chart.']],
    questions: [{ q: ['Đặt góc nghiêng 30°. Khối bắt đầu đứng yên khi μ bằng bao nhiêu?', 'Set the incline to 30°. At what μ does the block stay put?'], a: ['Khi μ = tan 30° ≈ 0,58. Khối lượng không ảnh hưởng.', 'At μ = tan 30° ≈ 0.58, whatever the mass.'] }, { q: ['Trong kịch bản lò xo, hai lực bằng nhau. Vì sao khối nhẹ chạy nhanh hơn?', 'In the spring preset the two forces are equal. Why does the light block move faster?'], a: ['Cùng lực, khối lượng nhỏ hơn thì gia tốc lớn hơn. Tỉ số vận tốc bằng nghịch đảo tỉ số khối lượng.', 'Same force, smaller mass, larger acceleration. The speed ratio is the inverse of the mass ratio.'] }],
    assume: ['Vật rắn tuyệt đối, không lực cản không khí, ma sát Coulomb với một hệ số duy nhất cho cả nghỉ và trượt.', 'Perfectly rigid bodies, no air drag, Coulomb friction with one coefficient for both static and sliding contact.'],
    method: ['Rapier 3D, bước cố định 1/240 s. Lực tiếp xúc suy ra từ cân bằng động lượng: F tiếp xúc = m·dv/dt − mg − F đẩy, làm mượt trong khoảng 8 bước.', 'Rapier 3D with a fixed 1/240 s step. Contact forces come from momentum balance: F contact = m·dv/dt − mg − F applied, smoothed over about 8 steps.'],
    units: ['SI. Trên màn hình: 1 m bằng 1 đơn vị, mũi tên lực dài 0,08 m cho mỗi newton, vận tốc 0,35 m cho mỗi m/s.', 'SI. On screen: 1 m is 1 unit, force arrows are 0.08 m per newton, velocity 0.35 m per m/s.'],
    reality: ['Ngoài đời, ma sát nghỉ thường lớn hơn ma sát trượt và vật có biến dạng khi va chạm. Vận tốc hiển thị là của khối đang chọn.', 'In reality static friction usually exceeds sliding friction and objects deform on impact. Readouts follow the selected block.'],
  },
} satisfies Experiment as Experiment;
