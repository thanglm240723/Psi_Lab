import { useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { Experiment } from '../../core/types';
import { MAX_SRC, SCREEN, Slits } from '../../engine/quantum/slits';
import { Curve } from '../../render/lines';
import { useScene } from '../../render/context';
import { C, GLSL_PHASE } from '../../render/theme';
import { num, sel, ser } from '../_kit';

const S = 0.27, H = 2.1, XB = -5, W = SCREEN * S;
/** Horizontal cut through the wave: the same Huygens-Fresnel sum as the engine, evaluated per pixel. */
function Field({ sim }: { sim: Slits }) {
  const { view } = useScene();
  const m = useMemo(() => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    uniforms: { src: { value: Array.from({ length: MAX_SRC }, () => new THREE.Vector2()) }, n: { value: 0 }, k: { value: 1 }, ph: { value: 0 }, M: { value: 1 }, coh: { value: 1 }, mode: { value: 0 } },
    vertexShader: 'varying vec2 q;void main(){q=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform vec2 src[${MAX_SRC}];uniform float n,k,ph,M,coh,mode;varying vec2 q;${GLSL_PHASE}
void main(){vec2 p=q/${S.toFixed(3)};float x=p.x,y=-p.y;float I;vec2 A=vec2(0.),B=vec2(0.);
if(x<0.){float w=k*x-ph;A=vec2(cos(w),sin(w))*.62*smoothstep(-9.,-3.,x);I=dot(A,A);}
else{for(int i=0;i<${MAX_SRC};i++){if(float(i)<n){vec2 s=src[i];float dy=y-s.x,r=sqrt(x*x+dy*dy)+.04,w=.5*(1.+x/r)/sqrt(r)/M;vec2 e=w*vec2(cos(k*r-ph),sin(k*r-ph));if(s.y<.5)A+=e;else B+=e;}}
I=(dot(A,A)+dot(B,B)+2.*coh*dot(A,B))*(.35*x+1.1);}
float a=sqrt(max(I,0.));vec2 T=A+B;vec3 c;float o;
if(mode<.5){float cr=cos(atan(T.y,T.x));c=mix(vec3(.62,.32,1.),vec3(.2,.86,1.),.5+.5*cr);o=a*(.12+.88*pow(.5+.5*cr,1.6))*.95;}
else if(mode<1.5){c=mix(vec3(.12,.3,1.),vec3(.45,.95,1.),clamp(I*1.1,0.,1.));o=clamp(I*1.25,0.,1.);}
else{c=phaseCol(atan(T.y,T.x));o=a*.9;}
float ed=smoothstep(0.,1.5,${SCREEN.toFixed(1)}-abs(p.y));gl_FragColor=vec4(c,clamp(o,0.,1.)*ed);
#include <colorspace_fragment>
}`,
  }), []);
  useFrame(() => {
    const u = m.uniforms, p = sim.p; sim.src.forEach((s, i) => (u.src.value as THREE.Vector2[])[i].set(s.y, s.s));
    u.n.value = sim.src.length; u.M.value = sim.src.length / (p.open === 'two' ? 2 : 1); u.k.value = (2 * Math.PI) / p.lam; u.ph.value = (sim.t * 2 * Math.PI * 0.8) % (2 * Math.PI); u.coh.value = p.coh; u.mode.value = view === 'intensity' ? 1 : view === 'phase' ? 2 : 0;
  });
  const x0 = -9 * S, x1 = sim.p.L * S, g = useMemo(() => { const q = new THREE.PlaneGeometry(x1 - x0, 2 * W); q.translate((x0 + x1) / 2, 0, 0); return q; }, [x0, x1]);
  return <mesh geometry={g} material={m} rotation-x={-Math.PI / 2} position={[XB, 0, 0]} />;
}
function Screen({ sim }: { sim: Slits }) {
  const { layers } = useScene(), x = XB + sim.p.L * S;
  const q = useMemo(() => {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(60000), 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('age', new THREE.BufferAttribute(new Float32Array(20000), 1).setUsage(THREE.DynamicDrawUsage));
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 }, n: { value: 1 }, px: { value: 1 } },
      vertexShader: 'attribute float age;uniform float t,px,n;varying float f;void main(){float a=clamp((t-age)/.5,0.,1.);f=1.-a;vec4 p=modelViewMatrix*vec4(position,1.);gl_PointSize=px*mix(40.,17.,a)*mix(2.4,1.2,clamp(n/8000.,0.,1.))/-p.z*2.2;gl_Position=projectionMatrix*p;}',
      fragmentShader: 'varying float f;uniform float n;void main(){float d=length(gl_PointCoord-.5)*2.;float a=(1.-smoothstep(.2,1.,d))*mix(.95,.38,clamp(n/9000.,0.,1.));gl_FragColor=vec4(mix(vec3(.25,.8,1.),vec3(1.),f),a);\n#include <colorspace_fragment>\n}' });
    return { g, m };
  }, []);
  useFrame(({ gl }) => {
    const a = q.g.attributes.position.array as Float32Array, b = q.g.attributes.age.array as Float32Array, n = Math.min(sim.n, 20000);
    for (let i = 0; i < n; i++) { a[3 * i] = x - 0.03; a[3 * i + 1] = sim.hits[3 * i + 1] * H; a[3 * i + 2] = sim.hits[3 * i] * S; b[i] = sim.hits[3 * i + 2]; }
    q.g.setDrawRange(0, n); q.g.attributes.position.needsUpdate = q.g.attributes.age.needsUpdate = true; q.m.uniforms.t.value = sim.t; q.m.uniforms.n.value = n; q.m.uniforms.px.value = gl.getPixelRatio();
  });
  return <>
    <mesh position={[x + 0.05, 0, 0]}><boxGeometry args={[0.08, 2 * H + 0.2, 2 * W]} /><meshStandardMaterial color="#0e1b38" transparent opacity={0.85} /></mesh>
    <points geometry={q.g} material={q.m} frustumCulled={false} />
    {layers.theory && <Curve max={sim.N} width={2.4} color={C.orange} fill={(l) => { for (let i = 0; i < sim.N; i++) l.p.set([x, H + 0.25 + (sim.I[i] / sim.Imax) * 1.5, sim.y[i] * S], 3 * i); return sim.N; }} />}
    {layers.hist && <Curve max={120} width={2.2} color={C.cyan} fill={(l) => { if (!sim.n) return 0; const d = sim.hist.density(), c = sim.hist.centers(); for (let i = 0; i < 120; i++) l.p.set([x, H + 0.25 + (d[i] / (sim.norm * sim.Imax)) * 1.5, c[i] * S], 3 * i); return 120; }} />}
  </>;
}
function Barrier({ sim }: { sim: Slits }) {
  const { d, a, open, coh } = sim.p, parts: [number, number][] = [], on = [open !== 'right', open !== 'left'];
  const cuts = [-1, 1].flatMap((s, i) => (on[i] ? [[s * (d / 2) - a / 2, s * (d / 2) + a / 2]] : [])); let z = -SCREEN; for (const [u, v] of cuts) { parts.push([z, u]); z = v; } parts.push([z, SCREEN]);
  return <>
    {parts.map(([u, v], i) => <mesh key={i} position={[XB, 0, ((u + v) / 2) * S]}><boxGeometry args={[0.12, 2 * H, Math.max(0.01, (v - u) * S)]} /><meshStandardMaterial color="#26407c" transparent opacity={0.62} metalness={0.4} roughness={0.4} /></mesh>)}
    {coh < 1 && cuts.map(([u, v], i) => <mesh key={'d' + i} position={[XB + 0.35, 0, ((u + v) / 2) * S]} rotation-y={Math.PI / 2}><torusGeometry args={[0.34, 0.035, 10, 32]} /><meshBasicMaterial color={C.red} transparent opacity={1 - coh * 0.9} /></mesh>)}
  </>;
}
function Scene({ sim }: { sim: Slits }) { const { layers } = useScene(), p = sim.p; return <group position-y={-0.6}>{layers.field && <Field key={p.L} sim={sim} />}<Barrier key={[p.d, p.a, p.open, p.coh].join()} sim={sim} /><Screen key={'s' + p.L} sim={sim} /></group>; }

export default {
  id: 'double-slit', order: 4, cat: 'quantum', level: 2, rate: 1, timeUnit: 's', camera: { pos: [-9.5, 6.6, 9.5], target: [0.4, 0, 0] }, Scene, create: (p) => new Slits(p),
  title: ['Thí nghiệm hai khe Young', "Young's double slit"], short: ['Bắn từng photon một. Mỗi hạt để lại một chấm, hàng nghìn chấm vẽ nên vân giao thoa.', 'Send photons one at a time. Each leaves a dot; thousands of dots draw the fringes.'], hint: ['Đợi vài giây, hoặc bấm Bắn 2000 photon', 'Wait a few seconds or press Fire 2000 photons'],
  params: [
    num('lam', ['Bước sóng', 'Wavelength'], ['0,4 là tím, 0,7 là đỏ. Bước sóng dài thì vân thưa.', '0.4 is violet, 0.7 is red. Longer waves give wider fringes.'], 0.35, 1.5, 0.01, 0.6, 'µm', { sym: '\\lambda' }),
    num('d', ['Khoảng cách hai khe', 'Slit separation'], ['Hai khe càng gần, vân càng thưa.', 'Closer slits give wider fringes.'], 1.5, 12, 0.1, 5, 'µm', { sym: 'd' }),
    num('a', ['Độ rộng khe', 'Slit width'], ['Quyết định đường bao nhiễu xạ của cả hệ vân.', 'Sets the diffraction envelope around the fringes.'], 0.3, 1.4, 0.05, 0.6, 'µm', { sym: 'a' }),
    num('L', ['Khoảng cách tới màn', 'Distance to screen'], ['Màn xa thì vân nở rộng.', 'A farther screen spreads the fringes.'], 10, 40, 0.5, 34, 'µm', { sym: 'L' }),
    sel('open', ['Khe mở', 'Open slits'], ['Che một khe để vân biến mất.', 'Cover one slit and the fringes vanish.'], [['two', ['Cả hai', 'Both']], ['left', ['Chỉ khe 1', 'Slit 1 only']], ['right', ['Chỉ khe 2', 'Slit 2 only']]], 'two'),
    num('coh', ['Độ kết hợp', 'Coherence'], ['1: không gì ghi lại photon qua khe nào. 0: máy dò ở khe đã ghi lại đường đi.', '1: nothing records which slit. 0: detectors at the slits record the path.'], 0, 1, 0.01, 1, '', { sym: '\\gamma', when: (p) => p.open === 'two' }),
    num('rate', ['Tốc độ phát', 'Emission rate'], ['Số photon tới màn mỗi giây.', 'Photons reaching the screen per second.'], 1, 1500, 1, 120, '1/s'),
  ],
  layers: [{ key: 'field', label: ['Sóng xác suất', 'Probability wave'], color: C.cyan, def: true }, { key: 'theory', label: ['Cường độ tính toán', 'Computed intensity'], color: C.orange, def: true }, { key: 'hist', label: ['Số chấm đếm được', 'Counted dots'], color: C.cyan, def: false }],
  views: [{ key: 'wave', label: ['Phần thực', 'Real part'] }, { key: 'intensity', label: ['Mật độ xác suất', 'Probability density'] }, { key: 'phase', label: ['Pha', 'Phase'] }],
  readouts: [{ key: 'n', label: ['Photon đã ghi', 'Photons recorded'], digits: 0 }, { key: 'fringe', label: ['Khoảng vân λL/d', 'Fringe spacing λL/d'], unit: 'µm', digits: 2 }, { key: 'vis', label: ['Độ tương phản vân', 'Fringe visibility'] }, { key: 'Eph', label: ['Năng lượng photon', 'Photon energy'], unit: 'eV' }, { key: 've', label: ['Electron cùng λ', 'Electron with same λ'], unit: 'm/s', digits: 0 }, { key: 'chi2', label: ['χ² đo và lý thuyết', 'χ² data vs theory'], digits: 2 }, { key: 'F', label: ['Số Fresnel d²/λL', 'Fresnel number d²/λL'], digits: 2 }],
  charts: [
    { type: 'profile', key: 'h', title: ['Phân bố trên màn', 'Distribution on the screen'], xLabel: ['Vị trí trên màn (µm)', 'Position on screen (µm)'], get: (s: Slits) => { const x = s.hist.centers(), I = x.map((y) => s.I[Math.round(((y + SCREEN) / (2 * SCREEN)) * (s.N - 1))] * s.norm); return { x, lines: [{ y: s.hist.density(), label: ['Đo được', 'Measured'], color: C.cyan, bars: true }, { y: I, label: ['Lý thuyết', 'Theory'], color: C.orange }], yMax: 2.3 * s.Imax * s.norm }; } },
    { type: 'time', key: 'n', title: ['Số photon đã ghi', 'Photons recorded'], series: [ser('n', 'n', 'n', C.violet)] },
  ],
  actions: [{ key: 'one', label: ['Bắn 1 photon', 'Fire 1 photon'], tip: ['Một phép đo duy nhất', 'A single measurement'], run: (s) => s.fire(1) }, { key: 'many', label: ['Bắn 2000 photon', 'Fire 2000 photons'], tip: ['2000 phép đo độc lập', '2000 independent measurements'], run: (s) => s.fire(2000) }, { key: 'clr', label: ['Xóa màn', 'Clear screen'], tip: ['Bắt đầu đếm lại', 'Start counting again'], run: (s) => s.clear() }],
  presets: [
    { name: ['Từng photon một', 'One photon at a time'], note: ['Sáu hạt mỗi giây. Vân vẫn hình thành.', 'Six per second. Fringes still build up.'], p: { rate: 6 } },
    { name: ['Có máy dò đường đi', 'Which-path detector'], note: ['Biết photon qua khe nào thì vân biến mất.', 'Learn which slit and the fringes disappear.'], p: { coh: 0, rate: 600 } },
    { name: ['Chỉ một khe', 'Single slit'], note: ['Còn lại một vệt nhiễu xạ rộng.', 'Only a broad diffraction patch remains.'], p: { open: 'left', rate: 600 } },
    { name: ['Ánh sáng đỏ', 'Red light'], note: ['Vân thưa hơn ánh sáng tím.', 'Fringes wider than for violet.'], p: { lam: 0.7, rate: 600 } },
    { name: ['Khe rộng', 'Wide slits'], note: ['Đường bao hẹp lại, một số vân biến mất.', 'The envelope narrows and some fringes go missing.'], p: { a: 1.4, d: 4.2, rate: 600 } },
  ],
  learn: {
    what: [['Mỗi photon luôn được phát hiện tại một điểm, như một hạt. Nhưng nơi nó có thể xuất hiện lại do một sóng đi qua cả hai khe quyết định.', 'Each photon is always detected at one point, like a particle. But where it can appear is decided by a wave that went through both slits.'], ['Khi có thứ gì đó ghi lại photon đi qua khe nào, hai sóng không còn cộng với nhau nữa. Vân mất, dù không ai đọc kết quả.', 'As soon as anything records the slit, the two waves no longer add. The fringes go, even if nobody reads the record.']],
    formulas: [{ tex: 'P(y) = |\\psi_1|^2 + |\\psi_2|^2 + 2\\gamma\\,\\mathrm{Re}(\\psi_1^*\\psi_2)', note: ['Số hạng cuối chính là giao thoa. γ là độ kết hợp.', 'The last term is the interference. γ is the coherence.'] }, { tex: '\\Delta y = \\frac{\\lambda L}{d}', note: ['Khoảng cách giữa hai vân sáng.', 'Distance between bright fringes.'] }, { tex: "\\psi(y) = \\int \\frac{e^{ikr}}{\\sqrt r}\\,\\frac{1+\\cos\\chi}{2}\\,dy'", note: ['Tổng Huygens và Fresnel trên phần khe hở, được tính trực tiếp.', 'The Huygens and Fresnel sum over the openings, evaluated directly.'] }],
    steps: [['Chọn Từng photon một và quan sát: vài chấm đầu có vẻ ngẫu nhiên.', 'Pick One photon at a time: the first dots look random.'], ['Bấm Bắn 2000 photon vài lần cho tới khi vân hiện rõ.', 'Press Fire 2000 photons until the fringes are clear.'], ['Kéo độ kết hợp từ 1 về 0 và xem độ tương phản giảm.', 'Slide coherence from 1 to 0 and watch visibility fall.']],
    questions: [{ q: ['Phát từng photon cách nhau rất xa. Photon giao thoa với cái gì?', 'Photons are sent far apart. What does each one interfere with?'], a: ['Với chính nó: biên độ xác suất đi qua cả hai khe.', 'With itself: its probability amplitude goes through both slits.'] }, { q: ['Tăng khoảng cách hai khe gấp đôi thì vân thay đổi ra sao?', 'Double the slit separation. What do the fringes do?'], a: ['Khoảng vân còn một nửa.', 'Their spacing halves.'] }],
    assume: ['Sóng đơn sắc phẳng tới, khe dài vô hạn theo chiều dọc, màn ghi nhận hoàn hảo. Vị trí dọc của chấm là ngẫu nhiên đều.', 'Monochromatic plane wave, slits infinitely tall, perfect detector. The vertical position of dots is uniformly random.'],
    method: ['Cộng Huygens và Fresnel trên các nguồn điểm trong khe (cách nhau không quá λ/3), không dùng gần đúng trường xa. Mỗi chấm lấy mẫu từ phân bố đã tính. Lớp sóng trên mặt phẳng dùng cùng công thức trên GPU.', 'Huygens and Fresnel sum over point sources in the slits (spacing at most λ/3), no far-field shortcut. Each dot is sampled from the computed distribution. The wave layer uses the same formula on the GPU.'],
    units: ['Micromet, đúng tỉ lệ. Dao động của sóng được làm chậm khoảng 10¹⁴ lần. Độ sáng của lớp sóng được tăng dần theo khoảng cách để dễ nhìn.', 'Micrometres, to scale. The oscillation is slowed about 10¹⁴ times. The wave layer is brightened with distance for visibility.'],
    reality: ['Thí nghiệm thật thường đặt màn cách cả mét, khe cách nhau phần mười milimet. Mô hình thu nhỏ để thấy được từng gợn sóng. Không vẽ đường bay của photon vì nó không có quỹ đạo xác định.', 'Real setups put the screen metres away with slits a fraction of a millimetre apart. This one is miniature so each ripple is visible. No photon path is drawn because it has none.'],
  },
} satisfies Experiment as Experiment;
