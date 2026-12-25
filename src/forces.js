// Tám tình huống của định luật II Newton. Mỗi bài gồm tài liệu thí nghiệm, đại lượng đọc từ mô phỏng và giá trị tính bằng công thức.
import { F, liftAt, pullAt, rampFrame } from './physics.js';
import { fo, ou } from './samples.js';
const R = Math.PI / 180,
  G = 9.81,
  L3 = (d, k) => Math.hypot(d[k], d[k + 1], d[k + 2]);
const block = (id, name, p, size, m, o = {}) => ({
  id,
  type: 'block',
  name,
  p,
  size,
  m,
  mat: 'wood',
  e: 0,
  mu: 0,
  v0: 0,
  dirv: 0,
  rot: 0,
  color: 2,
  ...o,
});
const wall = (id, name, p, size) => ({ id, type: 'wall', name, p, size, rot: 0 });
const doc = (title, formula, hint, objects, links, graph, q, vec, focus, out) => ({
  focus: fo(focus),
  out: ou(out),
  title,
  formula,
  hint,
  env: { g: G, air: false, noise: false },
  objects,
  links,
  view: { graph, q, vec, strobe: false },
});
const fr = (a, b) => `<span class="fr"><span>${a}</span><span>${b}</span></span>`,
  i = (s) => `<i>${s}</i>`,
  sb = (a, b) => `<i>${a}</i><sub>${b}</sub>`;
const at = (w, d, id) => w.bodies.findIndex((b) => b.id === id) * F.size,
  O = (w, id) => w.doc.objects.find((o) => o.id === id);

export const FORCES = [
  {
    t: 'Đứng yên',
    sym: 'N',
    u: 'N',
    dur: 1.5,
    off: { a: 0.13 },
    k: 0.55,
    box: [[0.03, 0.14, 0], 0.3, 0.2],
    f: `${i('N')} = (${sb('m', 1)} + ${sb('m', 2)})${i('g')}, ${i('a')} = 0`,
    s: ['a', 'm', 'Khối trên', 'kg', 0.2, 3, 0.1],
    doc: () =>
      doc(
        'Đứng yên',
        'N = (m₁ + m₂)g',
        'Thả khối trên từ cao hơn. Phản lực lúc đã nằm yên có đổi không?',
        [
          block('b', 'Khối dưới', [0, 0.06, 0], [0.2, 0.12, 0.14], 2, { tag: 'm₁', mu: 0.4 }),
          block('a', 'Khối trên', [0, 0.27, 0], [0.15, 0.045, 0.12], 1, { color: 1, mu: 0.4, tag: 'm₂' }),
        ],
        [],
        'b',
        'N',
        ['P', 'N'],
        [
          ['a', 'm', 'Khối lượng m₂'],
          ['b', 'm', 'Khối lượng m₁'],
        ],
        [['N:b', 'Phản lực']],
      ),
    read: (w, d) => L3(d, at(w, d, 'b') + F.N),
    calc: (w, d) => (O(w, 'b').m + (d[at(w, d, 'a') + 1] < 0.144 ? O(w, 'a').m : 0)) * G,
  },
  {
    t: 'Sàn nhám',
    sym: 'a',
    u: 'm/s²',
    dur: 2.35,
    k: 0.42,
    box: [[0.02, 0.14, 0], 0.56, 0.2],
    f: `${i('F')} − ${sb('μ', '')}${i('N')} = ${i('ma')}`,
    s: ['b', 'mu', 'Ma sát μ', '', 0.1, 0.55, 0.01],
    end: (w, d) => d[at(w, d, 'b')] > 0.5,
    doc: () =>
      doc(
        'Sàn nhám',
        'F − μN = ma',
        'Lực kéo tăng dần từ 0. Nhìn gia tốc để biết lúc nào khối bắt đầu trượt.',
        [block('b', 'Khối hộp', [-0.4, 0.09, 0], [0.24, 0.18, 0.18], 1, { mu: 0.3, F: 6, Fd: 0, F0: 0, Ft: 2.3 })],
        [],
        'b',
        'a',
        ['P', 'N', 'f', 'K'],
        [
          ['b', 'mu', 'Hệ số ma sát'],
          ['b', 'F', 'Lực kéo lớn nhất'],
          ['b', 'm', 'Khối lượng'],
        ],
        [
          ['a:b', 'Gia tốc'],
          ['f:b', 'Lực ma sát'],
        ],
      ),
    read: (w, d) => L3(d, at(w, d, 'b') + F.a),
    calc: (w, d, t) => {
      const o = O(w, 'b');
      return Math.max(0, pullAt(o, t) - o.mu * o.m * G) / o.m;
    },
  },
  {
    t: 'Mặt nghiêng nhẵn',
    sym: 'v',
    u: 'm/s',
    dur: 2,
    box: [[0.02, 0.24, 0], 0.5, 0.3],
    f: `${i('a')} = ${i('g')} sin ${i('θ')}, ${i('N')} = ${i('mg')} cos ${i('θ')}`,
    s: ['r', 'angle', 'Góc θ', '°', 10, 45, 1],
    doc: () => {
      const r = { id: 'r', type: 'ramp', name: 'Mặt nghiêng', p: [-0.45, 0, 0], angle: 30, len: 1.05, width: 0.12, dir: 1 },
        f = rampFrame(r);
      return doc(
        'Mặt nghiêng nhẵn',
        'a = g sin θ',
        'Đổi khối lượng khối hộp. Gia tốc có thay đổi không?',
        [
          r,
          block(
            'b',
            'Khối hộp',
            [0, 1, 2].map((k) => r.p[k] + f.u[k] * 0.9 + f.n[k] * 0.05),
            [0.14, 0.1, 0.1],
            1,
            { rot: 30 },
          ),
        ],
        [],
        'b',
        'v',
        ['P', 'N', 'v'],
        [
          ['r', 'angle', 'Góc nghiêng'],
          ['b', 'm', 'Khối lượng'],
        ],
        [
          ['a:b', 'Gia tốc'],
          ['v:b', 'Tốc độ'],
        ],
      );
    },
    end: (w, d) => {
      const r = O(w, 'r'),
        k = at(w, d, 'b');
      return Math.hypot(d[k] - r.p[0], d[k + 1]) < 0.13;
    },
    read: (w, d) => L3(d, at(w, d, 'b') + F.v),
    calc: (w, d, t) => G * Math.sin(O(w, 'r').angle * R) * t,
  },
  {
    t: 'Kéo chếch góc',
    sym: 'N',
    u: 'N',
    dur: 1.15,
    k: 0.55,
    box: [[0.03, 0.17, 0], 0.56, 0.2],
    f: `${i('N')} = ${i('mg')} − ${i('F')} sin ${i('θ')}, ${i('F')} cos ${i('θ')} = ${i('ma')}`,
    s: ['b', 'Fd', 'Góc θ', '°', 0, 75, 1],
    doc: () =>
      doc(
        'Kéo chếch góc',
        'N = mg − F sin θ',
        'Tăng góc kéo. Khi nào khối bị nhấc khỏi bàn?',
        [block('b', 'Khối hộp', [-0.38, 0.09, 0], [0.24, 0.18, 0.18], 2, { F: 9, Fd: 35, F0: 0, Ft: 1 })],
        [],
        'b',
        'N',
        ['P', 'N', 'K'],
        [
          ['b', 'Fd', 'Góc kéo'],
          ['b', 'F', 'Lực kéo'],
          ['b', 'm', 'Khối lượng'],
        ],
        [
          ['N:b', 'Phản lực'],
          ['a:b', 'Gia tốc'],
        ],
      ),
    read: (w, d) => L3(d, at(w, d, 'b') + F.N),
    calc: (w, d, t) => {
      const o = O(w, 'b');
      return o.m * G - pullAt(o, t) * Math.sin(o.Fd * R);
    },
  },
  {
    t: 'Hai khối, một dây',
    sym: 'T',
    u: 'N',
    dur: 0.72,
    k: 0.6,
    box: [[0.03, 0.12, 0], 0.62, 0.2],
    f: `${i('a')} = ${fr(i('F'), `${sb('m', 1)} + ${sb('m', 2)}`)}, ${i('T')} = ${sb('m', 1)}${i('a')}`,
    s: ['b', 'F', 'Lực kéo F', 'N', 2, 12, 0.1],
    doc: () =>
      doc(
        'Hai khối, một dây',
        'T = m₁F/(m₁ + m₂)',
        'Đổi chỗ hai khối lượng. Lực căng dây tăng hay giảm?',
        [
          block('a', 'Khối 1', [-0.48, 0.09, 0], [0.18, 0.18, 0.18], 1, { tag: 'm₁', color: 1 }),
          block('b', 'Khối 2', [-0.1, 0.09, 0], [0.24, 0.18, 0.18], 2, { tag: 'm₂', F: 9, Fd: 0 }),
        ],
        [{ id: 'l', type: 'string', name: 'Dây', a: 'a', b: 'b', len: 0.38 }],
        'a',
        'T',
        ['T', 'K'],
        [
          ['b', 'F', 'Lực kéo'],
          ['a', 'm', 'Khối lượng m₁'],
          ['b', 'm', 'Khối lượng m₂'],
        ],
        [
          ['T:l', 'Lực căng dây'],
          ['a:b', 'Gia tốc'],
        ],
      ),
    read: (w, d) => d[w.bodies.length * F.size],
    calc: (w) => (O(w, 'a').m * O(w, 'b').F) / (O(w, 'a').m + O(w, 'b').m),
  },
  {
    t: 'Máy Atwood',
    sym: 'v',
    u: 'm/s',
    dur: 2,
    box: [[0, 0.35, 0], 0.3, 0.36],
    f: `${i('a')} = ${fr(`(${sb('m', 2)} − ${sb('m', 1)})${i('g')}`, `${sb('m', 1)} + ${sb('m', 2)}`)}`,
    s: ['b', 'm', 'Khối m₂', 'kg', 0.4, 2, 0.01],
    doc: () =>
      doc(
        'Máy Atwood',
        'a = (m₂ − m₁)g/(m₁ + m₂)',
        'Cho hai khối bằng nhau rồi chạy. Điều gì xảy ra?',
        [
          { id: 'p', type: 'pulley', name: 'Ròng rọc', p: [0, 0.62, 0], r: 0.075 },
          block('a', 'Khối 1', [-0.075, 0.06, 0], [0.1, 0.1, 0.1], 0.4, { tag: 'm₁', color: 1 }),
          block('b', 'Khối 2', [0.075, 0.42, 0], [0.1, 0.1, 0.1], 0.6, { tag: 'm₂' }),
        ],
        [{ id: 'l', type: 'string', name: 'Dây vắt', a: 'a', b: 'b', via: 'p', len: 0.56 + 0.2 + 0.075 * Math.PI }],
        'b',
        'v',
        ['P', 'T'],
        [
          ['a', 'm', 'Khối lượng m₁'],
          ['b', 'm', 'Khối lượng m₂'],
        ],
        [
          ['a:b', 'Gia tốc'],
          ['T:l', 'Lực căng dây'],
        ],
      ),
    end: (w, d) => d[at(w, d, 'b') + 1] < 0.056 || d[at(w, d, 'a') + 1] > 0.5,
    read: (w, d) => L3(d, at(w, d, 'b') + F.v),
    calc: (w, d, t) => {
      const a = O(w, 'a').m,
        b = O(w, 'b').m;
      return (((b - a) * G) / (a + b)) * t;
    },
  },
  {
    t: 'Thang máy',
    sym: 'N',
    u: 'N',
    dur: 4.9,
    box: [[0, 0.46, 0], 0.3, 0.5],
    f: `${i('N')} = ${i('m')}(${i('g')} + ${i('a')})`,
    s: ['e', 'acc', 'Gia tốc a', 'm/s²', 0.5, 8, 0.1],
    doc: () =>
      doc(
        'Thang máy',
        'N = m(g + a)',
        'Tăng gia tốc thang lên gần g. Lúc thang bắt đầu đi xuống, phản lực còn bao nhiêu?',
        [
          { id: 'e', type: 'lift', name: 'Thang máy', p: [0, 0.04, 0], acc: 2, H: 0.48, size: [0.26, 0.02, 0.2] },
          block('b', 'Người gỗ', [0, 0.15, 0], [0.1, 0.22, 0.08], 1, { look: 'person', mu: 0.5 }),
        ],
        [],
        'b',
        'N',
        ['P', 'N'],
        [
          ['e', 'acc', 'Gia tốc thang'],
          ['b', 'm', 'Khối lượng'],
        ],
        [['N:b', 'Phản lực']],
      ),
    read: (w, d) => L3(d, at(w, d, 'b') + F.N),
    calc: (w, d, t) => O(w, 'b').m * (G + liftAt(O(w, 'e'), Math.max(0, t - 0.004)).a),
  },
  {
    t: 'Khối ép vào tường',
    sym: 'fms',
    u: 'N',
    dur: 3,
    box: [[-0.05, 0.31, 0], 0.34, 0.33],
    k: 0.85,
    push: 1,
    f: `${i('N')} = ${i('F')}, ${sb('f', 'ms')} = ${i('mg')} ≤ ${i('μF')}`,
    s: ['b', 'mu', 'Ma sát μ', '', 0.3, 0.9, 0.01],
    doc: () =>
      doc(
        'Khối ép vào tường',
        'mg ≤ μF',
        'Lực ép F giảm dần. Đọc giá trị lực đúng lúc khối bắt đầu trượt xuống.',
        [
          wall('w', 'Tường', [0.15, 0.32, 0], [0.06, 0.64, 0.24]),
          block('b', 'Khối hộp', [0.05, 0.44, 0], [0.14, 0.14, 0.13], 1, { mu: 0.5, F: 8, Fd: 0, F0: 36, Ft: 2.4 }),
        ],
        [],
        'b',
        'f',
        ['P', 'N', 'f', 'K'],
        [
          ['b', 'mu', 'Hệ số ma sát'],
          ['b', 'm', 'Khối lượng'],
          ['b', 'F0', 'Lực ép lúc đầu'],
        ],
        [
          ['f:b', 'Lực ma sát'],
          ['N:b', 'Phản lực'],
        ],
      ),
    end: (w, d) => d[at(w, d, 'b') + 1] < 0.075,
    read: (w, d) => L3(d, at(w, d, 'b') + F.f),
    calc: (w, d, t) => {
      const o = O(w, 'b');
      return Math.min(o.m * G, o.mu * pullAt(o, t));
    },
  },
];
