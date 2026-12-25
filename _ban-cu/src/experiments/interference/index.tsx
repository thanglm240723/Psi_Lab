import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { Experiment } from '../../core/types';
import { Ripple, TANK } from '../../engine/waves/waves';
import { useDrag, useScene } from '../../render/context';
import { Curve } from '../../render/lines';
import { C } from '../../render/theme';
import { num, ser, useVersion } from '../_kit';

const HS = 5, lim = (v: number) => Math.max(-TANK, Math.min(TANK, v));
function Source({ sim, i }: { sim: Ripple; i: number }) {
  const r = useRef<THREE.Mesh>(null!), d = useDrag([0, 1, 0], { move: (p) => { sim.src[i].x = lim(p.x); sim.src[i].z = lim(p.z); } });
  useFrame(() => { const s = sim.src[i]; if (s) r.current.position.set(s.x, 0.55 + sim.p.A * HS * 0.6 * Math.sin(sim.ph + (i % 2 ? (sim.p.dphi * Math.PI) / 180 : 0)), s.z); });
  return <mesh ref={r} {...d}><sphereGeometry args={[0.3, 24, 18]} /><meshStandardMaterial color={C.orange} emissive={C.orange} emissiveIntensity={0.6} /></mesh>;
}
function Scene({ sim }: { sim: Ripple }) {
  const v = useVersion(sim), { view, layers, tier } = useScene(), pr = useRef<THREE.Mesh>(null!);
  const m = useMemo(() => new THREE.ShaderMaterial({
    side: THREE.DoubleSide, uniforms: { s: { value: Array.from({ length: 6 }, () => new THREE.Vector2()) }, n: { value: 1 }, k: { value: 1 }, ph: { value: 0 }, A: { value: 1 }, dp: { value: 0 }, g: { value: 0 }, R: { value: 0 }, mode: { value: 0 } },
    vertexShader: `uniform vec2 s[6];uniform float n,k,ph,A,dp,g,R,mode;varying float h,I;varying vec3 vN;
vec2 F(vec2 p){vec2 a=vec2(0.);for(int i=0;i<6;i++){if(float(i)>=n)break;float r=length(p-s[i]);if(r>R)continue;float e=ph-k*r+(mod(float(i),2.)>.5?dp:0.);a+=A*exp(-g*r)/sqrt(1.+r)*vec2(cos(e),sin(e));}return a;}
void main(){vec2 p=vec2(position.x,-position.y),f=F(p);I=length(f)/A;h=mode<.5?f.y*${HS}.:0.;float e=.05;vN=mode<.5?normalize(vec3((F(p-vec2(e,0.)).y-F(p+vec2(e,0.)).y)*${HS}.,2.*e,(F(p-vec2(0.,e)).y-F(p+vec2(0.,e)).y)*${HS}.)):vec3(0.,1.,0.);gl_Position=projectionMatrix*modelViewMatrix*vec4(position.xy,h,1.);}`,
    fragmentShader: `uniform float mode;varying float h,I;varying vec3 vN;void main(){vec3 c;if(mode<.5){float u=clamp(h*.9,-1.,1.);c=mix(vec3(.006,.022,.1),mix(vec3(.2,.07,.6),vec3(.07,.55,.8),.5+.5*u),smoothstep(0.,.35,abs(u))*.8+.2);vec3 N=normalize(vN),L=normalize(vec3(.4,.8,-.4)),V=normalize(vec3(0.,.7,.7));c=c*(.35+.8*max(0.,dot(N,L)))+pow(max(0.,dot(N,normalize(L+V))),60.)*.35;}else{float u=clamp(I*1.1,0.,1.);c=u<.5?mix(vec3(.004,.008,.03),vec3(.04,.15,.75),u*2.):mix(vec3(.04,.15,.75),vec3(.35,.9,1.),u*2.-1.);}gl_FragColor=vec4(c,1.);
#include <colorspace_fragment>
}` }), []);
  const dp = useDrag([0, 1, 0], { move: (p) => { sim.probe = { x: lim(p.x), z: lim(p.z) }; } });
  useFrame(() => { const u = m.uniforms, p = sim.p; sim.src.forEach((s, i) => (u.s.value as THREE.Vector2[])[i].set(s.x, s.z)); u.n.value = sim.src.length; u.k.value = (2 * Math.PI) / p.lam; u.ph.value = sim.ph; u.A.value = p.A; u.dp.value = (p.dphi * Math.PI) / 180; u.g.value = p.damp; u.R.value = sim.reach; u.mode.value = view === 'amp' ? 1 : 0; pr.current.position.set(sim.probe.x, view === 'amp' ? 0.2 : sim.field(sim.probe.x, sim.probe.z) * HS + 0.2, sim.probe.z); });
  const N = tier === 2 ? 300 : tier ? 200 : 120;
  return <group position-y={-0.8}>
    <mesh material={m} rotation-x={-Math.PI / 2}><planeGeometry args={[TANK * 2, TANK * 2, N, N]} /></mesh>
    {sim.src.map((_, i) => <Source key={v + ':' + i} sim={sim} i={i} />)}<mesh ref={pr} {...dp}><sphereGeometry args={[0.24, 20, 16]} /><meshBasicMaterial color={C.yellow} /></mesh>
    {layers.path && [0, 1].map((i) => <Curve key={i} max={2} width={1.8} color={C.yellow} opacity={0.8} fill={(l) => { const s = sim.src[i]; if (!s) return 0; l.p.set([s.x, 0.5, s.z, sim.probe.x, 0.5, sim.probe.z]); return 2; }} />)}
  </group>;
}
export default {
  id: 'interference', order: 19, cat: 'wave', level: 1, rate: 1, timeUnit: 's', camera: { pos: [6.5, 10, 13.5], target: [0, -0.8, 0] }, Scene, create: (p) => new Ripple(p),
  title: ['Giao thoa sóng', 'Wave interference'], short: ['Thả vài nguồn sóng xuống mặt nước, kéo chúng đi và tìm những chỗ nước đứng yên.', 'Drop sources on a surface, drag them around and find the spots that never move.'], hint: ['Kéo nguồn màu cam hoặc đầu dò màu vàng', 'Drag an orange source or the yellow probe'],
  params: [
    num('count', ['Số nguồn', 'Number of sources'], ['Từ hai nguồn trở lên mới có giao thoa.', 'You need at least two to interfere.'], 1, 6, 1, 2, '', { sym: 'N' }),
    num('lam', ['Bước sóng', 'Wavelength'], ['Khoảng cách giữa hai đỉnh sóng.', 'Distance between crests.'], 0.6, 5, 0.05, 1.8, 'm', { sym: '\\lambda' }),
    num('f', ['Tần số', 'Frequency'], ['Số dao động mỗi giây. Tốc độ sóng bằng λ nhân f.', 'Oscillations per second. Wave speed is λ times f.'], 0.1, 3, 0.05, 0.9, 'Hz', { sym: 'f' }),
    num('A', ['Biên độ', 'Amplitude'], ['Độ cao sóng tại nguồn.', 'Wave height at the source.'], 0.02, 0.3, 0.01, 0.18, 'm', { sym: 'A' }),
    num('dphi', ['Lệch pha', 'Phase difference'], ['Các nguồn chẵn lệch pha chừng này. 180° đảo cực đại thành cực tiểu.', 'Every second source is shifted by this. 180° swaps maxima and minima.'], 0, 360, 1, 0, '°', { sym: '\\phi' }),
    num('sep', ['Khoảng cách nguồn', 'Source spacing'], ['Càng xa nhau càng nhiều vân.', 'The wider apart, the more fringes.'], 0.5, 6, 0.1, 3.6, 'm', { sym: 'd' }),
    num('damp', ['Tắt dần', 'Attenuation'], ['Năng lượng mất trên đường truyền.', 'Energy lost along the way.'], 0, 0.3, 0.01, 0.02, '1/m', { sym: '\\alpha' }),
  ],
  layers: [{ key: 'path', label: ['Đường tới đầu dò', 'Paths to the probe'], color: C.yellow, def: true }], views: [{ key: 'surf', label: ['Mặt sóng', 'Surface'] }, { key: 'amp', label: ['Bản đồ biên độ', 'Amplitude map'] }],
  readouts: [{ key: 'y', label: ['Li độ tại đầu dò', 'Height at probe'], unit: 'm' }, { key: 'amp', label: ['Biên độ tại đầu dò', 'Amplitude at probe'], unit: 'm' }, { key: 'path', label: ['Hiệu đường đi', 'Path difference'], unit: 'm' }, { key: 'order', label: ['Hiệu đường đi trên λ', 'Path difference over λ'], digits: 2 }, { key: 'v', label: ['Tốc độ sóng', 'Wave speed'], unit: 'm/s', digits: 2 }, { key: 'T', label: ['Chu kỳ', 'Period'], unit: 's' }],
  charts: [
    { type: 'time', key: 'y', title: ['Chồng chập tại đầu dò', 'Superposition at the probe'], unit: 'm', series: [ser('y1', 'Nguồn 1', 'Source 1', C.violet), ser('y2', 'Nguồn 2', 'Source 2', C.orange), ser('y', 'Tổng', 'Sum', C.cyan)] },
    { type: 'profile', key: 'a', title: ['Biên độ dọc cạnh phải', 'Amplitude along the right edge'], xLabel: ['z (m)', 'z (m)'], get: (s: Ripple) => { const x = Array.from({ length: 200 }, (_, i) => -TANK + (i * 2 * TANK) / 199); return { x, lines: [{ y: x.map((z) => s.amp(TANK, z)), label: ['Biên độ', 'Amplitude'], color: C.cyan, fill: true }] }; } },
  ],
  presets: [
    { name: ['Hai nguồn cùng pha', 'Two in phase'], note: ['Đường trung trực luôn dao động mạnh.', 'The centre line always moves strongly.'], p: {} },
    { name: ['Hai nguồn ngược pha', 'Two out of phase'], note: ['Đường trung trực nay đứng yên.', 'The centre line now stands still.'], p: { dphi: 180 } },
    { name: ['Mảng sáu nguồn', 'Six-source array'], note: ['Sóng dồn thành chùm hẹp, như ăng-ten mảng pha.', 'Waves form a narrow beam, like a phased-array antenna.'], p: { count: 6, sep: 0.9, lam: 1.8 } },
    { name: ['Một nguồn', 'Single source'], note: ['Sóng tròn, biên độ giảm theo khoảng cách.', 'Circular waves that weaken with distance.'], p: { count: 1 } },
  ],
  learn: {
    what: [['Tại mỗi điểm, mặt nước cộng độ cao của các sóng lại. Đỉnh gặp đỉnh thì cao gấp đôi, đỉnh gặp đáy thì phẳng lặng.', 'At each point the surface adds up the waves. Crest on crest doubles, crest on trough goes flat.'], ['Điều quyết định là hai sóng đi quãng đường chênh nhau bao nhiêu bước sóng.', 'What matters is how many wavelengths the two paths differ by.']],
    formulas: [{ tex: 'y = \\sum_i \\frac{A\\,e^{-\\alpha r_i}}{\\sqrt{1+r_i}}\\sin(\\omega t - kr_i + \\phi_i)', note: ['Tổng các sóng tròn, độ dài tính bằng mét.', 'Sum of circular waves, lengths in metres.'] }, { tex: '|r_2-r_1| = m\\lambda', note: ['Cực đại khi cùng pha, m nguyên.', 'Maximum when in phase, m integer.'] }, { tex: '|r_2-r_1| = (m+\\tfrac12)\\lambda', note: ['Cực tiểu khi cùng pha.', 'Minimum when in phase.'] }, { tex: 'v = \\lambda f', note: ['Tốc độ truyền sóng.', 'Wave speed.'] }],
    steps: [['Kéo đầu dò tới chỗ biên độ gần như bằng 0, đọc hiệu đường đi trên λ.', 'Drag the probe to where the amplitude is near zero and read path difference over λ.'], ['Chuyển sang Bản đồ biên độ để thấy các đường nút.', 'Switch to Amplitude map to see the nodal lines.'], ['Đổi lệch pha và xem cả hệ vân trượt đi.', 'Change the phase difference and watch the pattern slide.']],
    questions: [{ q: ['Tai nghe chống ồn dùng kịch bản nào ở trên?', 'Which preset do noise-cancelling headphones use?'], a: ['Hai nguồn ngược pha: phát âm thanh đảo pha để cộng lại gần bằng 0.', 'Two out of phase: they play an inverted sound so the sum is close to zero.'] }],
    assume: ['Sóng tuyến tính, nguồn điểm, không phản xạ ở biên.', 'Linear waves, point sources, no reflection at the edges.'],
    method: ['Tổng giải tích chính xác, tính trên GPU cho bề mặt và trên CPU cho đầu dò bằng cùng công thức. Mặt sóng lan ra với đúng tốc độ v.', 'Exact analytic sum, on the GPU for the surface and on the CPU for the probe with the same formula. The front expands at speed v.'],
    units: ['Mét, giây. Chiều cao được phóng 5 lần.', 'Metres, seconds. Height is exaggerated 5 times.'],
    reality: ['Sóng nước thật có tán sắc: bước sóng quyết định tốc độ, nên bạn không thể chọn λ và f độc lập như ở đây.', 'Real water waves are dispersive: wavelength fixes the speed, so λ and f cannot be chosen independently as here.'],
  },
} satisfies Experiment as Experiment;
