import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { NBody } from '../engine/classical/nbody';
import { Arrow, Trail } from '../render/lines';
import { Grid, Tag } from '../render/Stage';
import { useDrag, useScene } from '../render/context';
import { F } from '../render/theme';
import { useVersion } from './_kit';

/** Rubber-sheet picture of the potential: height = -k * sum(m_i / sqrt(r^2 + s^2)), evaluated on the GPU from live positions. */
function Well({ sim, S }: { sim: NBody; S: number }) {
  const { tier } = useScene(), m = useMemo(() => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { b: { value: Array.from({ length: 12 }, () => new THREE.Vector4()) }, s: { value: 0.9 } },
    vertexShader: 'uniform vec4 b[12];uniform float s;varying vec2 q;varying float h;void main(){q=position.xy;vec2 w=vec2(position.x,-position.y);h=0.;for(int i=0;i<12;i++){vec2 d=w-b[i].xy;h-=b[i].z/sqrt(dot(d,d)+s*s);}h=max(h*3.4,-6.);gl_Position=projectionMatrix*modelViewMatrix*vec4(position.xy,h,1.);}',
    fragmentShader: 'varying vec2 q;varying float h;void main(){vec2 f=abs(fract(q-.5)-.5)/fwidth(q);float g=1.-min(min(f.x,f.y),1.);float u=clamp(-h/4.5,0.,1.);vec3 c=mix(vec3(.10,.26,.75),mix(vec3(.45,.3,1.),vec3(1.,.5,.2),smoothstep(.45,1.,u)),smoothstep(0.,.5,u));float e=1.-smoothstep(9.,15.,length(q));gl_FragColor=vec4(c,(g*.42+.03+u*.08)*e);\n#include <colorspace_fragment>\n}' }), []);
  useFrame(() => { const u = m.uniforms.b.value as THREE.Vector4[]; for (let i = 0; i < 12; i++) { const q = sim.bodies[i]; if (q) u[i].set(q.x * S, q.z * S, q.m, 0); else u[i].set(0, 0, 0, 0); } });
  return <mesh material={m} rotation-x={-Math.PI / 2} position-y={-0.35} renderOrder={-1}><planeGeometry args={[30, 30, tier ? 180 : 90, tier ? 180 : 90]} /></mesh>;
}
function Planet({ sim, i, S, star }: { sim: NBody; i: number; S: number; star: boolean }) {
  const g = useRef<THREE.Group>(null!), b0 = sim.bodies[i], run = useRef(true), { runner } = useScene();
  const put = (p: THREE.Vector3) => { const b = sim.bodies[i]; b.x = p.x / S; b.z = p.z / S; }, drag = useDrag([0, 1, 0], { start: () => { sim.sel = i; run.current = runner.playing; runner.playing = false; }, move: put, end: () => { sim.rebase(); runner.epoch++; if (run.current) runner.play(true); } });
  useFrame(() => { const b = sim.bodies[i]; if (b) g.current.position.set(b.x * S, b.y * S, b.z * S); });
  return <group ref={g}><mesh {...drag}><sphereGeometry args={[b0.r, 32, 24]} />{star ? <meshBasicMaterial color={b0.color} /> : <meshStandardMaterial color={b0.color} roughness={0.6} emissive={b0.color} emissiveIntensity={0.25} />}</mesh>{star && <pointLight intensity={60} color={b0.color} distance={30} />}<mesh {...drag}><sphereGeometry args={[Math.max(0.42, b0.r * 1.4), 12, 10]} /><meshBasicMaterial transparent opacity={0} depthWrite={false} /></mesh>{b0.name && <Tag at={[0, b0.r + 0.3, 0]} color={b0.color}>{b0.name}</Tag>}</group>;
}
export function GravityScene({ sim, S, vs = 0.16, as = 0.02, stars }: { sim: NBody; S: number; vs?: number; as?: number; stars?: (i: number) => boolean }) {
  const v = useVersion(sim), { layers } = useScene();
  return <group>
    {layers.grid && <Grid y={-0.36} size={44} />}{layers.field && <Well sim={sim} S={S} />}
    {sim.bodies.map((b, i) => <group key={v + ':' + i}>
      <Planet sim={sim} i={i} S={S} star={stars ? stars(i) : b.m > 0.05} />
      {layers.trail && <Trail color={b.color} max={1600} width={2.2} gap={0.05} get={(o) => { const q = sim.bodies[i]; if (q) o.set(q.x * S, q.y * S, q.z * S); }} />}
      {layers.vel && <Arrow color={F.vel} width={0.035} get={(o, d) => { const q = sim.bodies[i]; if (!q) return; o.set(q.x * S, q.y * S, q.z * S); d.set(q.vx, q.vy, q.vz).multiplyScalar(vs); }} />}
      {layers.force && <Arrow color={F.grav} width={0.035} max={4} get={(o, d) => { const q = sim.bodies[i]; if (!q) return; o.set(q.x * S, q.y * S, q.z * S); d.set(sim.acc[3 * i], sim.acc[3 * i + 1], sim.acc[3 * i + 2]).multiplyScalar(as); }} />}
      {sim.twin && layers.twin && <Trail color="#8ea2cc" max={1600} width={1.3} gap={0.05} opacity={0.6} get={(o) => { const q = sim.twin!.bodies[i]; if (q) o.set(q.x * S, q.y * S, q.z * S); }} />}
    </group>)}
  </group>;
}
export const GLAYERS = [{ key: 'force', label: ['Gia tốc hấp dẫn', 'Gravitational acceleration'] as [string, string], color: F.grav, def: true }, { key: 'vel', label: ['Vận tốc', 'Velocity'] as [string, string], color: F.vel, def: true }, { key: 'trail', label: ['Quỹ đạo', 'Path'] as [string, string], def: true }, { key: 'field', label: ['Trường thế', 'Potential field'] as [string, string], color: '#7a6bff', def: true }, { key: 'grid', label: ['Lưới', 'Grid'] as [string, string], def: false }];
