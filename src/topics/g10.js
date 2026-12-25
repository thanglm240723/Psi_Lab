// Lớp 10. Mỗi bài: t tên, f công thức, hint gợi ý, box khung nhìn, p thông số, run(K, p) dựng cảnh.
// p: [khóa, nhãn, đơn vị, nhỏ nhất, lớn nhất, bước, mặc định, dựng lại?] hoặc [khóa, nhãn, [[giá trị, tên]…], mặc định].
import { TAU, RAD, clamp, n, dice } from './kit.js';
const g0 = 9.81;

export const measure = {
  t: 'Sai số phép đo',
  f: 'T = {t|N},  ΔT = {Δt|N}',
  hint: 'Tăng số dao động đo trong một lần bấm giờ. Sai số của chu kì thay đổi thế nào?',
  box: [[0.1, 0.55, 0], 0.95, 0.62],
  p: [
    ['N', 'Số dao động mỗi lần đo', '', 1, 20, 1, 5, 1],
    ['k', 'Số lần đo', '', 3, 10, 1, 5, 1],
    ['e', 'Sai số khi bấm giờ', 's', 0.02, 0.4, 0.02, 0.2, 1],
    ['L', 'Chiều dài dây', 'm', 0.3, 0.8, 0.01, 0.6, 1],
  ],
  run(K, p) {
    const O = [-0.5, 0.98, 0],
      r = dice(11),
      T = TAU * Math.sqrt(p.L / g0),
      D = Array.from({ length: p.k }, () => (p.N * T + (r() + r() - 1) * p.e) / p.N),
      m = D.reduce((a, b) => a + b) / p.k,
      dT = D.reduce((a, b) => a + Math.abs(b - m), 0) / p.k;
    K.stand(O);
    const rope = K.rod(O, [0, 0, 0], 0.0018, 'rope'),
      b = K.ball(0.032, 'brass'),
      S = K.screen(0.95, 0.62, [0.5, 0.62, -0.2], (g, W, H, t) => {
        const w = Math.max((p.e * 0.62) / p.N, 0.01),
          A = K.axes(g, W, H, { x: [0, p.k + 1], y: [T - w, T + w], xl: 'Lần đo', yl: 'Chu kì T (s)', nx: p.k, ny: 4 });
        g.fillStyle = K.dark ? '#e8b96826' : '#9a6a1222';
        g.fillRect(A.X(0), A.Y(m + dT), A.X(p.k + 1) - A.X(0), A.Y(m - dT) - A.Y(m + dT));
        A.plot(() => m, 0, p.k + 1, 'brass', 3);
        const c = Math.min(p.k, Math.floor(t / 0.7) + 1);
        for (let i = 0; i < c; i++) A.dot(i + 1, D[i], 'cool', 10);
      });
    let last = -1;
    return {
      draw(t) {
        const a = 0.17 * Math.cos((TAU / T) * t),
          q = [O[0] + p.L * Math.sin(a), O[1] - p.L * Math.cos(a), 0];
        K.span(rope, O, q);
        b.position.set(...q);
        const c = Math.min(p.k, Math.floor(t / 0.7));
        if (c !== last) {
          last = c;
          S.draw(t);
        }
      },
      out: () => [
        ['Giá trị trung bình', n(m, 3), 's'],
        ['Sai số tuyệt đối', n(dT, 3), 's'],
        ['Sai số tỉ đối', n((dT / m) * 100, 1), '%'],
      ],
      calc: () => [
        ['Giá trị trung bình', 'T̄ = {T_1 + … + T_k|k}', D.map((v) => n(v, 3)).join('; '), n(m, 3) + ' s'],
        ['Sai số tuyệt đối trung bình', '{ΔT}̄ = {Σ|T_i − T̄||k}'.replace('|T_i − T̄|', '∣T_i − T̄∣'), `k = ${p.k}`, n(dT, 3) + ' s'],
        ['Sai số tỉ đối', 'δT = {ΔT|T̄}·100%', `{${n(dT, 3)}|${n(m, 3)}}·100%`, n((dT / m) * 100, 1) + ' %'],
        ['Viết kết quả', 'T = T̄ ± ΔT', '', `${n(m, 2)} ± ${n(Math.max(dT, 0.01), 2)} s`],
      ],
    };
  },
};

export const motion = {
  t: 'Chuyển động thẳng biến đổi đều',
  f: 'd = v_0t + ½at^2,  v = v_0 + at',
  hint: 'Cho gia tốc ngược dấu với vận tốc đầu. Lúc nào xe đổi chiều, đồ thị v–t khi đó ở đâu?',
  box: [[0, 0.55, 0], 1.12, 0.62],
  p: [
    ['v', 'Vận tốc đầu', 'm/s', -5, 10, 0.1, 2, 1],
    ['a', 'Gia tốc', 'm/s²', -4, 4, 0.1, 1, 1],
  ],
  run(K, p) {
    const T = 6,
      d = (t) => p.v * t + (p.a * t * t) / 2,
      v = (t) => p.v + p.a * t,
      R = [0, d(T)];
    if (p.a && -p.v / p.a > 0 && -p.v / p.a < T) R.push(d(-p.v / p.a));
    const lo = Math.min(...R),
      hi = Math.max(...R, lo + 1),
      s = 2.1 / (hi - lo),
      X = (q) => -1.05 + (q - lo) * s;
    K.box(2.5, 0.03, 0.12, 'iron', [0, 0.015, 0.12]);
    for (const z of [0.075, 0.165]) K.rod([-1.24, 0.034, z], [1.24, 0.034, z], 0.004);
    const k = Math.max(1, Math.ceil((hi - lo) / 8));
    for (let q = Math.ceil(lo / k) * k; q <= hi + 1e-6; q += k) {
      K.box(0.004, 0.012, 0.03, 'brass', [X(q), 0.03, 0.2]);
      K.label(`${q} m`, [X(q), 0.02, 0.27], { size: 0.03, color: 'dim' });
    }
    const car = K.st.build({ id: '_', type: 'cart', size: [0.2, 0.08, 0.1], color: 1, p: [0, 0, 0] });
    K.add(car);
    const V = K.arrow('cool', 'v'),
      A = K.arrow('hot', 'a');
    const mk = (x, f, yl, col) =>
      K.screen(0.98, 0.56, [x, 0.72, -0.25], (g, W, H, t) => {
        let a = 0,
          b = 0;
        for (let i = 0; i <= 40; i++) {
          const q = f((i * T) / 40);
          a = Math.min(a, q);
          b = Math.max(b, q);
        }
        if (b - a < 1) b = a + 1;
        const e = (b - a) * 0.08,
          Q = K.axes(g, W, H, { x: [0, T], y: [a - e, b + e], xl: 't (s)', yl });
        Q.plot(f, 0, T, col, 2, [8, 8]);
        Q.plot(f, 0, t, col, 6);
        Q.dot(t, f(t), 'brass', 11);
      });
    const S1 = mk(-0.54, d, 'd (m)', 'green'),
      S2 = mk(0.54, v, 'v (m/s)', 'cool');
    return {
      end: T,
      draw(t) {
        car.position.set(X(d(t)), 0.082, 0.12);
        const vm = Math.max(Math.abs(p.v), Math.abs(v(T)), 0.1);
        V.set([X(d(t)), 0.15, 0.12], [(v(t) / vm) * 0.32, 0, 0]);
        A.set([X(d(t)), 0.215, 0.12], [clamp(p.a / 4, -1, 1) * 0.28, 0, 0]);
        S1.draw(t);
        S2.draw(t);
      },
      out: (t) => [
        ['Độ dịch chuyển', n(d(t), 2), 'm'],
        ['Vận tốc', n(v(t), 2), 'm/s'],
      ],
      calc: (t) => [
        ['Độ dịch chuyển', 'd = v_0t + {1|2}at^2', `${n(p.v, 1)}·${n(t, 2)} + {1|2}·(${n(p.a, 1)})·${n(t, 2)}^2`, n(d(t), 2) + ' m'],
        ['Vận tốc', 'v = v_0 + at', `${n(p.v, 1)} + (${n(p.a, 1)})·${n(t, 2)}`, n(v(t), 2) + ' m/s'],
        ['Hệ thức độc lập thời gian', 'v^2 − v_0^2 = 2ad', `2·(${n(p.a, 1)})·${n(d(t), 2)}`, n(2 * p.a * d(t), 2) + ' m²/s²'],
      ],
    };
  },
};

export const boat = {
  t: 'Tổng hợp vận tốc',
  f: 'v_{13} = v_{12} + v_{23}',
  hint: 'Xoay mũi thuyền ngược dòng cho đến khi thuyền cập bến ngay phía đối diện.',
  box: [[0, 0.1, 0], 1.0, 0.3],
  el: 0.62,
  p: [
    ['v', 'Tốc độ thuyền so với nước', 'm/s', 1, 8, 0.1, 4, 1],
    ['u', 'Tốc độ dòng nước', 'm/s', 0, 6, 0.1, 2, 1],
    ['a', 'Góc mũi thuyền', '°', -60, 60, 1, 0, 1],
    ['W', 'Bề rộng sông', 'm', 20, 200, 5, 60, 1],
  ],
  run(K, p) {
    const s = 0.9 / p.W,
      vy = p.v * Math.cos(p.a * RAD),
      vx = p.u + p.v * Math.sin(p.a * RAD),
      T = p.W / vy,
      W = K.surface(2.6, 0.9, 130, 45, [0, 0.03, 0], ['#042029', '#1f7f92'], 0.012);
    for (const z of [-1, 1]) K.box(2.6, 0.06, 0.13, K.paint('#2b3524', { roughness: 0.9, clearcoat: 0 }), [0, 0.03, z * 0.515]);
    const b = K.add(new K.g.constructor()),
      hull = K.box(0.055, 0.03, 0.15, K.paint('#c43a1c')),
      top = K.box(0.036, 0.03, 0.06, K.paint('#efe8d8'));
    b.add(hull, top);
    top.position.set(0, 0.028, 0.02);
    const A = K.arrow('cool', 'v_12'),
      B = K.arrow('green', 'v_23'),
      C = K.arrow('hot', 'v_13'),
      tr = K.line('brass', 80, 5),
      x0 = -clamp(vx * T * s, -2, 2) / 2;
    K.label('B', [x0, 0.1, -0.52]);
    K.label('A', [x0, 0.1, 0.52]);
    const k = 0.36 / Math.max(p.v, p.u, 1);
    return {
      end: T,
      rate: Math.max(1, T / 7),
      draw(t, now) {
        W.set((x, z) => 0.004 * Math.sin((x - now * p.u * 0.05) * 38 + z * 9) + 0.003 * Math.sin((x - now * p.u * 0.05) * 21 - z * 17));
        const x = x0 + vx * t * s,
          z = 0.45 - vy * t * s;
        b.position.set(x, 0.055, z);
        b.rotation.y = -p.a * RAD;
        const o = [x, 0.1, z];
        A.set(o, [p.v * Math.sin(p.a * RAD) * k, 0, -vy * k]);
        B.set(o, [p.u * k, 0, 0]);
        C.set(o, [vx * k, 0, -vy * k]);
        tr.set([
          [x0, 0.05, 0.45],
          [x, 0.05, z],
        ]);
      },
      out: () => [
        ['Tốc độ so với bờ', n(Math.hypot(vx, vy), 2), 'm/s'],
        ['Thời gian qua sông', n(T, 1), 's'],
        ['Trôi theo dòng', n(vx * T, 1), 'm'],
      ],
      calc: () => [
        ['Thành phần vuông góc bờ', 'v_⊥ = v_{12}cos α', `${n(p.v, 1)}·cos ${p.a}°`, n(vy, 2) + ' m/s'],
        ['Thành phần dọc bờ', 'v_∥ = v_{23} + v_{12}sin α', `${n(p.u, 1)} + ${n(p.v, 1)}·sin ${p.a}°`, n(vx, 2) + ' m/s'],
        ['Tốc độ so với bờ', 'v_{13} = √[v_⊥^2 + v_∥^2]', '', n(Math.hypot(vx, vy), 2) + ' m/s'],
        ['Thời gian', 't = {W|v_⊥}', `{${p.W}|${n(vy, 2)}}`, n(T, 1) + ' s'],
        [
          'Góc để cập đúng B',
          'sin α = −{v_{23}|v_{12}}',
          `−{${n(p.u, 1)}|${n(p.v, 1)}}`,
          p.u <= p.v ? n(-Math.asin(p.u / p.v) / RAD, 1) + '°' : 'không thể',
        ],
      ],
    };
  },
};

export const resultant = {
  t: 'Tổng hợp và phân tích lực',
  f: 'F^2 = F_1^2 + F_2^2 + 2F_1F_2cos α',
  hint: 'Tăng góc giữa hai lực từ 0° đến 180°. Hợp lực lớn nhất, nhỏ nhất khi nào?',
  box: [[0, 0.52, 0], 0.8, 0.55],
  p: [
    ['a', 'Lực F₁', 'N', 0, 10, 0.1, 6],
    ['b', 'Lực F₂', 'N', 0, 10, 0.1, 8],
    ['al', 'Góc giữa hai lực', '°', 0, 180, 1, 60],
  ],
  run(K, p) {
    const O = [-0.15, 0.32, 0.03],
      disc = K.cyl(0.62, 0.02, K.paint(K.dark ? '#1c2b31' : '#eceee8', { roughness: 0.6 }), [O[0], O[1] + 0.12, -0.02]);
    disc.rotation.x = Math.PI / 2;
    for (let i = 0; i < 72; i++) {
      const a = i * 5 * RAD,
        r = i % 6 ? 0.595 : 0.575;
      K.rod(
        [O[0] + r * Math.cos(a), O[1] + 0.12 + r * Math.sin(a), -0.008],
        [O[0] + 0.61 * Math.cos(a), O[1] + 0.12 + 0.61 * Math.sin(a), -0.008],
        0.0014,
        'brass',
      );
    }
    K.ring(0.03, 0.006, 'brass', O);
    const A = K.arrow('cool', 'F_1', 0.008),
      B = K.arrow('green', 'F_2', 0.008),
      C = K.arrow('hot', 'F', 0.01),
      d1 = K.line('dim', 4, 3),
      d2 = K.line('dim', 4, 3),
      arc = K.line('brass', 60, 4),
      lb = K.label('α', [0, 0, 0], { color: 'brass' });
    return {
      still: true,
      draw() {
        const k = 0.05,
          th = 12 * RAD,
          q = p.al * RAD,
          a = [p.a * k * Math.cos(th), p.a * k * Math.sin(th), 0],
          b = [p.b * k * Math.cos(th + q), p.b * k * Math.sin(th + q), 0],
          z = (v) => v.map((e, i) => e + O[i]),
          s = [a[0] + b[0], a[1] + b[1], 0];
        A.set(O, a);
        B.set(O, b);
        C.set(O, s);
        d1.set([z(a), z(s)]);
        d2.set([z(b), z(s)]);
        arc.set(
          Array.from({ length: 40 }, (_, i) => [
            O[0] + 0.09 * Math.cos(th + (q * i) / 39),
            O[1] + 0.09 * Math.sin(th + (q * i) / 39),
            O[2],
          ]),
        );
        lb.position.set(O[0] + 0.14 * Math.cos(th + q / 2), O[1] + 0.14 * Math.sin(th + q / 2), 0.03);
        lb.say(`α = ${p.al}°`);
      },
      out: () => [['Hợp lực', n(this.R(p), 2), 'N']],
      calc: () => [
        [
          'Bình phương hợp lực',
          'F^2 = F_1^2 + F_2^2 + 2F_1F_2cos α',
          `${n(p.a, 1)}^2 + ${n(p.b, 1)}^2 + 2·${n(p.a, 1)}·${n(p.b, 1)}·cos ${p.al}°`,
          n(this.R(p) ** 2, 2) + ' N²',
        ],
        ['Hợp lực', 'F = √[F^2]', '', n(this.R(p), 2) + ' N'],
        ['Khoảng giá trị', '∣F_1 − F_2∣ ≤ F ≤ F_1 + F_2', '', `${n(Math.abs(p.a - p.b), 1)} đến ${n(p.a + p.b, 1)} N`],
      ],
    };
  },
  R: (p) => Math.sqrt(Math.max(0, p.a ** 2 + p.b ** 2 + 2 * p.a * p.b * Math.cos(p.al * RAD))),
};

export const moment = {
  t: 'Moment lực và cân bằng',
  f: 'M = F·d,  ΣM = 0',
  hint: 'Kéo hai quả nặng dọc thanh để thanh nằm ngang khi hai khối lượng khác nhau.',
  box: [[0, 0.42, 0], 0.95, 0.5],
  p: [
    ['m1', 'Khối lượng bên trái', 'g', 10, 500, 5, 200],
    ['d1', 'Cánh tay đòn bên trái', 'cm', 5, 70, 0.5, 30],
    ['m2', 'Khối lượng bên phải', 'g', 10, 500, 5, 100],
    ['d2', 'Cánh tay đòn bên phải', 'cm', 5, 70, 0.5, 45],
  ],
  run(K, p) {
    const H = 0.6;
    let th = 0,
      w = 0;
    K.box(0.26, 0.022, 0.18, 'iron', [0, 0.011, -0.05]);
    K.rod([0, 0.01, -0.05], [0, H + 0.02, -0.05], 0.011);
    K.rod([0, H, -0.06], [0, H, 0.03], 0.007, 'brass');
    const bar = K.box(1.5, 0.022, 0.014, K.paint('#d8a04a', { metalness: 0.9, roughness: 0.25 }), [0, H, 0]);
    for (let i = -14; i <= 14; i++) {
      const t = K.cyl(0.0022, 0.016, 'iron');
      t.rotation.x = Math.PI / 2;
      t.position.set(i * 0.05, 0, 0);
      bar.add(t);
    }
    const W = [K.cyl(1, 1, 'steel'), K.cyl(1, 1, 'steel')],
      R = [K.rod([0, 0, 0], [0, 1, 0], 0.002, 'rope'), K.rod([0, 0, 0], [0, 1, 0], 0.002, 'rope')],
      A = [K.arrow('cool', 'F_1'), K.arrow('green', 'F_2')];
    W.forEach((o, i) => {
      const k = i ? 'd2' : 'd1';
      const h = { add: (x) => K.g.add(x) };
      K.drag(o, (q) => {
        p[k] = clamp(Math.round(Math.abs(q[0]) * 200) / 2, 5, 70);
      });
    });
    return {
      free: true,
      step(dt) {
        const m1 = p.m1 / 1000,
          m2 = p.m2 / 1000,
          a = p.d1 / 100,
          b = p.d2 / 100,
          I = 0.03 + m1 * a * a + m2 * b * b;
        w += ((g0 * (m1 * a - m2 * b) * Math.cos(th)) / I - 2.2 * w - (0.6 * th * 0.03) / I) * dt;
        th += w * dt;
        const L = 0.32;
        if (Math.abs(th) > L) {
          th = L * Math.sign(th);
          w *= -0.25;
        }
      },
      draw() {
        bar.rotation.z = th;
        [0, 1].forEach((i) => {
          const s = i ? 1 : -1,
            d = (i ? p.d2 : p.d1) / 100,
            m = i ? p.m2 : p.m1,
            x = s * d * Math.cos(th),
            y = H + s * d * Math.sin(th),
            r = 0.02 + 0.03 * Math.cbrt(m / 500),
            h = r * 1.8,
            Y = y - 0.15;
          W[i].scale.set(r, h, r);
          W[i].position.set(x, Y - h / 2, 0.012);
          K.span(R[i], [x, y, 0.012], [x, Y, 0.012]);
          A[i].set([x, Y - h / 2, 0.05], [0, (-m / 500) * 0.22 - 0.03, 0]);
          W[i].children[0]?.scale.set(1 / r, 1 / h, 1 / r);
        });
      },
      out: () => [
        ['Moment bên trái', n((p.m1 / 1000) * g0 * (p.d1 / 100), 3), 'N·m'],
        ['Moment bên phải', n((p.m2 / 1000) * g0 * (p.d2 / 100), 3), 'N·m'],
      ],
      calc: () => {
        const a = (p.m1 / 1000) * g0,
          b = (p.m2 / 1000) * g0;
        return [
          ['Moment lực F₁', 'M_1 = m_1g·d_1', `${n(p.m1 / 1000, 3)}·9,81·${n(p.d1 / 100, 3)}`, n((a * p.d1) / 100, 3) + ' N·m'],
          ['Moment lực F₂', 'M_2 = m_2g·d_2', `${n(p.m2 / 1000, 3)}·9,81·${n(p.d2 / 100, 3)}`, n((b * p.d2) / 100, 3) + ' N·m'],
          ['Để cân bằng thì', 'd_2 = {m_1d_1|m_2}', `{${p.m1}·${n(p.d1, 1)}|${p.m2}}`, n((p.m1 * p.d1) / p.m2, 1) + ' cm'],
        ];
      },
    };
  },
};

const LIQ = [
  [800, 'Dầu, 800 kg/m³'],
  [1000, 'Nước, 1000 kg/m³'],
  [1100, 'Nước muối, 1100 kg/m³'],
  [13600, 'Thủy ngân, 13 600 kg/m³'],
];
export const buoy = {
  t: 'Khối lượng riêng, áp suất và lực đẩy Archimedes',
  f: 'F_A = ρgV,  Δp = ρgΔh',
  hint: 'Giảm khối lượng riêng của khối xuống dưới chất lỏng. Phần chìm bằng bao nhiêu phần thể tích?',
  box: [[0.05, 0.5, 0], 0.85, 0.6],
  p: [
    ['l', 'Chất lỏng', LIQ, 1000],
    ['s', 'Khối lượng riêng của khối', 'kg/m³', 100, 9000, 50, 600],
    ['a', 'Cạnh khối lập phương', 'cm', 6, 16, 0.5, 12],
    ['h', 'Độ sâu đầu đo', 'cm', 0, 50, 1, 25],
  ],
  run(K, p) {
    const S = 0.6,
      L0 = 0.55;
    let y = 0.75,
      v = 0;
    K.box(0.7, 0.86, 0.42, K.glass('#bfe3ea', 0.1), [-0.25, 0.43, 0], 0.004);
    const liq = K.box(0.68, 1, 0.4, K.glass(p.l > 5000 ? '#b8bcc2' : '#2b9fc0', p.l > 5000 ? 0.75 : 0.34), [-0.25, 0.2, 0], 0.002);
    liq.renderOrder = 3;
    const b = K.box(1, 1, 1, K.paint('#c9813f', { roughness: 0.5 }), null, 0.03),
      FA = K.arrow('cool', 'F_A'),
      P = K.arrow('hot', 'P');
    const pr = K.ball(0.016, K.glow('brass')),
      rd = K.rod([0, 0, 0], [0, 1, 0], 0.003);
    const lb = K.label('', [0.25, 0, 0], { size: 0.036, color: 'brass' });
    K.drag(b, (q) => {
      y = clamp(q[1], 0.05, 1);
      v = 0;
    });
    const sub = () => {
        const a = p.a / 100,
          lv = level();
        return clamp((lv - (y - a / 2)) / a, 0, 1);
      },
      level = () => {
        const a = p.a / 100;
        let lv = L0;
        for (let i = 0; i < 6; i++) lv = L0 + (clamp((lv - (y - a / 2)) / a, 0, 1) * a ** 3) / 0.272;
        return lv;
      };
    return {
      free: true,
      step(dt) {
        const a = p.a / 100,
          k = sub(),
          r = p.l / p.s;
        const ac = (g0 * (r * k - 1)) / (1 + 0.5 * r * k) - (k ? 3.2 * v * Math.max(0.6, k) + 2 * v * Math.abs(v) : 0);
        v += ac * dt;
        y += v * dt;
        if (y < a / 2 + 0.004) {
          y = a / 2 + 0.004;
          v = Math.max(0, -v * 0.2);
        }
      },
      draw() {
        const a = p.a / 100,
          lv = level(),
          k = sub(),
          m = p.s * a ** 3,
          f = 0.24 / Math.max(m, p.l * a ** 3 * k, 1e-6);
        liq.scale.y = lv - 0.01;
        liq.position.y = lv / 2;
        b.scale.set(a, a, a);
        b.children[0].scale.setScalar(1 / a);
        b.position.set(-0.25, y, 0);
        FA.set([-0.25 - 0.012, y, a / 2 + 0.01], [0, p.l * a ** 3 * k * f, 0]);
        P.set([-0.25 + 0.012, y, a / 2 + 0.01], [0, -m * f, 0]);
        const d = Math.min(p.h / 100, lv - 0.02);
        pr.position.set(0.03, lv - d, 0.12);
        K.span(rd, [0.03, lv - d, 0.12], [0.03, 1, 0.12]);
        lb.position.set(0.24, lv - d, 0.12);
        lb.say(`Δp = ${n((p.l * g0 * d) / 1000, 2)} kPa`);
      },
      out: () => {
        const a = p.a / 100,
          k = sub();
        return [
          ['Lực đẩy Archimedes', n(p.l * g0 * a ** 3 * k, 2), 'N'],
          ['Trọng lượng khối', n(p.s * g0 * a ** 3, 2), 'N'],
          ['Phần chìm', n(k * 100, 0), '%'],
        ];
      },
      calc: () => {
        const a = p.a / 100,
          k = sub(),
          V = a ** 3;
        return [
          ['Thể tích khối', 'V = a^3', `${n(a, 3)}^3`, n(V * 1e3, 3) + ' lít'],
          ['Lực đẩy Archimedes', 'F_A = ρ_lgV_{chìm}', `${p.l}·9,81·${n(V * k)}`, n(p.l * g0 * V * k, 2) + ' N'],
          ['Trọng lượng', 'P = ρ_vVg', `${p.s}·${n(V)}·9,81`, n(p.s * V * g0, 2) + ' N'],
          [
            'Khi nổi cân bằng, phần chìm',
            '{V_{chìm}|V} = {ρ_v|ρ_l}',
            `{${p.s}|${p.l}}`,
            p.s < p.l ? n((p.s / p.l) * 100, 0) + ' %' : 'vật chìm hẳn',
          ],
          ['Chênh lệch áp suất ở độ sâu h', 'Δp = ρ_lgΔh', `${p.l}·9,81·${n(p.h / 100, 2)}`, n((p.l * g0 * p.h) / 1e5, 2) + ' kPa'],
        ];
      },
    };
  },
};

export const coaster = {
  t: 'Động năng, thế năng, cơ năng',
  f: 'W = ½mv^2 + mgh',
  hint: 'Hạ độ cao thả xuống thấp hơn đỉnh đồi. Viên bi có qua được đồi không?',
  box: [[0, 0.48, 0], 1.05, 0.56],
  p: [
    ['h', 'Độ cao thả', 'cm', 20, 90, 1, 80, 1],
    ['m', 'Khối lượng', 'g', 20, 500, 10, 100],
    ['mu', 'Hệ số ma sát', '', 0, 0.3, 0.01, 0],
  ],
  run(K, p) {
    const f = (x) =>
        0.1 +
        0.82 * Math.exp(-(((x + 1.12) / 0.36) ** 2)) +
        0.36 * Math.exp(-(((x - 0.02) / 0.2) ** 2)) +
        0.85 * Math.exp(-(((x - 1.18) / 0.3) ** 2)),
      d = (x) => (f(x + 1e-4) - f(x - 1e-4)) / 2e-4,
      r = 0.035;
    let x = -1.1;
    while (f(x) - 0.1 > p.h / 100 && x < -0.4) x += 0.001;
    let v = 0;
    const E0 = () => (p.h / 100) * g0;
    let Q = 0;
    const pts = Array.from({ length: 90 }, (_, i) => -1.12 + (i * 2.0) / 89);
    for (const z of [-0.03, 0.03])
      K.tube(
        pts.map((q) => [q, f(q), z]),
        0.006,
        'steel',
      );
    for (let i = 4; i < 90; i += 9) {
      const q = pts[i];
      K.rod([q, 0, 0], [q, f(q) - 0.012, 0], 0.005, 'iron');
      K.rod([q, f(q) - 0.008, -0.03], [q, f(q) - 0.008, 0.03], 0.004, 'iron');
    }
    const b = K.ball(r, 'brass'),
      tr = K.line('hot', 90, 7),
      hist = [];
    const bars = [
      ['hot', 'W_đ'],
      ['cool', 'W_t'],
      ['dim', 'Q'],
    ].map(([c, l], i) => {
      const X = 0.42 + i * 0.13,
        m = K.box(0.075, 1, 0.075, K.glow(c, 1.15), [X, 0, -0.42], 0.01);
      m.position.z = -0.38;
      m.lb = K.label(l, [X, 0, -0.38], { size: 0.042, color: c });
      return m;
    });
    return {
      free: true,
      step(dt) {
        const s = d(x),
          c = Math.sqrt(1 + s * s);
        if (v || Math.abs(s) > p.mu) {
          const e = (v * v) / 2 + g0 * f(x);
          let a = (-g0 * s) / c;
          const fr = (p.mu * g0) / c;
          v += a * dt;
          const nv = Math.abs(v) <= fr * dt ? 0 : v - Math.sign(v) * fr * dt;
          v = nv;
          x += (v / c) * dt;
        }
        if (x > 0.86) {
          x = 0.86;
          v = -Math.abs(v) * 1;
        }
        if (x < -1.11) {
          x = -1.11;
          v = Math.abs(v);
        }
        if (!p.mu) {
          // không ma sát thì ép đúng bảo toàn cơ năng, tránh sai số tích lũy của bước thời gian
          const k = 2 * g0 * (p.h / 100 + 0.1 - f(x));
          v = k > 0 ? (Math.sign(v) || -Math.sign(d(x))) * Math.sqrt(k) : 0;
        }
      },
      draw() {
        const s = d(x),
          c = Math.sqrt(1 + s * s),
          q = [x - (s / c) * r, f(x) + r / c, 0];
        b.position.set(...q);
        hist.push(q);
        if (hist.length > 80) hist.shift();
        tr.set(
          hist,
          hist.map((_, i) => i / hist.length),
        );
        const T = E0(),
          k = 0.62 / T,
          e = [(v * v) / 2, g0 * (f(x) - 0.1)];
        e.push(Math.max(0, T - e[0] - e[1]));
        bars.forEach((m, i) => {
          const h = Math.max(0.002, e[i] * k);
          m.scale.y = h;
          m.position.y = 0.07 + h / 2;
          m.lb.position.y = 0.12 + h;
        });
      },
      out: () => {
        const m = p.m / 1000;
        return [
          ['Động năng', n((m * v * v) / 2, 3), 'J'],
          ['Thế năng', n(m * g0 * (f(x) - 0.1), 3), 'J'],
          ['Tốc độ', n(Math.abs(v), 2), 'm/s'],
        ];
      },
      calc: () => {
        const m = p.m / 1000,
          h = f(x) - 0.1,
          W = m * E0();
        return [
          ['Cơ năng lúc thả', 'W = mgh_0', `${n(m, 3)}·9,81·${n(p.h / 100, 2)}`, n(W, 3) + ' J'],
          ['Thế năng lúc này', 'W_t = mgh', `${n(m, 3)}·9,81·${n(h, 3)}`, n(m * g0 * h, 3) + ' J'],
          ['Động năng lúc này', 'W_đ = ½mv^2', `½·${n(m, 3)}·${n(Math.abs(v), 2)}^2`, n((m * v * v) / 2, 3) + ' J'],
          ['Tốc độ lớn nhất nếu không ma sát', 'v = √[2gh_0]', `√[2·9,81·${n(p.h / 100, 2)}]`, n(Math.sqrt(2 * E0()), 2) + ' m/s'],
          ['Phần đã thành nhiệt', 'Q = W − W_đ − W_t', '', n(Math.max(0, W - m * ((v * v) / 2 + g0 * h)), 3) + ' J'],
        ];
      },
    };
  },
};

export const power = {
  t: 'Công, công suất và hiệu suất',
  f: 'P = {A|t} = F·v,  H = {P_{ci}|P_{tp}}',
  hint: 'Giữ công suất động cơ, tăng khối lượng vật. Tốc độ nâng thay đổi thế nào?',
  box: [[0, 0.58, 0], 0.8, 0.66],
  p: [
    ['m', 'Khối lượng vật nâng', 'kg', 5, 200, 5, 50, 1],
    ['P', 'Công suất động cơ', 'W', 100, 2000, 50, 500, 1],
    ['H', 'Hiệu suất', '%', 20, 100, 1, 80, 1],
    ['h', 'Độ cao cần nâng', 'm', 1, 20, 0.5, 8, 1],
  ],
  run(K, p) {
    const F = p.m * g0,
      v = (p.P * p.H) / 100 / F,
      T = p.h / v,
      top = 1.12,
      s = 0.72 / p.h;
    K.box(1.1, 0.03, 0.05, 'iron', [0, top, 0]);
    for (const x of [-0.52, 0.52]) {
      K.box(0.03, top, 0.03, 'iron', [x, top / 2, 0]);
      K.box(0.12, 0.016, 0.3, 'iron', [x, 0.008, 0]);
    }
    const w = K.add(new K.g.constructor(), [0, top - 0.08, 0]),
      dr = K.cyl(0.05, 0.12, 'brass');
    dr.rotation.x = Math.PI / 2;
    w.add(dr);
    for (let i = 0; i < 6; i++) {
      const q = K.rod([0, 0, 0.062], [0.048 * Math.cos((i * TAU) / 6), 0.048 * Math.sin((i * TAU) / 6), 0.062], 0.004, 'iron');
      w.add(q);
    }
    K.box(0.13, 0.11, 0.13, K.paint('#c43a1c'), [0.03, top - 0.08, -0.15]);
    const z = 0.09 + 0.05 * Math.cbrt(p.m / 50),
      b = K.box(z * 1.5, z, z * 1.2, 'wood'),
      ro = K.rod([0, 0, 0], [0, 1, 0], 0.003, 'rope'),
      A = K.arrow('cool', 'F'),
      P = K.arrow('hot', 'P');
    for (let i = 0; i <= 4; i++) {
      const y = z + i * 0.18;
      K.rod([-0.3, y, 0], [-0.25, y, 0], 0.002, 'brass');
      K.label(`${n((p.h * i) / 4, 1)} m`, [-0.38, y, 0], { size: 0.032, color: 'dim' });
    }
    return {
      end: T,
      rate: Math.max(1, T / 8),
      draw(t) {
        const y = v * t * s;
        b.position.set(0, y + z / 2 + 0.002, 0);
        K.span(ro, [0.0, y + z, 0], [0.0, top - 0.12, 0]);
        w.rotation.z = (y / 0.05) * 1;
        A.set([-0.012, y + z, 0.08], [0, 0.16, 0]);
        P.set([0.012, y + z / 2, 0.1], [0, -0.16, 0]);
      },
      out: (t) => [
        ['Tốc độ nâng', n(v, 2), 'm/s'],
        ['Thời gian nâng hết', n(T, 1), 's'],
        ['Công có ích đến lúc này', n(F * v * t), 'J'],
      ],
      calc: () => [
        ['Lực nâng khi lên đều', 'F = mg', `${p.m}·9,81`, n(F, 1) + ' N'],
        ['Công suất có ích', 'P_{ci} = H·P_{tp}', `${n(p.H / 100, 2)}·${p.P}`, n((p.H * p.P) / 100, 0) + ' W'],
        ['Tốc độ nâng', 'v = {P_{ci}|F}', `{${n((p.H * p.P) / 100, 0)}|${n(F, 1)}}`, n(v, 2) + ' m/s'],
        ['Công có ích', 'A = Fh', `${n(F, 1)}·${n(p.h, 1)}`, n(F * p.h, 0) + ' J'],
        ['Năng lượng tiêu thụ', 'W = P_{tp}t', `${p.P}·${n(T, 1)}`, n(p.P * T, 0) + ' J'],
      ],
    };
  },
};

export const circular = {
  t: 'Chuyển động tròn đều, lực hướng tâm',
  f: 'F_{ht} = {mv^2|r} = mω^2r',
  hint: 'Tăng tốc độ quay. Vì sao dây không bao giờ nằm ngang hẳn?',
  box: [[0, 0.55, 0], 0.85, 0.62],
  el: 0.3,
  p: [
    ['L', 'Chiều dài dây', 'm', 0.3, 0.9, 0.01, 0.7],
    ['f', 'Tốc độ quay', 'vòng/s', 0.3, 2.5, 0.01, 0.85],
    ['m', 'Khối lượng', 'g', 20, 500, 10, 200],
  ],
  run(K, p) {
    const O = [0, 1.08, 0];
    let ph = 0;
    K.stand(O, -0.02, -0.5);
    K.cyl(0.02, 0.05, 'brass', [0, 1.1, 0]);
    const ro = K.rod(O, [0, 0, 0], 0.0022, 'rope'),
      b = K.ball(0.036, 'brass'),
      T = K.arrow('cool', 'T'),
      P = K.arrow('green', 'P'),
      F = K.arrow('hot', 'F_ht'),
      v = K.arrow('blue', 'v'),
      c = K.line('brass', 130, 3);
    const S = () => {
      const w = TAU * p.f,
        k = g0 / (w * w * p.L),
        th = k < 1 ? Math.acos(k) : 0;
      return { w, th, r: p.L * Math.sin(th) };
    };
    return {
      free: true,
      step(dt) {
        ph += TAU * p.f * dt;
      },
      draw() {
        const { w, th, r } = S(),
          y = O[1] - p.L * Math.cos(th),
          q = [r * Math.cos(ph), y, r * Math.sin(ph)];
        b.position.set(...q);
        K.span(ro, O, q);
        c.set(Array.from({ length: 97 }, (_, i) => [r * Math.cos((i * TAU) / 96), y, r * Math.sin((i * TAU) / 96)]));
        const k = 0.2,
          t = Math.min(0.42, k / Math.max(Math.cos(th), 0.2));
        P.set(q, [0, -k, 0]);
        T.set(q, [((O[0] - q[0]) / p.L) * t, ((O[1] - y) / p.L) * t, (-q[2] / p.L) * t]);
        const f = Math.min(0.4, k * Math.tan(th));
        F.set(q, [-Math.cos(ph) * f, 0, -Math.sin(ph) * f]);
        const u = Math.min(0.35, w * r * 0.09);
        v.set(q, [-Math.sin(ph) * u, 0, Math.cos(ph) * u]);
      },
      out: () => {
        const { w, th, r } = S();
        return [
          ['Góc lệch của dây', n(th / RAD, 1), '°'],
          ['Tốc độ', n(w * r, 2), 'm/s'],
          ['Lực hướng tâm', n((p.m / 1000) * w * w * r, 2), 'N'],
        ];
      },
      calc: () => {
        const { w, th, r } = S(),
          m = p.m / 1000;
        return [
          ['Tốc độ góc', 'ω = 2πf', `2π·${n(p.f, 2)}`, n(w, 2) + ' rad/s'],
          ['Góc lệch', 'cos θ = {g|ω^2L}', `{9,81|${n(w, 2)}^2·${n(p.L, 2)}}`, th ? n(th / RAD, 1) + '°' : 'chưa đủ nhanh, θ = 0'],
          ['Bán kính quỹ đạo', 'r = Lsin θ', `${n(p.L, 2)}·sin ${n(th / RAD, 1)}°`, n(r, 3) + ' m'],
          ['Gia tốc hướng tâm', 'a = ω^2r', `${n(w, 2)}^2·${n(r, 3)}`, n(w * w * r, 2) + ' m/s²'],
          ['Lực hướng tâm', 'F_{ht} = ma = mg·tan θ', `${n(m, 3)}·${n(w * w * r, 2)}`, n(m * w * w * r, 2) + ' N'],
          ['Lực căng dây', 'T = {mg|cos θ}', '', n((m * g0) / Math.cos(th), 2) + ' N'],
        ];
      },
    };
  },
};

export const hooke = {
  t: 'Biến dạng lò xo, định luật Hooke',
  f: 'F_{đh} = k∣Δl∣',
  hint: 'Thêm khối lượng đến khi vượt giới hạn đàn hồi. Đường đồ thị còn thẳng không?',
  box: [[0.1, 0.55, 0], 0.9, 0.6],
  p: [
    ['k', 'Độ cứng', 'N/m', 10, 100, 1, 25],
    ['m', 'Khối lượng treo', 'g', 0, 1000, 10, 300],
    ['lim', 'Giới hạn đàn hồi', 'N', 4, 12, 0.5, 8],
  ],
  run(K, p) {
    const O = [-0.55, 1.05, 0],
      l0 = 0.22;
    let x = 0,
      v = 0;
    K.stand(O);
    const c = K.coil(0.028, 16, 0.0026, 'spring', O),
      w = K.cyl(1, 1, 'brass'),
      hk = K.rod([0, 0, 0], [0, 1, 0], 0.002);
    const eq = () => {
        const F = (p.m / 1000) * g0;
        return F <= p.lim ? F / p.k : p.lim / p.k + (F - p.lim) / (p.k * 0.35);
      },
      F = (q) => (q <= p.lim / p.k ? p.k * q : p.lim + (q - p.lim / p.k) * p.k * 0.35);
    for (let i = 0; i <= 14; i++) {
      K.rod([-0.42, O[1] - l0 - i * 0.05, 0], [-0.42 + (i % 2 ? 0.02 : 0.035), O[1] - l0 - i * 0.05, 0], 0.0016, 'brass');
      if (!(i % 2)) K.label(`${i * 5}`, [-0.35, O[1] - l0 - i * 0.05, 0], { size: 0.028, color: 'dim' });
    }
    K.rod([-0.42, O[1] - l0, 0], [-0.42, O[1] - l0 - 0.7, 0], 0.002, 'brass');
    const A = K.arrow('cool', 'F_đh'),
      P = K.arrow('hot', 'P');
    const S = K.screen(0.95, 0.62, [0.48, 0.66, -0.2], (g, W, H) => {
      const M = 0.6,
        a = K.axes(g, W, H, { x: [0, M * 100], y: [0, 12], xl: 'Δl (cm)', yl: 'F (N)' });
      a.plot((q) => F(q / 100), 0, M * 100, 'cool', 5);
      a.plot((q) => (p.k * q) / 100, 0, M * 100, 'dim', 2, [8, 8]);
      a.dot(x * 100, F(x), 'brass', 11);
    });
    return {
      free: true,
      step(dt) {
        const m = p.m / 1000 + 0.03;
        v += (((p.m / 1000) * g0 - F(Math.max(0, x)) - (x < 0 ? p.k * x : 0) - 0.9 * Math.sqrt(p.k * m) * v) / m) * dt;
        x = Math.min(0.68, x + v * dt);
      },
      draw() {
        const L = l0 + Math.max(-0.05, x),
          y = O[1] - L;
        c.scale.y = L;
        c.position.y = O[1] - L / 2;
        const r = 0.02 + 0.035 * Math.cbrt(p.m / 1000),
          h = Math.max(0.004, r * 1.7 * (p.m > 0));
        w.scale.set(r, h, r);
        K.span(hk, [O[0], y, 0], [O[0], y - 0.03, 0]);
        w.position.set(O[0], y - 0.03 - h / 2, 0);
        const q = 0.02;
        A.set([O[0], y, 0.03], [0, F(Math.max(0, x)) * q, 0]);
        P.set([O[0], y - 0.03 - h / 2, r + 0.01], [0, -(p.m / 1000) * g0 * q, 0]);
        S.draw();
      },
      out: () => [
        ['Độ dãn', n(x * 100, 1), 'cm'],
        ['Lực đàn hồi', n(F(Math.max(0, x)), 2), 'N'],
      ],
      calc: () => {
        const f = (p.m / 1000) * g0;
        return [
          ['Trọng lượng vật treo', 'P = mg', `${n(p.m / 1000, 2)}·9,81`, n(f, 2) + ' N'],
          ['Khi cân bằng', 'F_{đh} = P', '', n(f, 2) + ' N'],
          ['Độ dãn', 'Δl = {F_{đh}|k}', `{${n(f, 2)}|${p.k}}`, f <= p.lim ? n((f / p.k) * 100, 1) + ' cm' : 'không dùng được'],
          ['Đã vượt giới hạn đàn hồi?', 'F_{đh} ≤ F_{gh}', `${n(f, 2)} và ${n(p.lim, 1)}`, f <= p.lim ? 'chưa' : 'đã vượt'],
        ];
      },
    };
  },
};

export const eclipse = {
  t: 'Pha Mặt Trăng, nhật thực, nguyệt thực',
  f: '29,5 ngày một chu kì pha',
  hint: 'Chọn Mặt Trăng nằm gần nút quỹ đạo rồi chờ đến trăng non và trăng tròn.',
  box: [[0, 0.5, 0], 1.1, 0.58],
  p: [
    [
      'nd',
      'Vị trí mặt phẳng quỹ đạo',
      [
        [0, 'Lệch, không có thực'],
        [1, 'Gần nút, có nhật và nguyệt thực'],
      ],
      1,
    ],
    ['v', 'Số ngày mỗi giây', 'ngày', 0.5, 6, 0.5, 2],
  ],
  run(K, p) {
    const E = [0.1, 0.42, 0],
      R = 0.46;
    let d = 3;
    const sun = K.ball(0.24, K.glow('#ffd48a', 2.6), [-1.15, 0.42, 0]);
    sun.castShadow = false;
    K.label('Mặt Trời', [-1.15, 0.76, 0], { color: 'brass' });
    const lit = (r, c, o = {}) => {
      const m = K.ball(r, K.paint(c, { roughness: 0.9, clearcoat: 0, ...o }));
      const s = new m.constructor(m.geometry.clone().scale(1.006, 1.006, 1.006), K.glow('#04070a', 1, 0.86));
      s.geometry.setDrawRange(0, Infinity);
      m.add(s);
      return m;
    };
    const half = (m, r) => {
      const G = m.geometry.clone(),
        P = G.attributes.position,
        I = G.index.array,
        A = [];
      for (let i = 0; i < I.length; i += 3)
        if ((P.getX(I[i]) + P.getX(I[i + 1]) + P.getX(I[i + 2])) / 3 > 0) A.push(I[i], I[i + 1], I[i + 2]);
      G.setIndex(A);
      return G;
    };
    const e = lit(0.13, '#2f7fb8'),
      mo = lit(0.05, '#d9d4c8');
    for (const m of [e, mo]) {
      m.children[0].geometry = half(m).scale(1.01, 1.01, 1.01);
    }
    e.position.set(...E);
    K.label('Trái Đất', [E[0], E[1] + 0.21, 0]);
    const or = K.line('dim', 130, 2.5, 0.8);
    const shE = K.cyl(0.13, 0.95, K.glow('#000000', 1, 0.42), [E[0] + 0.475, E[1], 0], 0.09);
    shE.rotation.z = -Math.PI / 2;
    const tilt = () => (p.nd ? 0.0 : 0.26),
      pos = () => {
        const a = (d / 29.53) * TAU;
        return [E[0] - R * Math.cos(a), E[1] + R * Math.cos(a) * Math.sin(tilt()), -R * Math.sin(a)];
      };
    const nm = () => {
        const q = d / 29.53;
        return q < 0.03 || q > 0.97
          ? 'Trăng non'
          : q < 0.22
            ? 'Trăng lưỡi liềm đầu tháng'
            : q < 0.28
              ? 'Bán nguyệt đầu tháng'
              : q < 0.47
                ? 'Trăng khuyết đầu tháng'
                : q < 0.53
                  ? 'Trăng tròn'
                  : q < 0.72
                    ? 'Trăng khuyết cuối tháng'
                    : q < 0.78
                      ? 'Bán nguyệt cuối tháng'
                      : 'Trăng lưỡi liềm cuối tháng';
      },
      ev = () => {
        const q = d / 29.53;
        return !p.nd ? 'không' : q < 0.022 || q > 0.978 ? 'Nhật thực' : Math.abs(q - 0.5) < 0.036 ? 'Nguyệt thực' : 'không';
      };
    const S = K.screen(
      0.36,
      0.36,
      [0.98, 0.78, -0.3],
      (g, W, H) => {
        const q = (d / 29.53) * TAU,
          r = W * 0.3,
          c = W / 2;
        g.font = '600 40px "Be Vietnam Pro",sans-serif';
        g.textAlign = 'center';
        g.fillStyle = K.C.dim;
        g.fillText('Nhìn từ Trái Đất', c, 62);
        g.translate(c, H / 2 + 40);
        g.fillStyle = '#25323a';
        g.beginPath();
        g.arc(0, 0, r, 0, TAU);
        g.fill();
        g.fillStyle = ev() === 'Nguyệt thực' ? '#a8452a' : '#f1ead6';
        g.beginPath();
        const s = q < Math.PI ? 1 : -1;
        g.arc(0, 0, r, -Math.PI / 2, Math.PI / 2, s < 0);
        g.ellipse(0, 0, Math.abs(Math.cos(q)) * r, r, 0, Math.PI / 2, -Math.PI / 2, Math.cos(q) > 0 === s > 0);
        g.fill();
        if (ev() === 'Nhật thực') {
          g.fillStyle = '#ffd48a';
          g.beginPath();
          g.arc(0, 0, r * 1.12, 0, TAU);
          g.arc(0, 0, r, 0, TAU, true);
          g.fill();
        }
      },
      420,
    );
    or.set(
      Array.from({ length: 121 }, (_, i) => {
        const a = (i * TAU) / 120;
        return [E[0] - R * Math.cos(a), E[1] + R * Math.cos(a) * Math.sin(tilt()), -R * Math.sin(a)];
      }),
    );
    return {
      free: true,
      step(dt) {
        d = (d + dt * p.v) % 29.53;
      },
      draw(t, now) {
        or.set(
          Array.from({ length: 121 }, (_, i) => {
            const a = (i * TAU) / 120;
            return [E[0] - R * Math.cos(a), E[1] + R * Math.cos(a) * Math.sin(tilt()), -R * Math.sin(a)];
          }),
        );
        mo.position.set(...pos());
        mo.material.color.set(ev() === 'Nguyệt thực' ? '#a8452a' : '#d9d4c8');
        S.draw();
      },
      out: () => [
        ['Tuổi trăng', n(d, 1), 'ngày'],
        ['Phần được chiếu sáng nhìn thấy', n(((1 - Math.cos((d / 29.53) * TAU)) / 2) * 100, 0), '%'],
        [nm(), ev() === 'không' ? '' : ev(), ''],
      ],
      calc: () => [
        [
          'Phần sáng nhìn từ Trái Đất',
          'k = {1 − cos φ|2}',
          `φ = 360°·{${n(d, 1)}|29,53}`,
          n(((1 - Math.cos((d / 29.53) * TAU)) / 2) * 100, 0) + ' %',
        ],
        ['Nhật thực', 'Mặt Trời, Mặt Trăng, Trái Đất thẳng hàng', '', 'lúc trăng non'],
        ['Nguyệt thực', 'Mặt Trời, Trái Đất, Mặt Trăng thẳng hàng', '', 'lúc trăng tròn'],
        ['Vì sao không tháng nào cũng có', 'mặt phẳng quỹ đạo nghiêng khoảng 5°', '', 'phải gần nút'],
      ],
    };
  },
};

export const wind = {
  t: 'Năng lượng gió',
  f: 'P = ½ρπR^2v^3C_p',
  hint: 'Tăng gấp đôi tốc độ gió. Công suất tăng mấy lần?',
  box: [[0, 0.62, 0], 0.85, 0.68],
  p: [
    ['v', 'Tốc độ gió', 'm/s', 0, 20, 0.5, 8],
    ['R', 'Bán kính cánh', 'm', 5, 80, 1, 40],
    ['c', 'Hệ số công suất', '', 0.1, 0.59, 0.01, 0.4],
  ],
  run(K, p) {
    let a = 0;
    const H = 0.82,
      w = K.paint('#e9e6dc', { roughness: 0.4 });
    K.cyl(0.028, H, w, [0, H / 2, -0.03], 0.016);
    K.cyl(0.12, 0.014, 'iron', [0, 0.007, -0.03]);
    const nc = K.box(0.07, 0.06, 0.15, w, [0, H + 0.02, -0.02], 0.02),
      hub = K.add(new K.g.constructor(), [0, H + 0.02, 0.075]);
    hub.add(K.ball(0.026, w));
    for (let i = 0; i < 3; i++) {
      const b = K.box(0.034, 0.4, 0.006, w, null, 0.003);
      b.geometry.translate(0, 0.21, 0);
      b.rotation.z = (i * TAU) / 3;
      b.rotation.order = 'ZYX';
      b.rotation.y = 0.25;
      hub.add(b);
    }
    const L = Array.from({ length: 16 }, (_, i) => {
        const s = K.line('cool', 40, 3, 0.9),
          q = (i * 2.399) % TAU,
          r = 0.08 + 0.36 * Math.sqrt(i / 16);
        return { s, x: r * Math.cos(q), y: H + r * Math.sin(q), f: (i * 0.37) % 1 };
      }),
      P = () => 0.5 * 1.2 * Math.PI * p.R ** 2 * p.v ** 3 * p.c;
    K.label('R', [0.02, H + 0.5, 0.08], { color: 'brass' });
    return {
      free: true,
      step(dt) {
        a -= p.v * 0.32 * dt;
        for (const l of L) l.f = (l.f + p.v * 0.045 * dt) % 1;
      },
      draw() {
        hub.rotation.z = a;
        for (const l of L) {
          const z = 1.0 - l.f * 1.9,
            len = 0.02 + p.v * 0.022;
          l.s.set(
            Array.from({ length: 16 }, (_, i) => [l.x + 0.01 * Math.sin((z + (i * len) / 15) * 9 + l.f), l.y, z + (i * len) / 15]),
            Array.from({ length: 16 }, (_, i) => (p.v ? (1 - i / 15) * Math.min(1, 4 * l.f * (1 - l.f) * 1.4) : 0)),
          );
        }
      },
      out: () => [
        ['Công suất điện', n(P() / 1000, 1), 'kW'],
        ['Điện năng mỗi ngày', n((P() * 24) / 1e6, 2), 'MWh'],
      ],
      calc: () => [
        ['Diện tích quét', 'S = πR^2', `π·${p.R}^2`, n(Math.PI * p.R ** 2, 0) + ' m²'],
        ['Công suất của gió', 'P_0 = ½ρSv^3', `½·1,2·${n(Math.PI * p.R ** 2, 0)}·${n(p.v, 1)}^3`, n(P() / p.c / 1000, 1) + ' kW'],
        ['Công suất thu được', 'P = C_pP_0', `${n(p.c, 2)}·${n(P() / p.c / 1000, 1)}`, n(P() / 1000, 1) + ' kW'],
        ['Giới hạn Betz', 'C_p ≤ {16|27}', '', '0,593'],
      ],
    };
  },
};
