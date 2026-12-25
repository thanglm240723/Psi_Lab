import * as THREE from 'three';
export const C = { bg: '#050a18', cyan: '#46dcff', blue: '#4d86ff', violet: '#a27bff', orange: '#ff9f45', red: '#ff5f73', yellow: '#ffd75e', white: '#eef4ff', mute: '#6d83ad', green: '#5ff0b8' };
/** Force colours are the same in every classical experiment. */
export const F = { grav: C.violet, normal: C.blue, fric: C.red, app: C.yellow, net: C.white, vel: C.cyan, acc: C.orange };
export const BALLS = [C.cyan, C.orange, C.violet, C.yellow, C.blue, C.red, C.green, '#c9d6f2'];
const stops = [new THREE.Color('#2fd8ff'), new THREE.Color('#3f63ff'), new THREE.Color('#c05cff'), new THREE.Color('#ff9a3d')];
/** Cyclic palette: phase 0 cyan, 90 deg blue, 180 deg violet, 270 deg orange. */
export function phaseColor(ph: number, out: Float32Array | number[], o = 0, gain = 1) { let u = (ph / (2 * Math.PI)) % 1; if (u < 0) u++; u *= 4; const i = Math.floor(u) % 4, f = u - Math.floor(u), a = stops[i], b = stops[(i + 1) % 4]; out[o] = (a.r + (b.r - a.r) * f) * gain; out[o + 1] = (a.g + (b.g - a.g) * f) * gain; out[o + 2] = (a.b + (b.b - a.b) * f) * gain; }
const v = (c: THREE.Color) => `vec3(${c.r.toFixed(4)},${c.g.toFixed(4)},${c.b.toFixed(4)})`;
export const GLSL_PHASE = `vec3 phaseCol(float p){float u=fract(p/6.2831853)*4.;float f=fract(u);vec3 a=${v(stops[0])},b=${v(stops[1])},c=${v(stops[2])},d=${v(stops[3])};return u<1.?mix(a,b,f):u<2.?mix(b,c,f):u<3.?mix(c,d,f):mix(d,a,f);}`;
