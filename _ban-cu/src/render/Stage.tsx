import { Component, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Html, OrbitControls, PerformanceMonitor } from '@react-three/drei';
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import type { Runner } from '../core/runner';
import type { Experiment } from '../core/types';
import { useStore } from '../core/store';
import { SceneContext } from './context';
import { C } from './theme';

const Clock = ({ runner }: { runner: Runner }) => { useFrame((_, d) => runner.advance(d), -10); return null; };

/** Centres the scene in the part of the window not covered by panels: the full canvas is a window onto a larger view. */
function Framing({ runner, def, free }: { runner: Runner; def: Experiment; free: { l: number; t: number; w: number; h: number } | null }) {
  const cam = useThree((s) => s.camera) as THREE.PerspectiveCamera, size = useThree((s) => s.size), cur = useRef<number[] | null>(null);
  useFrame((_, dt) => {
    const f = free && free.w > 40 && free.h > 40 ? free : { l: 0, t: 0, w: size.width, h: size.height }, to = [f.l, f.t, f.w, f.h];
    if (!cur.current) cur.current = to; else cur.current = cur.current.map((a, i) => a + (to[i] - a) * Math.min(1, dt * 9)); const [l, t, w, h] = cur.current, asp = w / h, base = Math.tan((21 * Math.PI) / 180);
    cam.fov = (2 * Math.atan(asp < 1.45 ? (base * 1.45) / asp : base) * 180) / Math.PI; cam.aspect = asp; cam.setViewOffset(w, h, -l, -t, size.width, size.height);
  }, -20);
  useEffect(() => { runner.camera = cam; cam.position.set(...def.camera.pos); cam.lookAt(...(def.camera.target ?? [0, 0, 0])); }, [def.id]);
  return <OrbitControls key={def.id} makeDefault target={def.camera.target ?? [0, 0, 0]} enableDamping dampingFactor={0.09} minDistance={2} maxDistance={70} />;
}
function Bloom() {
  const { gl, scene, camera, size } = useThree();
  const q = useMemo(() => { const rt = new THREE.WebGLRenderTarget(8, 8, { type: THREE.HalfFloatType, samples: 4 }), c = new EffectComposer(gl, rt), b = new UnrealBloomPass(new THREE.Vector2(8, 8), 0.3, 0.6, 0.5); c.addPass(new RenderPass(scene, camera)); c.addPass(b); c.addPass(new OutputPass()); return { c, b, rt }; }, [gl, scene, camera]);
  useEffect(() => { q.c.setPixelRatio(gl.getPixelRatio()); q.c.setSize(size.width, size.height); }, [q, size, gl.getPixelRatio()]);
  useEffect(() => () => { q.b.dispose(); q.c.dispose(); q.rt.dispose(); }, [q]);
  useFrame(() => q.c.render(), 1); return null;
}
/** Metric grid with brighter lines every five units. */
export function Grid({ y = 0, size = 40, cell = 1 }: { y?: number; size?: number; cell?: number }) {
  const m = useMemo(() => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { c: { value: cell }, s: { value: size } }, vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform float c,s;varying vec3 p;float g(vec2 q,float w){vec2 f=abs(fract(q-.5)-.5)/fwidth(q);return 1.-min(min(f.x,f.y)/w,1.);}void main(){vec2 q=p.xy/c;float a=g(q,1.)*.1+g(q/5.,1.2)*.2;a*=1.-smoothstep(s*.18,s*.5,length(p.xy));gl_FragColor=vec4(.18,.36,.78,a);\n#include <colorspace_fragment>\n}' }), [cell, size]);
  return <mesh rotation-x={-Math.PI / 2} position-y={y} material={m} renderOrder={-1}><planeGeometry args={[size, size]} /></mesh>;
}
export const Tag = ({ at, children, color = C.white }: { at: [number, number, number]; children: ReactNode; color?: string }) => <Html position={at} center zIndexRange={[4, 0]} style={{ pointerEvents: 'none' }}><span className="tag3d" style={{ color }}>{children}</span></Html>;

class Boundary extends Component<{ children: ReactNode; fallback: ReactNode }, { bad: boolean }> { state = { bad: false }; static getDerivedStateFromError() { return { bad: true }; } componentDidCatch(e: unknown) { console.error(e); } render() { return this.state.bad ? this.props.fallback : this.props.children; } }

export function Stage({ runner, def, layers, view, free, set, noGL }: { runner: Runner; def: Experiment; layers: Record<string, boolean>; view: string; free: any; set?: (k: string, v: any) => void; noGL: string }) {
  const quality = useStore((s) => s.quality), auto = useStore((s) => s.tier), tier = quality === 'high' ? 2 : quality === 'low' ? 0 : auto, [lost, setLost] = useState(false);
  const ctx = useMemo(() => ({ runner, layers, view, tier, set }), [runner, layers, view, tier, set]); const Scene = def.Scene, sim = runner.sim;
  const msg = <div className="absolute inset-0 grid place-items-center p-10 text-center"><span className="max-w-sm">{noGL}</span></div>;
  return <Boundary fallback={msg}>{lost ? msg : <Canvas flat dpr={Math.min(devicePixelRatio, tier === 2 ? 2 : tier === 1 ? 1.25 : 1)} camera={{ position: def.camera.pos, near: 0.05, far: 400, manual: true } as any} gl={{ antialias: tier < 2, powerPreference: 'high-performance' }} onCreated={({ gl }) => gl.domElement.addEventListener('webglcontextlost', () => setLost(true))}>
    <color attach="background" args={[C.bg]} />
    <PerformanceMonitor bounds={() => [38, 58]} flipflops={2} onDecline={() => { const s = useStore.getState(); if (s.quality === 'auto' && s.tier > 0) s.set({ tier: s.tier - 1 }); }} />
    <ambientLight intensity={0.55} /><directionalLight position={[6, 10, 7]} intensity={2.2} color="#dbe8ff" /><pointLight position={[-9, 5, -7]} intensity={140} color="#4d86ff" /><pointLight position={[9, 3, -9]} intensity={90} color="#a27bff" />
    <SceneContext.Provider value={ctx}><Clock runner={runner} /><Framing runner={runner} def={def} free={free} />{sim && runner.def === def && <Scene key={def.id} sim={sim} />}</SceneContext.Provider>
    {tier === 2 && <Bloom />}
  </Canvas>}</Boundary>;
}
