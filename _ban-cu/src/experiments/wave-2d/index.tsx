import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { Experiment } from '../../core/types';
import { N2 } from '../../engine/quantum/tdse2d';
import { Wave2D } from '../../engine/quantum/wave2d';
import { Arrow } from '../../render/lines';
import { useDrag, useScene } from '../../render/context';
import { C, GLSL_PHASE } from '../../render/theme';
import { num, sel, ser } from '../_kit';

const S = 0.5;
/** Displaces a mesh by the latest wave function returned from the worker. */
function WaveSurface({ sim }: { sim: Wave2D }) {
  const { view, tier } = useScene(), seen = useRef(-1);
  const q = useMemo(() => {
    const d = new Float32Array(N2 * N2 * 4), tex = new THREE.DataTexture(d, N2, N2, THREE.RGBAFormat, THREE.FloatType); tex.needsUpdate = true;
    const mat = new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, uniforms: { tex: { value: tex }, mode: { value: 0 }, amp: { value: 1 } },
      vertexShader: `uniform sampler2D tex;uniform float mode,amp;varying vec2 psi;varying float h;varying vec3 vN;varying vec2 g;
vec2 at(vec2 u){vec2 p=u*${N2}.-.5,f=fract(p);ivec2 i=ivec2(floor(p)),z=ivec2(0),m=ivec2(${N2 - 1});vec2 a=texelFetch(tex,clamp(i,z,m),0).xy,b=texelFetch(tex,clamp(i+ivec2(1,0),z,m),0).xy,c=texelFetch(tex,clamp(i+ivec2(0,1),z,m),0).xy,d=texelFetch(tex,clamp(i+ivec2(1),z,m),0).xy;return mix(mix(a,b,f.x),mix(c,d,f.x),f.y);}
float H(vec2 u){vec2 p=at(u)*amp;return mode<.5?length(p)*1.5:mode<1.5?dot(p,p)*1.9:mode<2.5?p.x*1.4:p.y*1.4;}
void main(){vec2 u=vec2(uv.x,1.-uv.y);psi=at(u)*amp;h=H(u);float e=1./${N2}.;vN=normalize(vec3(H(u-vec2(e,0.))-H(u+vec2(e,0.)),2.*e*12.,H(u-vec2(0.,e))-H(u+vec2(0.,e))));g=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position.xy,h,1.);}`,
      fragmentShader: `uniform float mode;varying vec2 psi;varying float h;varying vec3 vN;varying vec2 g;${GLSL_PHASE}
void main(){float a=length(psi);vec3 c;if(mode<.5)c=phaseCol(atan(psi.y,psi.x));else if(mode<1.5)c=mix(vec3(.12,.25,.95),vec3(.45,1.,1.),clamp(h*1.2,0.,1.));else c=mix(vec3(.65,.3,1.),vec3(.2,.9,1.),.5+.5*clamp(h*2.,-1.,1.));
vec2 f=abs(fract(g*2.-.5)-.5)/fwidth(g*2.);float gr=1.-min(min(f.x,f.y),1.);float l=.55+.55*max(0.,dot(normalize(vN),normalize(vec3(.5,.8,.4))));float k=smoothstep(.01,.3,a);
gl_FragColor=vec4(mix(vec3(.008,.018,.06),c*l*.8,k)+gr*(.018+c*k*.2),.55+.42*k);
#include <colorspace_fragment>
}` });
    return { d, tex, mat };
  }, []);
  useFrame(() => {
    if (seen.current !== sim.frame) { seen.current = sim.frame; const { re, im } = sim; for (let i = 0; i < re.length; i++) { q.d[4 * i] = re[i]; q.d[4 * i + 1] = im[i]; } q.tex.needsUpdate = true; }
    q.mat.uniforms.mode.value = view === 'density' ? 1 : view === 'real' ? 2 : view === 'imag' ? 3 : 0; q.mat.uniforms.amp.value = 1.2 * Math.sqrt(2 * Math.PI) * sim.p.sig;
  });
  const n = tier === 2 ? 255 : 127; return <mesh material={q.mat} rotation-x={-Math.PI / 2}><planeGeometry args={[12, 12, n, n]} /></mesh>;
}
function Walls({ sim }: { sim: Wave2D }) {
  const { kind, slit, sep, V0 } = sim.p, h = Math.min(2.6, 0.35 + V0 * 0.4), m = <meshStandardMaterial color={C.orange} transparent opacity={0.34} emissive={C.orange} emissiveIntensity={0.35} depthWrite={false} />;
  if (kind === 'free' || kind === 'harm') return null;
  if (kind === 'disc') return <mesh position-y={h / 2}><cylinderGeometry args={[slit * 1.2 * S, slit * 1.2 * S, h, 48]} />{m}</mesh>;
  const e: number[][] = kind === 'barrier' ? [[-12, 12]] : kind === 'single' ? [[-12, -slit / 2], [slit / 2, 12]] : [[-12, -sep / 2 - slit / 2], [-sep / 2 + slit / 2, sep / 2 - slit / 2], [sep / 2 + slit / 2, 12]];
  return <>{e.filter(([a, b]) => b > a).map(([a, b], i) => <mesh key={i} position={[0, h / 2, ((a + b) / 2) * S]}><boxGeometry args={[0.44, h, (b - a) * S]} />{m}</mesh>)}</>;
}
function Scene({ sim }: { sim: Wave2D }) {
  const { layers } = useScene(), a = useRef<{ s: THREE.Vector3; e: THREE.Vector3 } | null>(null);
  const pts = useMemo(() => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9000), 3)); return g; }, []);
  const drag = useDrag([0, 1, 0], { start: (p) => { a.current = { s: p.clone(), e: p.clone() }; }, move: (p) => a.current?.e.copy(p), end: () => { const q = a.current; a.current = null; if (!q) return; const dx = q.e.x - q.s.x, dz = q.e.z - q.s.z; if (Math.hypot(dx, dz) < 0.25) return; const c = (v: number) => Math.max(-9, Math.min(9, v / S)); sim.launch(c(q.s.x), c(q.s.z), (Math.atan2(dz, dx) * 180) / Math.PI); } });
  useFrame(() => { const p = pts.attributes.position.array as Float32Array, n = Math.min(3000, sim.hits.length); for (let i = 0; i < n; i++) { const h = sim.hits[i]; p[3 * i] = h.x * S; p[3 * i + 1] = 0.06; p[3 * i + 2] = h.y * S; } pts.setDrawRange(0, n); pts.attributes.position.needsUpdate = true; });
  return <group position-y={-0.6}>
    <WaveSurface sim={sim} />{layers.pot !== false && <Walls key={JSON.stringify(sim.p)} sim={sim} />}
    <mesh {...drag} rotation-x={-Math.PI / 2} position-y={0.02}><planeGeometry args={[12, 12]} /><meshBasicMaterial transparent opacity={0} depthWrite={false} /></mesh>
    <Arrow color={C.yellow} get={(o, d) => { const q = a.current; if (!q) { d.set(0, 0, 0); return; } o.copy(q.s).setY(1); d.copy(q.e).sub(q.s).setY(0); }} />
    {layers.hits !== false && <points geometry={pts} frustumCulled={false}><pointsMaterial size={0.07} color="#ffffff" transparent opacity={0.9} depthTest={false} /></points>}
  </group>;
}
export default {
  id: 'wave-2d', order: 13, cat: 'wave', level: 3, rate: 2.2, timeUnit: 'fs', camera: { pos: [-6.5, 7.2, 9.5], target: [0.3, -0.4, 0] }, Scene,
  create: async (p) => { const s = new Wave2D(p); await s.ready; return s; },
  title: ['Phương trình Schrödinger 2D', '2D Schrödinger equation'], short: ['Bề mặt sóng electron đi qua khe, vượt rào, lắc trong bẫy, giải trực tiếp theo thời gian thực.', 'An electron wave surface passing slits, hitting barriers, swinging in a trap, solved live.'], hint: ['Kéo trên mặt phẳng để phóng một gói sóng mới theo hướng đó', 'Drag across the plane to launch a new packet that way'],
  params: [
    sel('kind', ['Vật cản', 'Obstacle'], ['Thế năng trên mặt phẳng.', 'Potential on the plane.'], [['double', ['Hai khe', 'Double slit']], ['single', ['Một khe', 'Single slit']], ['barrier', ['Tường chắn', 'Wall']], ['disc', ['Trụ tròn', 'Cylinder']], ['harm', ['Bẫy điều hòa', 'Harmonic trap']], ['free', ['Trống', 'Empty']]], 'double', { reset: true }),
    num('E', ['Năng lượng', 'Energy'], ['Động năng của gói sóng khi phóng.', 'Kinetic energy at launch.'], 0, 0.7, 0.01, 0.45, 'eV', { reset: true, sym: 'E' }),
    num('sig', ['Độ rộng gói', 'Packet width'], ['Phải đủ rộng để phủ cả hai khe.', 'Must be wide enough to cover both slits.'], 0.8, 3, 0.1, 2, 'nm', { reset: true, sym: '\\sigma' }),
    num('ang', ['Hướng phóng', 'Launch angle'], ['0° là thẳng sang phải.', '0° is straight to the right.'], -60, 60, 1, 0, '°', { reset: true, sym: '\\alpha' }),
    num('V0', ['Độ cao thế năng', 'Potential height'], ['Hạ thấp hơn E để sóng tràn qua tường.', 'Lower it below E and the wave spills over.'], 0, 5, 0.05, 4, 'eV', { sym: 'V_0', when: (p) => p.kind !== 'free' }),
    num('slit', ['Độ rộng khe', 'Slit width'], ['Với trụ tròn: bán kính bằng 1,2 lần giá trị này.', 'For the cylinder, the radius is 1.2 times this.'], 0.6, 3, 0.1, 1.4, 'nm', { sym: 'a', when: (p) => ['double', 'single', 'disc'].includes(p.kind) }),
    num('sep', ['Khoảng cách khe', 'Slit separation'], ['Khoảng cách giữa hai tâm khe.', 'Distance between slit centres.'], 2, 8, 0.1, 4, 'nm', { sym: 'd', when: (p) => p.kind === 'double' }),
  ],
  layers: [{ key: 'pot', label: ['Vật cản', 'Obstacle'], color: C.orange, def: true }, { key: 'hits', label: ['Kết quả đo', 'Measurements'], color: C.white, def: true }],
  views: [{ key: 'phase', label: ['Biên độ và pha', 'Amplitude and phase'] }, { key: 'density', label: ['Mật độ xác suất', 'Probability density'] }, { key: 'real', label: ['Phần thực', 'Real part'] }, { key: 'imag', label: ['Phần ảo', 'Imaginary part'] }],
  readouts: [{ key: 'norm', label: ['Tổng xác suất', 'Total probability'], digits: 5 }, { key: 'right', label: ['Bên phải vật cản', 'Right of obstacle'], digits: 4 }, { key: 'x', label: ['x trung bình', 'Mean x'], unit: 'nm', digits: 2 }, { key: 'y', label: ['y trung bình', 'Mean y'], unit: 'nm', digits: 2 }, { key: 'spread', label: ['Độ trải', 'Spread'], unit: 'nm', digits: 2 }, { key: 'E', label: ['Năng lượng', 'Energy'], unit: 'eV' }],
  charts: [
    { type: 'profile', key: 'cut', title: ['Phân bố theo y tại x = 7 nm', 'Profile along y at x = 7 nm'], xLabel: ['y (nm)', 'y (nm)'], get: (s: Wave2D) => { const i = Math.round(7 / (s.L / N2)) + N2 / 2, x: number[] = [], y: number[] = []; for (let j = 0; j < N2; j++) { const n = j * N2 + i; x.push((j - N2 / 2) * (s.L / N2)); y.push(s.re[n] ** 2 + s.im[n] ** 2); } return { x, lines: [{ y, label: ['|ψ|²', '|ψ|²'], color: C.cyan, fill: true }] }; } },
    { type: 'time', key: 'p', title: ['Xác suất hai phía', 'Probability on each side'], series: [ser('right', 'Bên phải', 'Right', C.cyan), ser('left', 'Bên trái', 'Left', C.orange), ser('norm', 'Tổng', 'Total', C.white, true)] },
    { type: 'time', key: 'e', title: ['Năng lượng trung bình', 'Mean energy'], unit: 'eV', series: [ser('T', 'Động năng', 'Kinetic', C.cyan), ser('V', 'Thế năng', 'Potential', C.violet), ser('E', 'Tổng', 'Total', C.yellow)] },
  ],
  actions: [{ key: 'm', label: ['Đo vị trí', 'Measure position'], tip: ['Tìm thấy hạt ở một điểm, sóng co lại quanh điểm đó', 'The particle is found at a point and the wave shrinks there'], run: (s) => s.measure() }, { key: 'e', label: ['Đo 2000 bản sao', 'Measure 2000 copies'], tip: ['2000 chấm lấy mẫu theo |ψ|² lúc này', '2000 dots sampled from |ψ|² right now'], run: (s) => s.ensemble(2000) }],
  presets: [
    { name: ['Qua hai khe', 'Through two slits'], note: ['Các tia giao thoa xuất hiện sau tường.', 'Interference rays appear behind the wall.'], p: {} },
    { name: ['Nhiễu xạ một khe', 'Single-slit diffraction'], note: ['Khe hẹp làm sóng xòe ra.', 'A narrow gap fans the wave out.'], p: { kind: 'single', slit: 1 } },
    { name: ['Tán xạ quanh trụ', 'Scattering from a cylinder'], note: ['Bóng và sóng tản ra mọi hướng.', 'A shadow and waves in every direction.'], p: { kind: 'disc', slit: 1.2 } },
    { name: ['Bẫy điều hòa', 'Harmonic trap'], note: ['Gói sóng chạy theo elip như vật treo lò xo.', 'The packet follows an ellipse, like a mass on a spring.'], p: { kind: 'harm', V0: 0.6, E: 0.12, ang: 60, sig: 1.1 } },
    { name: ['Xuyên tường 2D', 'Tunnelling in 2D'], note: ['Tường cao 0,6 eV, hạt 0,45 eV.', 'Wall 0.6 eV, particle 0.45 eV.'], p: { kind: 'barrier', V0: 0.6 } },
  ],
  learn: {
    what: [['Độ cao là biên độ sóng, màu là pha. Vân giao thoa không được vẽ sẵn: chúng tự hiện ra khi phương trình Schrödinger được giải từng bước.', 'Height is amplitude, colour is phase. The interference pattern is not drawn in advance: it emerges as the Schrödinger equation is solved step by step.'], ['Chưa đo thì electron không ở bên khe nào cả. Bấm Đo vị trí và nó hiện ra ở đúng một chỗ.', 'Until measured, the electron is not at either slit. Press Measure position and it shows up in one place.']],
    formulas: [{ tex: 'i\\hbar\\,\\partial_t\\psi = -\\frac{\\hbar^2}{2m}\\left(\\partial_x^2+\\partial_y^2\\right)\\psi + V\\psi', note: ['Phương trình được giải trên lưới.', 'The equation solved on the grid.'] }, { tex: '\\psi(t+\\Delta t) \\approx e^{-\\frac{iV\\Delta t}{2\\hbar}}\\mathcal F^{-1}e^{-\\frac{i\\hbar k^2\\Delta t}{2m}}\\mathcal F e^{-\\frac{iV\\Delta t}{2\\hbar}}\\psi', note: ['Một bước split-operator.', 'One split-operator step.'] }],
    steps: [['Chạy Qua hai khe, tạm dừng khi sóng tới cạnh phải.', 'Run Through two slits and pause as the wave nears the right edge.'], ['Bấm Đo 2000 bản sao: các chấm xếp theo tia.', 'Press Measure 2000 copies: the dots line up in rays.'], ['Tự kéo một mũi tên để bắn sóng xiên vào khe.', 'Drag your own arrow to send a wave in at an angle.']],
    questions: [{ q: ['Giảm độ rộng gói xuống 0,8 nm. Vân còn rõ không?', 'Shrink the packet to 0.8 nm. Are the fringes still clear?'], a: ['Kém hẳn. Gói hẹp chứa nhiều bước sóng nên các hệ vân nhòe vào nhau.', 'Much weaker. A narrow packet holds many wavelengths, so patterns blur together.'] }],
    assume: ['Một electron trong mặt phẳng, tường có độ cao hữu hạn, lớp hấp thụ ở biên.', 'One electron in a plane, walls of finite height, absorbing edges.'],
    method: ['Split-operator với FFT 2D trên lưới 128×128 (24 nm × 24 nm), bước 0,04 fs, chạy trong Web Worker. Phần sóng bị hấp thụ được cộng vào tổng xác suất.', 'Split-operator with 2D FFT on a 128×128 grid (24 nm × 24 nm), 0.04 fs step, in a Web Worker. Absorbed probability is added to the total.'],
    units: ['eV, nm, fs. 1 nm dài 0,5 đơn vị màn hình.', 'eV, nm, fs. 1 nm is 0.5 screen units.'],
    reality: ['Lưới 0,19 nm giới hạn năng lượng dưới khoảng 0,7 eV. Năng lượng trung bình có thể giảm khi phần sóng nhanh rời khung.', 'The 0.19 nm grid limits energy to about 0.7 eV. Mean energy can fall as the fast part of the wave leaves the frame.'],
  },
} satisfies Experiment as Experiment;
