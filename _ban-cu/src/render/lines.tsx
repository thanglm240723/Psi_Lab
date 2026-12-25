import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useScene } from './context';

/** Screen-space thick polyline updated in place every frame. */
export class FatLine {
  mesh: THREE.Mesh; mat: THREE.ShaderMaterial; private pos: Float32Array; private nxt: Float32Array; private prv: Float32Array; private col: Float32Array; p: Float32Array; c: Float32Array; private geo = new THREE.BufferGeometry();
  constructor(public max: number, width = 2.5, opacity = 1, add = true) {
    this.p = new Float32Array(max * 3); this.c = new Float32Array(max * 4).fill(1); this.pos = new Float32Array(max * 6); this.nxt = new Float32Array(max * 6); this.prv = new Float32Array(max * 6); this.col = new Float32Array(max * 8);
    const side = new Float32Array(max * 2), idx = new Uint32Array((max - 1) * 6); for (let i = 0; i < max; i++) { side[2 * i] = 1; side[2 * i + 1] = -1; } for (let i = 0; i < max - 1; i++) idx.set([2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 1, 2 * i + 3, 2 * i + 2], i * 6);
    const at = (n: string, a: Float32Array, k: number) => this.geo.setAttribute(n, new THREE.BufferAttribute(a, k).setUsage(THREE.DynamicDrawUsage)); at('position', this.pos, 3); at('nxt', this.nxt, 3); at('prv', this.prv, 3); at('col', this.col, 4); this.geo.setAttribute('side', new THREE.BufferAttribute(side, 1)); this.geo.setIndex(new THREE.BufferAttribute(idx, 1));
    this.mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, uniforms: { w: { value: width }, res: { value: new THREE.Vector2(1, 1) }, o: { value: opacity } },
      vertexShader: `attribute vec3 nxt,prv;attribute float side;attribute vec4 col;uniform vec2 res;uniform float w;varying vec4 vC;varying float vS;
void main(){mat4 m=projectionMatrix*modelViewMatrix;vec4 c=m*vec4(position,1.),n=m*vec4(nxt,1.),p=m*vec4(prv,1.);vec2 a=(n.xy/max(n.w,1e-4)-p.xy/max(p.w,1e-4))*res;float l=length(a);vec2 d=l>1e-5?a/l:vec2(1.,0.);c.xy+=vec2(-d.y,d.x)*side*w*1.5/res*c.w;vC=col;vS=side;gl_Position=c;}`,
      fragmentShader: `uniform float o;varying vec4 vC;varying float vS;void main(){float a=1.-smoothstep(.55,1.,abs(vS));gl_FragColor=vec4(vC.rgb,vC.a*a*o);\n#include <colorspace_fragment>\n}` });
    this.mesh = new THREE.Mesh(this.geo, this.mat); this.mesh.frustumCulled = false; this.mesh.renderOrder = 2;
  }
  commit(n: number) {
    n = Math.min(n, this.max); const { p, c, pos, nxt, prv, col } = this;
    for (let i = 0; i < n; i++) { const a = i * 3, b = (i < n - 1 ? i + 1 : i) * 3, d = (i ? i - 1 : 0) * 3; for (let k = 0; k < 3; k++) { pos[6 * i + k] = pos[6 * i + 3 + k] = p[a + k]; nxt[6 * i + k] = nxt[6 * i + 3 + k] = p[b + k]; prv[6 * i + k] = prv[6 * i + 3 + k] = p[d + k]; } for (let k = 0; k < 4; k++) col[8 * i + k] = col[8 * i + 4 + k] = c[4 * i + k]; }
    for (const k of ['position', 'nxt', 'prv', 'col']) (this.geo.attributes[k] as THREE.BufferAttribute).needsUpdate = true; this.geo.setDrawRange(0, Math.max(0, n - 1) * 6);
  }
  color(hex: string) { const q = new THREE.Color(hex); for (let i = 0; i < this.max; i++) { this.c[4 * i] = q.r; this.c[4 * i + 1] = q.g; this.c[4 * i + 2] = q.b; } return this; }
  dispose() { this.geo.dispose(); this.mat.dispose(); }
}

/** Curve redrawn each frame: fill(line) writes points and returns how many. */
export function Curve({ max, width = 2.5, color, opacity = 1, fill, add = true }: { max: number; width?: number; color?: string; opacity?: number; add?: boolean; fill: (l: FatLine) => number }) {
  const l = useMemo(() => { const q = new FatLine(max, width, opacity, add); if (color) q.color(color); return q; }, [max, width, color, add]);
  const { size, gl } = useThree(); useEffect(() => () => l.dispose(), [l]);
  useFrame(() => { l.mat.uniforms.o.value = opacity; l.mat.uniforms.res.value.set(size.width, size.height); l.commit(fill(l)); }); void gl;
  return <primitive object={l.mesh} />;
}

/** Fading path of a moving point. Clears itself when the run restarts or the timeline is moved. */
export function Trail({ get, color, max = 900, width = 2, gap = 0.02, opacity = 0.9 }: { get: (v: THREE.Vector3) => void; color: string; max?: number; width?: number; gap?: number; opacity?: number }) {
  const { runner } = useScene(), st = useRef({ n: 0, ep: -1, buf: new Float32Array(max * 3) }), v = useMemo(() => new THREE.Vector3(), []);
  return <Curve max={max} width={width} color={color} opacity={opacity} fill={(l) => {
    const s = st.current; get(v); if (s.ep !== runner.epoch) { s.ep = runner.epoch; s.n = 0; }
    const j = (s.n - 1) * 3; if (s.n === 0 || Math.hypot(v.x - s.buf[j], v.y - s.buf[j + 1], v.z - s.buf[j + 2]) > gap) { if (s.n >= max - 1) { s.buf.copyWithin(0, 60 * 3); s.n -= 60; } s.buf.set([v.x, v.y, v.z], s.n * 3); s.n++; }
    l.p.set(s.buf.subarray(0, s.n * 3)); l.p.set([v.x, v.y, v.z], s.n * 3); for (let i = 0; i <= s.n; i++) l.c[4 * i + 3] = ((i + 1) / (s.n + 1)) ** 1.3; return s.n + 1;
  }} />;
}

const UP = new THREE.Vector3(0, 1, 0);
/** Vector arrow. get() writes origin and vector (scene units); hidden when negligible. Length is linear in the quantity. */
export function Arrow({ get, color, width = 0.045, max = 6 }: { get: (o: THREE.Vector3, d: THREE.Vector3) => void; color: string; width?: number; max?: number }) {
  const g = useRef<THREE.Group>(null!), shaft = useRef<THREE.Mesh>(null!), head = useRef<THREE.Mesh>(null!), o = useMemo(() => new THREE.Vector3(), []), d = useMemo(() => new THREE.Vector3(), []);
  useFrame(() => { get(o, d); let L = d.length(); const ok = L > 0.03 && isFinite(L); g.current.visible = ok; if (!ok) return; d.divideScalar(L); L = Math.min(L, max); g.current.position.copy(o); g.current.quaternion.setFromUnitVectors(UP, d); const h = Math.min(0.32, L * 0.5), s = Math.min(1, h / 0.32); shaft.current.scale.set(1, L - h, 1); shaft.current.position.y = (L - h) / 2; head.current.position.y = L - h / 2; head.current.scale.set(s, h / 0.32, s); });
  return <group ref={g} renderOrder={3}><mesh ref={shaft}><cylinderGeometry args={[width, width, 1, 10]} /><meshBasicMaterial color={color} depthTest={false} transparent /></mesh><mesh ref={head}><coneGeometry args={[width * 2.7, 0.32, 14]} /><meshBasicMaterial color={color} depthTest={false} transparent /></mesh></group>;
}

/** Extruded profile: a landscape whose height is a sampled function. Used for potentials and probability densities. */
export function Extrude({ n, depth, z = 0, opacity = 0.55, fill, edge = true, add = false }: { n: number; depth: number; z?: number; opacity?: number; edge?: boolean; add?: boolean; fill: (x: Float32Array, h: Float32Array, c: Float32Array) => void }) {
  const q = useMemo(() => {
    const geo = new THREE.BufferGeometry(), pos = new Float32Array(n * 12), col = new Float32Array(n * 16), idx: number[] = [];
    for (let i = 0; i < n - 1; i++) { const a = i * 4, b = a + 4; for (const [u, w] of [[0, 1], [1, 2], [2, 3]]) idx.push(a + u, b + u, a + w, a + w, b + u, b + w); }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage)); geo.setAttribute('color', new THREE.BufferAttribute(col, 4).setUsage(THREE.DynamicDrawUsage)); geo.setIndex(idx); return { geo, pos, col, x: new Float32Array(n), h: new Float32Array(n), c: new Float32Array(n * 3) };
  }, [n]);
  useEffect(() => () => q.geo.dispose(), [q]);
  useFrame(() => { fill(q.x, q.h, q.c); const { pos, col, x, h, c } = q; for (let i = 0; i < n; i++) { const f = z + depth / 2, b = z - depth / 2; pos.set([x[i], 0, f, x[i], h[i], f, x[i], h[i], b, x[i], 0, b], i * 12); const r = c[3 * i], g = c[3 * i + 1], e = c[3 * i + 2]; const u = Math.min(1, 0.06 + Math.abs(h[i]) * 3); col.set([r, g, e, 0.1 * u, r * 0.8, g * 0.8, e * 0.8, u, r * 0.5, g * 0.5, e * 0.5, 0.75 * u, r, g, e, 0.04], i * 16); } q.geo.attributes.position.needsUpdate = true; q.geo.attributes.color.needsUpdate = true; });
  return <group><mesh geometry={q.geo} frustumCulled={false}><meshBasicMaterial vertexColors transparent opacity={opacity} side={THREE.DoubleSide} depthWrite={false} blending={add ? THREE.AdditiveBlending : THREE.NormalBlending} /></mesh>{edge && <Curve max={n} width={2.2} fill={(l) => { for (let i = 0; i < n; i++) { l.p[3 * i] = q.x[i]; l.p[3 * i + 1] = q.h[i]; l.p[3 * i + 2] = z + depth / 2; l.c[4 * i] = q.c[3 * i]; l.c[4 * i + 1] = q.c[3 * i + 1]; l.c[4 * i + 2] = q.c[3 * i + 2]; l.c[4 * i + 3] = Math.min(1, 0.25 + Math.abs(q.h[i]) * 3); } return n; }} />}</group>;
}
