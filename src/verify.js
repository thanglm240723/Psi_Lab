// Mười bài kiểm chứng: chạy lõi mô phỏng rồi so với nghiệm giải tích.
import { World, H } from './physics.js';
const g = 9.81,
  R = Math.PI / 180;
const ball = (id, p, o = {}) => ({ id, type: 'ball', p, r: 0.02, m: 0.1, e: 1, mu: 0.3, ...o });
const box = (id, p, o = {}) => ({ id, type: 'block', p, size: [0.1, 0.1, 0.1], m: 0.5, e: 0.2, mu: 0.3, ...o });
const cart = (id, p, o = {}) => ({ id, type: 'cart', p, size: [0.16, 0.06, 0.08], m: 0.2, e: 1, mu: 0, ...o });
const hook = (id, p) => ({ id, type: 'hook', p });
const D = (objects, links = [], env = {}) => ({ objects, links, env: { g, ...env } });
const run = (d, t, each) => {
  const w = new World(d),
    n = Math.round(t / H);
  for (let i = 0; i < n; i++) {
    w.step();
    if (each) each(w);
  }
  return w;
};
const agm = (a, b) => {
  for (let i = 0; i < 40; i++) [a, b] = [(a + b) / 2, Math.sqrt(a * b)];
  return a;
};
function period(d, id, ax, n = 3) {
  let last = null,
    c = [];
  const w = new World(d);
  const m = w.map[id],
    x0 = d.mid;
  for (let i = 0; i < 40 / H && c.length < 2 * n + 1; i++) {
    const p = m.x[ax];
    w.step();
    const q = m.x[ax];
    if ((p - x0) * (q - x0) <= 0 && p !== q) c.push(w.t - H + (H * (x0 - p)) / (q - p));
  }
  return (c[2 * n] - c[0]) / n;
}
const pend = (a) => ({
  ...D(
    [hook('h', [0, 1, 0]), ball('b', [0.8 * Math.sin(a * R), 1 - 0.8 * Math.cos(a * R), 0])],
    [{ id: 'l', type: 'string', a: 'h', b: 'b', len: 0.8 }],
  ),
  mid: 0,
});
const onRamp = (th, s, r) => {
  const u = [Math.cos(th), Math.sin(th)],
    n = [-Math.sin(th), Math.cos(th)];
  return [-0.6 + u[0] * s + n[0] * r, u[1] * s + n[1] * r, 0];
};
const ramp = (deg) => ({ id: 'r', type: 'ramp', p: [-0.6, 0, 0], angle: deg, len: 1.4, width: 0.2, dir: 1 });
const slide = (deg, o, t) => {
  const th = deg * R,
    r = o.type === 'ball' ? o.r : o.size[1] / 2,
    p = onRamp(th, 1.2, r);
  const w = run(D([ramp(deg), { ...o, p, rot: o.type === 'ball' ? 0 : deg }]), t);
  return (2 * Math.hypot(w.map[o.id].x[0] - p[0], w.map[o.id].x[1] - p[1])) / t ** 2;
};
export const CASES = [
  [
    'Rơi tự do 0,8 m',
    's',
    () => {
      const w = new World(D([ball('b', [0, 0.82, 0])]));
      let y;
      while (w.map.b.x[1] > 0.02) {
        y = w.map.b.x[1];
        w.step();
      }
      const q = w.map.b.x[1];
      return [w.t - (H * (0.02 - q)) / (y - q), Math.sqrt(1.6 / g)];
    },
  ],
  ['Con lắc, biên độ 5°', 's', () => [period(pend(5), 'b', 0), (2 * Math.PI * Math.sqrt(0.8 / g)) / agm(1, Math.cos(2.5 * R))]],
  ['Con lắc, biên độ 60°', 's', () => [period(pend(60), 'b', 0), (2 * Math.PI * Math.sqrt(0.8 / g)) / agm(1, Math.cos(30 * R))]],
  [
    'Con lắc lò xo treo dọc',
    's',
    () => [
      period(
        {
          ...D([hook('h', [0, 1, 0]), ball('b', [0, 0.45, 0], { m: 0.2 })], [{ id: 's', type: 'spring', a: 'h', b: 'b', len: 0.4, k: 20 }]),
          mid: 1 - 0.4 - (0.2 * g) / 20,
        },
        'b',
        1,
      ),
      2 * Math.PI * Math.sqrt(0.2 / 20),
    ],
  ],
  [
    'Trượt dốc 30°, μ = 0,2',
    'm/s²',
    () => [slide(30, box('b', 0, { mu: 0.2, size: [0.1, 0.06, 0.08] }), 0.5), g * (Math.sin(30 * R) - 0.2 * Math.cos(30 * R))],
  ],
  ['Bi lăn không trượt, dốc 20°', 'm/s²', () => [slide(20, ball('b', 0, { mu: 0.5 }), 0.6), (5 / 7) * g * Math.sin(20 * R)]],
  [
    'Máy Atwood 150 g và 100 g',
    'm/s²',
    () => {
      const w = run(
        D(
          [
            { id: 'p', type: 'pulley', p: [0, 0.9, 0], r: 0.04 },
            ball('a', [-0.04, 0.5, 0], { m: 0.15 }),
            ball('b', [0.04, 0.3, 0], { m: 0.1 }),
          ],
          [{ id: 'l', type: 'string', a: 'a', b: 'b', via: 'p', len: 0.4 + 0.6 + 0.04 * Math.PI }],
        ),
        0.5,
      );
      return [(2 * (0.5 - w.map.a.x[1])) / 0.25, (g * 0.05) / 0.25];
    },
  ],
  [
    'Va chạm đàn hồi 200 g và 400 g',
    'm/s',
    () => {
      const w = run(D([cart('a', [-0.5, 0.03, 0], { v0: 0.6 }), cart('b', [0, 0.03, 0], { m: 0.4 })]), 1.2);
      return [w.map.b.v[0], 0.4];
    },
  ],
  [
    'Va chạm mềm 200 g và 400 g',
    'm/s',
    () => {
      const w = run(D([cart('a', [-0.5, 0.03, 0], { v0: 0.6, e: 0 }), cart('b', [0, 0.03, 0], { m: 0.4 })]), 1.2);
      return [w.map.b.v[0], 0.2];
    },
  ],
  [
    'Độ nảy sau va chạm, e = 0,8',
    'm',
    () => {
      let y = 0,
        hit = false;
      run(D([ball('b', [0, 0.52, 0], { e: 0.8 })]), 0.75, (w) => {
        if (w.map.b.v[1] > 0) hit = true;
        if (hit) y = Math.max(y, w.map.b.x[1]);
      });
      return [y - 0.02, 0.32];
    },
  ],
];
export const verify = (i) => {
  const [name, unit, f] = CASES[i],
    [got, want] = f();
  return { name, unit, got, want, err: Math.abs(got / want - 1) };
};
