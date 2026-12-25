import { createContext, useContext, useMemo, useRef } from 'react';
import { useThree, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import type { Runner } from '../core/runner';

export interface SceneCtx { runner: Runner; layers: Record<string, boolean>; view: string; tier: number; set?: (k: string, v: any) => void }
export const SceneContext = createContext<SceneCtx>(null as any);
export const useScene = () => useContext(SceneContext);

/** Pointer drag projected on a plane. Suspends orbiting while active. */
export function useDrag(normal: [number, number, number] | 'camera', on: { start?: (p: THREE.Vector3, e: ThreeEvent<PointerEvent>) => void; move: (p: THREE.Vector3) => void; end?: () => void }) {
  const { controls, camera, gl } = useThree(), act = useRef(false), plane = useMemo(() => new THREE.Plane(), []), hit = useMemo(() => new THREE.Vector3(), []), cb = useRef(on); cb.current = on;
  return useMemo(() => {
    const at = (e: ThreeEvent<PointerEvent>) => e.ray.intersectPlane(plane, hit), stop = (e: ThreeEvent<PointerEvent>) => { if (!act.current) return; act.current = false; (e.target as any)?.releasePointerCapture?.(e.pointerId); if (controls) (controls as any).enabled = true; gl.domElement.style.cursor = ''; cb.current.end?.(); };
    return {
      onPointerDown: (e: ThreeEvent<PointerEvent>) => { e.stopPropagation(); act.current = true; (e.target as any).setPointerCapture(e.pointerId); if (controls) (controls as any).enabled = false; const n = normal === 'camera' ? camera.getWorldDirection(new THREE.Vector3()) : new THREE.Vector3(...normal); plane.setFromNormalAndCoplanarPoint(n, e.point); gl.domElement.style.cursor = 'grabbing'; const p = at(e); if (p) cb.current.start?.(p, e); },
      onPointerMove: (e: ThreeEvent<PointerEvent>) => { if (!act.current) return; e.stopPropagation(); const p = at(e); if (p) cb.current.move(p); },
      onPointerUp: stop, onPointerCancel: stop,
      onPointerOver: () => { if (!act.current) gl.domElement.style.cursor = 'grab'; }, onPointerOut: () => { if (!act.current) gl.domElement.style.cursor = ''; },
    };
  }, [controls, camera, gl]);
}
