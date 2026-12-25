// Thư viện thí nghiệm mẫu. Mỗi thí nghiệm là một tài liệu JSON thuần, giống hệt thứ người dùng tạo ra.
const R = Math.PI / 180;
export const fo = (L) => L.map(([id, k, label, drag]) => ({ id, k, label, ...(drag ? { drag: true } : {}) })),
  ou = (L) => L.map(([key, label]) => ({ key, label }));
const ball = (id, name, p, o = {}) => ({
  id,
  type: 'ball',
  name,
  p,
  mat: 'steel',
  r: 0.025,
  m: 0.2,
  e: 0.9,
  mu: 0.3,
  v0: 0,
  dirv: 0,
  ...o,
});
const cart = (id, name, p, o = {}) => ({
  id,
  type: 'cart',
  name,
  p,
  size: [0.16, 0.06, 0.08],
  m: 0.2,
  e: 1,
  mu: 0,
  v0: 0,
  dirv: 0,
  rot: 0,
  color: 0,
  ...o,
});
const block = (id, name, p, o = {}) => ({
  id,
  type: 'block',
  name,
  p,
  mat: 'wood',
  size: [0.1, 0.06, 0.08],
  m: 0.3,
  e: 0.2,
  mu: 0.2,
  v0: 0,
  dirv: 0,
  rot: 0,
  ...o,
});
const hook = (id, p, name = 'Điểm treo') => ({ id, type: 'hook', name, p });
const link = (id, type, name, a, b, len, o = {}) => ({ id, type, name, a, b, len, ...o });
const env = (o = {}) => ({ g: 9.81, air: false, noise: false, ...o });
const up = (L, deg, top, x = 0) => [x + L * Math.sin(deg * R), top - L * Math.cos(deg * R), 0];
const on = (r, s, h) => {
  const a = r.angle * R;
  return [r.p[0] + Math.cos(a) * s - Math.sin(a) * h, r.p[1] + Math.sin(a) * s + Math.cos(a) * h, 0];
};
const ramp = (id, p, angle, len) => ({ id, type: 'ramp', name: 'Máng nghiêng', p, angle, len, width: 0.12, dir: 1 });

export const SAMPLES = [
  () => ({
    key: 'pendulum',
    focus: fo([
      ['l', 'len', 'Chiều dài dây'],
      ['b', 'ang', 'Góc lệch'],
      ['b', 'm', 'Khối lượng'],
      ['env', 'g', 'Trọng lực g'],
      ['env', 'rho', 'Khối lượng riêng không khí', 1],
      ['b', 'r', 'Bán kính quả nặng', 1],
      ['env', 'fr', 'Ma sát điểm treo', 1],
    ]),
    out: ou([
      ['body:b:T', 'Chu kì'],
      ['amp:b', 'Biên độ còn'],
      ['E:b', 'Cơ năng còn'],
    ]),
    title: 'Con lắc đơn',
    formula: 'T = 2π√(l/g)',
    env: env(),
    hint: 'Kéo quả nặng lệch góc khác rồi chạy lại. Chu kì có đổi không?',
    objects: [hook('h', [0, 1.05, 0]), ball('b', 'Quả nặng', up(0.8, -35, 1.05))],
    links: [link('l', 'string', 'Dây treo', 'h', 'b', 0.8)],
    view: { graph: 'b', q: 'x', vec: ['P', 'T', 'D'], strobe: false },
  }),
  () => {
    const r = ramp('r', [-0.75, 0, 0], 25, 1.4);
    return {
      key: 'incline',
      focus: fo([
        ['r', 'angle', 'Góc nghiêng'],
        ['b', 'mu', 'Hệ số ma sát'],
        ['b', 'm', 'Khối lượng'],
      ]),
      out: ou([
        ['a:b', 'Gia tốc'],
        ['v:b', 'Tốc độ'],
      ]),
      title: 'Vật trượt trên máng nghiêng',
      formula: 'a = g(sin α − μ cos α)',
      env: env(),
      hint: 'Giảm góc máng đến khi khối gỗ không trượt nữa. Lúc đó tan α gần bằng bao nhiêu?',
      objects: [r, block('b', 'Khối gỗ', on(r, 1.25, 0.03), { rot: 25 })],
      links: [],
      view: { graph: 'b', q: 'v', vec: ['P', 'N', 'f'], strobe: false },
    };
  },
  () => ({
    key: 'projectile',
    focus: fo([
      ['b', 'v0', 'Vận tốc đầu'],
      ['b', 'dirv', 'Góc ném'],
      ['env', 'g', 'Trọng lực g'],
      ['env', 'air', 'Lực cản không khí'],
    ]),
    out: ou([['body:b:range', 'Tầm xa']]),
    title: 'Ném xiên',
    formula: 'L = v₀² sin 2α / g',
    env: env(),
    hint: 'Đổi góc ném để bi bay xa nhất. Sau đó bật lực cản không khí và tìm lại.',
    objects: [ball('b', 'Viên bi', [-1.35, 0.025, 0], { v0: 4.6, dirv: 55, e: 0.5 })],
    links: [],
    view: { graph: 'b', q: 'y', vec: ['v', 'P'], strobe: true },
  }),
  () => ({
    key: 'collision',
    focus: fo([
      ['a', 'm', 'Khối lượng xe xanh'],
      ['b', 'm', 'Khối lượng xe đỏ'],
      ['a', 'v0', 'Vận tốc xe xanh'],
      ['a', 'e', 'Hệ số đàn hồi'],
    ]),
    out: ou([
      ['v:a', 'Xe xanh'],
      ['v:b', 'Xe đỏ'],
    ]),
    title: 'Va chạm trên đệm khí',
    formula: 'm₁v₁ + m₂v₂ = const',
    env: env(),
    hint: 'Đặt hệ số đàn hồi của một xe về 0. Động lượng còn bảo toàn không, còn động năng thì sao?',
    objects: [cart('a', 'Xe xanh', [-1.1, 0.03, 0], { v0: 0.8, color: 0 }), cart('b', 'Xe đỏ', [0.1, 0.03, 0], { m: 0.4, color: 1 })],
    links: [],
    view: { graph: 'a', q: 'p', vec: ['v'], strobe: false },
  }),
  () => ({
    key: 'spring',
    focus: fo([
      ['s', 'k', 'Độ cứng lò xo'],
      ['b', 'm', 'Khối lượng'],
      ['env', 'rho', 'Khối lượng riêng không khí', 1],
      ['b', 'r', 'Bán kính quả nặng', 1],
      ['s', 'c', 'Độ tắt dần của lò xo', 1],
    ]),
    out: ou([['body:b:T', 'Chu kì']]),
    title: 'Con lắc lò xo',
    formula: 'T = 2π√(m/k)',
    env: env(),
    hint: 'Kéo quả nặng xuống sâu hơn. Biên độ tăng, chu kì có tăng theo không?',
    objects: [hook('h', [0, 1.1, 0]), ball('b', 'Quả nặng', [0, 0.42, 0], { r: 0.035, m: 0.2, mat: 'brass' })],
    links: [link('s', 'spring', 'Lò xo', 'h', 'b', 0.4, { k: 12, c: 0 })],
    view: { graph: 'b', q: 'W', vec: ['P', 'T', 'v'], strobe: false },
  }),
  () => ({
    key: 'cradle',
    focus: fo([
      ['b0', 'ang', 'Góc kéo bi đầu'],
      ['env', 'g', 'Trọng lực g'],
      ['env', 'rho', 'Khối lượng riêng không khí', 1],
      ['env', 'fr', 'Ma sát mỗi điểm treo', 1],
    ]),
    out: ou([]),
    title: 'Nôi Newton',
    formula: 'p và Wđ cùng bảo toàn',
    env: env(),
    hint: 'Kéo hai viên bi cùng lúc rồi chạy. Bên kia có mấy viên bật lên?',
    objects: [0, 1, 2, 3, 4].flatMap((i) => {
      const x = (i - 2) * 0.06;
      return [
        hook('h' + i, [x, 0.85, 0], 'Điểm treo ' + (i + 1)),
        ball('b' + i, 'Bi ' + (i + 1), i ? [x, 0.25, 0] : up(0.6, -40, 0.85, x), { r: 0.03, e: 1, mu: 0 }),
      ];
    }),
    links: [0, 1, 2, 3, 4].map((i) => link('l' + i, 'string', 'Dây ' + (i + 1), 'h' + i, 'b' + i, 0.6)),
    view: { graph: 'b0', q: 'W', vec: ['v'], strobe: false },
  }),
  () => ({
    key: 'atwood',
    focus: fo([
      ['a', 'm', 'Khối lượng 1'],
      ['b', 'm', 'Khối lượng 2'],
    ]),
    out: ou([
      ['a:a', 'Gia tốc'],
      ['T:l', 'Lực căng dây'],
    ]),
    title: 'Máy Atwood',
    formula: 'a = g(m₁ − m₂)/(m₁ + m₂)',
    env: env(),
    hint: 'Cho hai quả nặng bằng nhau. Hệ đứng yên. Thêm 5 g vào một bên thì sao?',
    objects: [
      { id: 'p', type: 'pulley', name: 'Ròng rọc', p: [0, 1.05, 0], r: 0.07 },
      ball('a', 'Quả nặng 1', [-0.07, 0.8, 0], { m: 0.25, r: 0.035, mat: 'brass' }),
      ball('b', 'Quả nặng 2', [0.07, 0.15, 0], { m: 0.2, r: 0.032 }),
    ],
    links: [link('l', 'string', 'Dây vắt', 'a', 'b', 0.25 + 0.9 + 0.07 * Math.PI, { via: 'p' })],
    view: { graph: 'a', q: 'vy', vec: ['P', 'T', 'v'], strobe: false },
  }),
  () => ({
    key: 'chaos',
    focus: fo([
      ['a0', 'ang', 'Góc thả con lắc 1'],
      ['env', 'g', 'Trọng lực g'],
    ]),
    out: ou([]),
    title: 'Con lắc kép và hỗn loạn',
    formula: 'lệch nhau 0,1° lúc đầu',
    env: env(),
    hint: 'Hai con lắc chỉ khác nhau 0,1° lúc thả. Chờ vài giây xem chúng tách ra lúc nào.',
    objects: [0, 1].flatMap((i) => {
      const z = i ? -0.14 : 0.06,
        a = (120 + i * 0.1) * R,
        h = [0, 0.95, z],
        p = [h[0] + 0.38 * Math.sin(a), h[1] - 0.38 * Math.cos(a), z];
      return [
        { ...hook('h' + i, h) },
        ball('a' + i, 'Bi trên ' + (i + 1), p, { mat: i ? 'rubber' : 'steel', mu: 0 }),
        ball('b' + i, 'Bi dưới ' + (i + 1), [p[0] + 0.32, p[1] + 0.05, z], { mat: i ? 'rubber' : 'steel', mu: 0 }),
      ];
    }),
    links: [0, 1].flatMap((i) => [
      link('u' + i, 'rod', 'Thanh trên ' + (i + 1), 'h' + i, 'a' + i, 0.38),
      link('d' + i, 'rod', 'Thanh dưới ' + (i + 1), 'a' + i, 'b' + i, Math.hypot(0.32, 0.05)),
    ]),
    view: { graph: 'b0', q: 'xall', vec: [], strobe: false, trail: true },
  }),
  () => ({
    key: 'air',
    focus: fo([
      ['a', 'm', 'Khối lượng bi thép'],
      ['b', 'm', 'Khối lượng bi xốp'],
      ['env', 'air', 'Lực cản không khí'],
    ]),
    out: ou([
      ['body:a:tland', 'Bi thép rơi'],
      ['body:b:tland', 'Bi xốp rơi'],
    ]),
    title: 'Bi thép và bi xốp rơi',
    formula: 'P − F_c = ma',
    env: env({ air: true }),
    hint: 'Tắt lực cản không khí rồi thả lại. Hai viên chạm bàn cùng lúc không?',
    objects: [
      ball('a', 'Bi thép', [-0.15, 1.4, 0], { r: 0.03, m: 0.888, e: 0.6 }),
      ball('b', 'Bi xốp', [0.15, 1.4, 0], { r: 0.03, m: 0.003, e: 0.5, mat: 'foam' }),
    ],
    links: [],
    view: { graph: 'a', q: 'yall', vec: ['v'], strobe: true },
  }),
  () => {
    const r = ramp('r', [-1.05, 0, 0], 22, 0.95),
      n = 9;
    return {
      key: 'domino',
      focus: fo([
        ['r', 'angle', 'Góc máng'],
        ['b', 'm', 'Khối lượng bi'],
      ]),
      out: ou([]),
      title: 'Máng bi và domino',
      formula: 'mgh → ½mv² + ½Iω²',
      env: env(),
      hint: 'Tìm độ cao thả nhỏ nhất mà viên bi vẫn làm đổ được hàng domino.',
      objects: [{ ...r, p: [-1.05 + Math.cos(22 * R) * 0.95 * 0, 0, 0], dir: 1 }]
        .map(() => ({ ...r, p: [-0.35, 0, 0], dir: -1 }))
        .concat(
          [
            ball(
              'b',
              'Viên bi',
              [-0.35 - Math.cos(22 * R) * 0.85 + Math.sin(22 * R) * 0.03, Math.sin(22 * R) * 0.85 + Math.cos(22 * R) * 0.03, 0],
              { r: 0.03, m: 0.5, mu: 0.5, e: 0.3 },
            ),
          ],
          Array.from({ length: n }, (_, i) =>
            block('d' + i, 'Domino ' + (i + 1), [-0.05 + i * 0.085, 0.075, 0], {
              size: [0.022, 0.15, 0.08],
              m: 0.06,
              mu: 0.35,
              e: 0.1,
              color: i % 3,
            }),
          ),
        ),
      links: [],
      view: { graph: 'b', q: 'W', vec: [], strobe: false },
    };
  },
];
