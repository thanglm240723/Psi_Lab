import { useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { Experiment } from '../../core/types';
import { Hydrogen, MAXP, polar, radial } from '../../engine/quantum/hydrogen';
import { useScene } from '../../render/context';
import { Arrow } from '../../render/lines';
import { C } from '../../render/theme';
import { num, useVersion } from '../_kit';

const RS = 4.6;
/** Independent position measurements, coloured by the sign of psi. Points are never connected. */
function Cloud({ sim }: { sim: Hydrogen }) {
  const { tier } = useScene(); useVersion(sim);
  const q = useMemo(() => {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(sim.pos, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('sg', new THREE.BufferAttribute(sim.sign, 1).setUsage(THREE.DynamicDrawUsage));
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { px: { value: 1 }, n: { value: 1 } },
      vertexShader: 'attribute float sg;uniform float px,n;varying float s;void main(){s=sg;vec4 p=modelViewMatrix*vec4(position,1.);gl_PointSize=px*mix(80.,24.,clamp(n/20000.,0.,1.))/-p.z;gl_Position=projectionMatrix*p;}',
      fragmentShader: 'varying float s;uniform float n;void main(){float d=length(gl_PointCoord-.5)*2.;vec3 c=s>0.?vec3(.16,.72,1.):vec3(1.,.42,.12);gl_FragColor=vec4(c,(1.-smoothstep(0.,1.,d))*mix(.85,.24,pow(clamp(n/30000.,0.,1.),.5)));\n#include <colorspace_fragment>\n}' });
    return { g, m };
  }, [sim]);
  useFrame(({ gl }) => { const n = Math.min(sim.n, MAXP); q.g.setDrawRange(0, tier ? n : Math.min(n, 20000)); q.g.attributes.position.needsUpdate = q.g.attributes.sg.needsUpdate = true; q.m.uniforms.px.value = gl.getPixelRatio(); q.m.uniforms.n.value = n; });
  return <points geometry={q.g} material={q.m} scale={RS / sim.rview} frustumCulled={false} />;
}
/** Ray-marched |psi|^2, or a slice of psi, from radial and polar tables computed by the engine. */
function Volume({ sim, slice }: { sim: Hydrogen; slice: boolean }) {
  const { tier } = useScene(), v = useVersion(sim), steps = tier ? 90 : 48;
  const m = useMemo(() => {
    const { n, l, m, Z } = sim.q, N = 1024, d = new Float32Array(N * 4); let mr = 0, mt = 0;
    for (let i = 0; i < N; i++) { const R = radial(n, l, Z, ((i + 0.5) / N) * sim.rview), P = polar(l, m, -1 + (2 * (i + 0.5)) / N); d[4 * i] = R; d[4 * i + 1] = P; mr = Math.max(mr, Math.abs(R)); mt = Math.max(mt, Math.abs(P)); }
    for (let i = 0; i < N; i++) { d[4 * i] /= mr; d[4 * i + 1] /= mt; }
    const tex = new THREE.DataTexture(d, N, 1, THREE.RGBAFormat, THREE.FloatType); tex.needsUpdate = true;
    return new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: slice ? THREE.DoubleSide : THREE.BackSide, blending: slice ? THREE.NormalBlending : THREE.AdditiveBlending, uniforms: { tex: { value: tex }, m: { value: m } },
      vertexShader: 'varying vec3 w;void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',
      fragmentShader: `uniform sampler2D tex;uniform float m;varying vec3 w;const float S=${RS.toFixed(2)};
float psi(vec3 p){float r=length(p);if(r>=S)return 0.;float R=texelFetch(tex,ivec2(int(r/S*1024.),0),0).x,T=texelFetch(tex,ivec2(int(clamp(p.y/max(r,1e-4)*.5+.5,0.,.999)*1024.),0),0).y;float f=atan(p.z,p.x);float A=m>.5?cos(m*f):m<-.5?sin(-m*f):1.;return R*T*A;}
void main(){${slice
        ? 'float s=psi(w);float a=pow(abs(s),.55);vec3 c=s>0.?vec3(.2,.8,1.):vec3(1.,.5,.15);gl_FragColor=vec4(mix(vec3(.02,.05,.14),c,a),length(w)<S?.94:0.);'
        : `vec3 o=cameraPosition,d=normalize(w-o);float b=dot(o,d),h=b*b-dot(o,o)+S*S;if(h<0.)discard;h=sqrt(h);float t0=max(0.,-b-h),t1=-b+h,st=(t1-t0)/${steps}.;vec3 acc=vec3(0.);float jit=fract(sin(dot(gl_FragCoord.xy,vec2(12.98,78.23)))*43758.5);for(int i=0;i<${steps};i++){float s=psi(o+d*(t0+(float(i)+jit)*st));float e=pow(s*s,.55);acc+=(s>0.?vec3(.14,.66,1.):vec3(1.,.4,.1))*e*st;}gl_FragColor=vec4(acc*.55,1.);`}
#include <colorspace_fragment>
}` });
  }, [v, slice, steps, sim]);
  return slice ? <mesh material={m}><planeGeometry args={[2 * RS, 2 * RS]} /></mesh> : <mesh material={m}><sphereGeometry args={[RS * 1.02, 32, 24]} /></mesh>;
}
const AXES: [number, number, number, string][] = [[1, 0, 0, C.red], [0, 1, 0, C.yellow], [0, 0, 1, C.blue]];
function Scene({ sim }: { sim: Hydrogen }) {
  const { view, layers } = useScene();
  return <group>
    {view === 'cloud' && <Cloud sim={sim} />}{view === 'volume' && <Volume sim={sim} slice={false} />}{view === 'slice' && <Volume sim={sim} slice />}
    {layers.nucleus && <mesh><sphereGeometry args={[0.07, 16, 12]} /><meshBasicMaterial color="#fff" /></mesh>}
    {layers.axes && AXES.map(([x, y, z, c]) => <Arrow key={c} color={c} width={0.012} max={6} get={(o, d) => { o.set(-3 * x, -3 * y, -3 * z); d.set(6 * x, 6 * y, 6 * z); }} />)}
  </group>;
}
const orb = (n: number, l: number, m: number) => ({ n, l, m });
export default {
  id: 'orbital', order: 17, cat: 'quantum', level: 3, rate: 1, timeUnit: 's', camera: { pos: [6.5, 3.6, 9.5], target: [0, 0, 0] }, Scene, create: (p) => new Hydrogen(p),
  title: ['Orbital nguyên tử hydro', 'Hydrogen orbitals'], short: ['Mỗi chấm là một lần tìm thấy electron. Hàng chục nghìn lần tạo nên hình dạng orbital.', 'Every dot is one electron found. Tens of thousands of them reveal the orbital.'], hint: ['Đổi n, l, m rồi xem đám mây dựng lại từ đầu', 'Change n, l, m and watch the cloud rebuild'],
  params: [
    num('n', ['Số lượng tử chính', 'Principal number'], ['Quyết định năng lượng và kích thước.', 'Sets energy and size.'], 1, 6, 1, 3, '', { sym: 'n' }),
    num('l', ['Số lượng tử quỹ đạo', 'Orbital number'], ['0 là s, 1 là p, 2 là d, 3 là f. Giá trị từ n trở lên được hạ về n − 1.', '0 is s, 1 is p, 2 is d, 3 is f. Values of n or more are lowered to n − 1.'], 0, 5, 1, 2, '', { sym: '\\ell' }),
    num('m', ['Số lượng tử từ', 'Magnetic number'], ['Hướng của orbital, từ −l đến l. Dấu chọn dạng cos hay sin.', 'Orientation, from −l to l. The sign picks the cosine or sine form.'], -5, 5, 1, 0, '', { sym: 'm' }),
    num('Z', ['Điện tích hạt nhân', 'Nuclear charge'], ['2 là ion He⁺, 3 là Li²⁺. Điện tích lớn kéo đám mây co lại, đọc ở bán kính trung bình.', '2 is He⁺, 3 is Li²⁺. More charge shrinks the cloud; see the mean radius.'], 1, 5, 1, 1, 'e', { sym: 'Z' }),
    num('rate', ['Số phép đo mỗi giây', 'Measurements per second'], ['Mỗi phép đo trên một nguyên tử mới.', 'Each on a fresh atom.'], 1, 8000, 1, 3000, '1/s'),
  ],
  layers: [{ key: 'nucleus', label: ['Hạt nhân', 'Nucleus'], color: C.white, def: true }, { key: 'axes', label: ['Trục tọa độ', 'Axes'], color: C.yellow, def: false }],
  views: [{ key: 'cloud', label: ['Đám mây điểm đo', 'Measured points'] }, { key: 'volume', label: ['Mật độ thể tích', 'Volume density'] }, { key: 'slice', label: ['Mặt cắt ψ', 'Slice of ψ'] }],
  readouts: [{ key: 'E', label: ['Năng lượng', 'Energy'], unit: 'eV' }, { key: 'n', label: ['Số lần đo', 'Measurements'], digits: 0 }, { key: 'rth', label: ['Bán kính trung bình lý thuyết', 'Theoretical mean radius'], unit: 'a₀' }, { key: 'rmc', label: ['Bán kính trung bình đo được', 'Measured mean radius'], unit: 'a₀' }, { key: 'Lang', label: ['Mô men động lượng', 'Angular momentum'], unit: 'ħ' }, { key: 'nr', label: ['Số mặt cầu nút', 'Radial nodes'], digits: 0 }, { key: 'na', label: ['Số nút góc', 'Angular nodes'], digits: 0 }],
  charts: [
    { type: 'profile', key: 'r', title: ['Khoảng cách tới hạt nhân', 'Distance from the nucleus'], xLabel: ['r (a₀ = 0,0529 nm)', 'r (a₀ = 0.0529 nm)'], get: (s: Hydrogen) => { const x = s.hist.centers(); return { x, lines: [...(s.n ? [{ y: s.hist.density(), label: ['Đo được', 'Measured'] as [string, string], color: C.cyan, bars: true }] : []), { y: x.map((r) => s.rProb.y[Math.min(1499, Math.floor((r / s.rmax) * 1500))]), label: ['r²R²(r)', 'r²R²(r)'], color: C.orange }], marks: [{ x: s.read().rth, label: '⟨r⟩', color: C.yellow }], yMax: 1.7 * s.pmax }; } },
    { type: 'profile', key: 'R', title: ['Hàm bán kính R(r)', 'Radial function R(r)'], xLabel: ['r (a₀)', 'r (a₀)'], get: (s: Hydrogen) => { const { n, l, Z } = s.q, x = Array.from({ length: 300 }, (_, i) => ((i + 1) / 300) * s.rmax); return { x, lines: [{ y: x.map((r) => radial(n, l, Z, r)), label: ['R(r)', 'R(r)'], color: C.violet }] }; } },
  ],
  actions: [{ key: 'one', label: ['Đo 1 lần', 'Measure once'], tip: ['Một nguyên tử, một vị trí', 'One atom, one position'], run: (s) => s.fire(1) }, { key: 'many', label: ['Đo 10 000 lần', 'Measure 10 000 times'], tip: ['10 000 nguyên tử giống hệt', '10 000 identical atoms'], run: (s) => s.fire(10000) }],
  presets: [
    { name: ['1s', '1s'], note: ['Trạng thái cơ bản, hình cầu.', 'Ground state, spherical.'], p: orb(1, 0, 0) },
    { name: ['2p', '2p'], note: ['Hai thùy ngược dấu, không có xác suất ở mặt phẳng giữa.', 'Two lobes of opposite sign with nothing in the middle plane.'], p: orb(2, 1, 0) },
    { name: ['3d z²', '3d z²'], note: ['Hai thùy và một vành khuyên.', 'Two lobes and a ring.'], p: orb(3, 2, 0) },
    { name: ['4f', '4f'], note: ['Tám thùy đan xen hai dấu.', 'Eight lobes alternating in sign.'], p: orb(4, 3, 2) },
    { name: ['3s có nút', '3s with nodes'], note: ['Mở ở chế độ mặt cắt để thấy hai mặt cầu nút.', 'Opened as a slice so the two nodal spheres stand out.'], p: orb(3, 0, 0), view: 'slice' },
  ],
  learn: {
    what: [['Electron trong nguyên tử không bay quanh hạt nhân như hành tinh. Nó không có quỹ đạo. Thứ duy nhất có hình dạng là xác suất tìm thấy nó.', 'An electron in an atom does not circle the nucleus like a planet. It has no path. The only thing with a shape is the probability of finding it.'], ['Các chấm hiện ra ở những chỗ rời rạc, không nối với nhau: đó là kết quả đo trên nhiều nguyên tử giống nhau. Cyan và cam là hai dấu của ψ.', 'Dots appear in unrelated places and are never joined up: they are results from many identical atoms. Cyan and orange are the two signs of ψ.']],
    formulas: [{ tex: '\\psi_{n\\ell m} = R_{n\\ell}(r)\\,Y_{\\ell m}(\\theta,\\varphi)', note: ['Nghiệm chính xác cho một electron.', 'Exact solution for one electron.'] }, { tex: 'E_n = -13{,}6\\,\\text{eV}\\,\\frac{Z^2}{n^2}', note: ['Năng lượng chỉ phụ thuộc n.', 'Energy depends on n alone.'] }, { tex: 'P(r) = r^2 R_{n\\ell}^2(r)', note: ['Phân bố khoảng cách, có n − ℓ − 1 điểm nút.', 'Distance distribution, with n − ℓ − 1 nodes.'] }],
    steps: [['Đặt tốc độ 5 phép đo mỗi giây và đoán hình dạng từ vài chấm đầu.', 'Set 5 measurements a second and guess the shape from the first dots.'], ['Bấm Đo 10 000 lần.', 'Press Measure 10 000 times.'], ['Chuyển qua Mặt cắt ψ để thấy các nút.', 'Switch to Slice of ψ to see the nodes.']],
    questions: [{ q: ['Với 1s, mật độ lớn nhất ở hạt nhân. Vì sao biểu đồ khoảng cách lại đỉnh ở 1 a₀?', 'For 1s the density peaks at the nucleus. Why does the distance chart peak at 1 a₀?'], a: ['Vỏ cầu xa hơn có thể tích lớn hơn (r²). Mật độ giảm nhưng thể tích tăng, tích của chúng đạt đỉnh ở 1 a₀.', 'Farther shells have more volume (r²). Density falls, volume grows, and their product peaks at 1 a₀.'] }],
    assume: ['Một electron, hạt nhân đứng yên, bỏ qua spin và hiệu ứng tương đối tính. Dùng dạng orbital thực (cos, sin).', 'One electron, fixed nucleus, no spin or relativistic effects. Real orbital forms (cos, sin).'],
    method: ['Đa thức Laguerre và Legendre tính bằng truy hồi. Lấy mẫu bằng hàm phân bố ngược theo r, θ, φ. Chế độ thể tích dò tia trên GPU với cùng bảng số.', 'Laguerre and Legendre polynomials by recurrence. Sampling by inverse distribution in r, θ, φ. The volume view ray-marches the same tables on the GPU.'],
    units: ['Bán kính Bohr a₀ và eV. Mỗi orbital được phóng vừa khung hình.', 'Bohr radius a₀ and eV. Each orbital is scaled to fill the view.'],
    reality: ['Nguyên tử nhiều electron không có nghiệm chính xác dạng này. Thang màu được nén để thấy cả vùng mờ. Thời gian ở đây chỉ là nhịp đo, không phải chuyển động của electron.', 'Atoms with many electrons have no such exact solution. Brightness is compressed so faint regions show. Time here is only the pace of measuring, not electron motion.'],
  },
} satisfies Experiment as Experiment;
