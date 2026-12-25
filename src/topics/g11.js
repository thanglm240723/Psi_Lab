// Lớp 11: dao động, sóng, trường điện, mạch điện và ba chuyên đề.
import { TAU, RAD, clamp, n, light, dice } from './kit.js';
const g0 = 9.81,
  KE = 8.9875e9,
  QE = 1.602e-19,
  ME = 9.109e-31;
const range = (k, f) => Array.from({ length: k }, (_, i) => f(i, i / (k - 1)));

export const shm = {
  t: 'Dao động điều hòa và chuyển động tròn đều',
  f: 'x = Acos(ωt + φ)',
  hint: 'Nhìn bóng của viên bi quay trên đĩa. Nó trùng khít với vật dao động.',
  box: [[0.05, 0.55, 0], 1.05, 0.62],
  p: [
    ['A', 'Biên độ', 'cm', 5, 25, 0.5, 20],
    ['T', 'Chu kì', 's', 0.5, 6, 0.1, 3],
    ['f', 'Pha ban đầu', '°', -180, 180, 5, 0],
  ],
  run(K, p) {
    const C = [-0.72, 0.6, 0],
      w = () => TAU / p.T,
      ph = (t) => w() * t + p.f * RAD,
      x = (t) => (p.A / 100) * Math.cos(ph(t)),
      d = K.cyl(0.29, 0.016, K.paint(K.dark ? '#1f3138' : '#e4e8e3', { roughness: 0.55 }), [C[0], C[1], -0.02]);
    d.rotation.x = Math.PI / 2;
    K.ring(0.29, 0.005, 'brass', [C[0], C[1], -0.01]);
    const R = K.rod([0, 0, 0], [0, 1, 0], 0.004, 'brass'),
      b = K.ball(0.03, 'c1'),
      m = K.ball(0.036, 'brass'),
      pr = K.line('hot', 3, 2.5),
      ci = K.line('dim', 80, 2.5, 0.8),
      v = K.arrow('cool', 'v'),
      a = K.arrow('hot', 'a');
    K.rod([-0.28, C[1] - 0.29, 0], [-0.28, C[1] + 0.29, 0], 0.005, 'steel');
    K.box(0.06, 0.004, 0.02, 'brass', [-0.28, C[1], 0]);
    const S = K.screen(1.0, 0.64, [0.5, C[1], -0.12], (g, W, H, t) => {
      const t0 = Math.max(0, t - 6),
        Q = K.axes(g, W, H, { x: [t0, t0 + 8], y: [-27, 27], xl: 't (s)', yl: 'x (cm)', nx: 8, ny: 6 });
      Q.plot((u) => x(u) * 100, t0, t0 + 8, 'cool', 2, [8, 8]);
      Q.plot((u) => x(u) * 100, t0, t, 'cool', 6);
      Q.dot(t, x(t) * 100, 'brass', 12);
    });
    return {
      draw(t) {
        const A = p.A / 100,
          q = ph(t),
          y = A * Math.cos(q),
          P = [C[0] - A * Math.sin(q), C[1] + y, 0.02];
        b.position.set(...P);
        K.span(R, [C[0], C[1], 0.02], P);
        m.position.set(-0.28, C[1] + y, 0);
        pr.set([P, [-0.28, C[1] + y, 0]]);
        ci.set(range(73, (i) => [C[0] + A * Math.cos((i * TAU) / 72), C[1] + A * Math.sin((i * TAU) / 72), 0.004]));
        v.set([-0.235, C[1] + y, 0.02], [0, -Math.sin(q) * 0.2, 0]);
        a.set([-0.33, C[1] + y, 0.02], [0, -Math.cos(q) * 0.2, 0]);
        S.draw(t);
      },
      out: (t) => [
        ['Li độ', n(x(t) * 100, 1), 'cm'],
        ['Vận tốc', n(-p.A * w() * Math.sin(ph(t)), 1), 'cm/s'],
        ['Gia tốc', n(-p.A * w() ** 2 * Math.cos(ph(t)), 1), 'cm/s²'],
      ],
      calc: (t) => [
        ['Tần số góc', 'ω = {2π|T}', `{2π|${n(p.T, 1)}}`, n(w(), 2) + ' rad/s'],
        ['Li độ', 'x = Acos(ωt + φ)', `${n(p.A, 1)}·cos(${n(w(), 2)}·${n(t, 2)} + ${n(p.f * RAD, 2)})`, n(x(t) * 100, 1) + ' cm'],
        ['Vận tốc', 'v = −ωAsin(ωt + φ)', '', n(-p.A * w() * Math.sin(ph(t)), 1) + ' cm/s'],
        ['Tốc độ cực đại', 'v_{max} = ωA', `${n(w(), 2)}·${n(p.A, 1)}`, n(p.A * w(), 1) + ' cm/s'],
        ['Gia tốc', 'a = −ω^2x', `−${n(w(), 2)}^2·(${n(x(t) * 100, 1)})`, n(-(w() ** 2) * x(t) * 100, 1) + ' cm/s²'],
      ],
    };
  },
};

export const resonance = {
  t: 'Dao động tắt dần, cưỡng bức, cộng hưởng',
  f: 'A lớn nhất khi f = f_0',
  hint: 'Chỉnh tần số ngoại lực đến gần tần số riêng, rồi giảm lực cản.',
  box: [[0.05, 0.56, 0], 1.0, 0.62],
  at: 9,
  p: [
    ['f', 'Tần số ngoại lực', 'Hz', 0, 3, 0.01, 1.2],
    ['k', 'Độ cứng lò xo', 'N/m', 5, 40, 0.5, 12],
    ['m', 'Khối lượng', 'g', 50, 500, 10, 200],
    ['b', 'Hệ số cản', 'N·s/m', 0.02, 1, 0.01, 0.15],
  ],
  run(K, p) {
    let x = 0,
      v = 0,
      ph = 0,
      am = 0;
    const Y = 1.08,
      A0 = 0.02,
      l0 = 0.42;
    K.stand([-0.55, Y, 0], -0.2, -0.16);
    const ec = K.cyl(0.05, 0.02, 'brass', [-0.55, Y, -0.03]);
    ec.rotation.x = Math.PI / 2;
    const c = K.coil(0.03, 18, 0.0026, 'spring'),
      M = K.cyl(0.045, 0.08, 'c1'),
      bar = K.box(0.09, 0.012, 0.03, 'steel'),
      tr = K.line('hot', 200, 5),
      hist = [];
    const f0 = () => Math.sqrt(p.k / (p.m / 1000)) / TAU,
      Af = (f) => {
        const m = p.m / 1000,
          w = TAU * f;
        return (p.k * A0) / Math.hypot(p.k - m * w * w, p.b * w);
      };
    const S = K.screen(1.0, 0.66, [0.5, 0.64, -0.18], (g, W, H) => {
      let mx = 0;
      for (let i = 0; i <= 150; i++) mx = Math.max(mx, Af(i / 50));
      const Q = K.axes(g, W, H, { x: [0, 3], y: [0, mx * 112], xl: 'f (Hz)', yl: 'Biên độ (cm)', nx: 6 });
      Q.plot((f) => Af(f) * 100, 0, 3, 'cool', 5);
      g.strokeStyle = K.c('brass');
      g.setLineDash([8, 8]);
      g.lineWidth = 2.5;
      g.beginPath();
      g.moveTo(Q.X(f0()), Q.Y(0));
      g.lineTo(Q.X(f0()), Q.Y(mx * 112));
      g.stroke();
      g.setLineDash([]);
      Q.text('f₀', f0() + 0.05, mx * 108, 'brass');
      Q.dot(p.f, Af(p.f) * 100, 'hot', 13);
    });
    return {
      free: true,
      step(dt) {
        const m = p.m / 1000;
        ph += TAU * p.f * dt;
        v += ((p.k * (A0 * Math.sin(ph) - x) - p.b * v) / m) * dt;
        x += v * dt;
        am = Math.max(am * (1 - dt * 0.6), Math.abs(x));
      },
      draw(t) {
        const s = 0.3 / Math.max(0.3, Af(p.f), am),
          top = Y - 0.03 + A0 * Math.sin(ph) * s,
          y = Y - l0 + x * s;
        bar.position.set(-0.55, top, 0);
        c.scale.y = Math.max(0.05, top - y);
        c.position.set(-0.55, (top + y) / 2, 0);
        M.position.set(-0.55, y - 0.04, 0);
        hist.push(y - 0.04);
        if (hist.length > 160) hist.shift();
        tr.set(
          hist.map((h, i) => [-0.55 + (hist.length - i) * 0.0034, h, 0]),
          hist.map((_, i) => i / hist.length),
        );
        S.draw();
      },
      out: () => [
        ['Tần số riêng', n(f0(), 2), 'Hz'],
        ['Biên độ ổn định', n(Af(p.f) * 100, 1), 'cm'],
        ['Li độ', n(x * 100, 1), 'cm'],
      ],
      calc: () => {
        const m = p.m / 1000,
          w = TAU * p.f;
        return [
          ['Tần số riêng', 'f_0 = {1|2π}√[{k|m}]', `{1|2π}√[{${n(p.k, 1)}|${n(m, 2)}}]`, n(f0(), 2) + ' Hz'],
          [
            'Biên độ cưỡng bức',
            'A = {kA_0|√[(k − mω^2)^2 + (bω)^2]}',
            `kA_0 = ${n(p.k * A0, 2)} N; ω = ${n(w, 2)} rad/s`,
            n(Af(p.f) * 100, 1) + ' cm',
          ],
          [
            'Biên độ khi cộng hưởng',
            'A_{ch} ≈ {kA_0|bω_0}',
            `{${n(p.k * A0, 2)}|${n(p.b, 2)}·${n(TAU * f0(), 2)}}`,
            n(((p.k * A0) / (p.b * TAU * f0())) * 100, 1) + ' cm',
          ],
          ['Đặt f = 0 rồi kéo lực cản', 'dao động tắt dần', '', ''],
        ];
      },
    };
  },
};

export const wave = {
  t: 'Sóng ngang và sóng dọc',
  f: 'λ = vT = {v|f}',
  hint: 'Theo dõi phần tử màu cam. Nó có đi theo sóng không?',
  box: [[0, 0.42, 0], 1.12, 0.45],
  p: [
    [
      'k',
      'Loại sóng',
      [
        [0, 'Sóng ngang'],
        [1, 'Sóng dọc'],
      ],
      0,
    ],
    ['f', 'Tần số', 'Hz', 0.2, 3, 0.05, 1],
    ['v', 'Tốc độ truyền sóng', 'm/s', 0.2, 2, 0.05, 0.8],
    ['A', 'Biên độ', 'cm', 1, 10, 0.5, 7],
  ],
  run(K, p) {
    const N = 97,
      L = 2.3,
      d = K.dots(N * (p.k ? 5 : 1), p.k ? 0.011 : 0.013, 'cool', { glow: 1.15 }),
      Y = 0.45;
    for (let i = 0; i < d.count; i++) if (Math.floor(i / (p.k ? 5 : 1)) % 48 === 24) d.tint(i, 'hot');
    const s = K.line('cool', N, 3, 0.7),
      a = K.line('brass', 2, 3),
      b1 = K.line('brass', 2, 3),
      b2 = K.line('brass', 2, 3),
      lb = K.label('λ', [0, 0, 0], { color: 'brass', bold: true }),
      V = K.arrow('green', 'v');
    K.box(0.05, 0.2, 0.05, 'iron', [-L / 2 - 0.05, Y, 0]);
    return {
      draw(t) {
        const w = TAU * p.f,
          k = w / p.v,
          A = p.A / 100,
          u = (x) => (x > p.v * t ? 0 : A * Math.sin(w * t - k * x)),
          P = [];
        for (let i = 0; i < N; i++) {
          const x = (i / (N - 1)) * L,
            q = u(x);
          if (p.k) for (let j = 0; j < 5; j++) d.at(i * 5 + j, x - L / 2 + q * 0.42, Y + (j - 2) * 0.045, 0);
          else {
            d.at(i, x - L / 2, Y + q, 0);
            P.push([x - L / 2, Y + q, 0]);
          }
        }
        d.done();
        if (!p.k) s.set(P);
        else s.set([]);
        const lam = p.v / p.f,
          x0 = -L / 2 + 0.15,
          y = Y - 0.2,
          sh = lam < L;
        a.m.visible = lb.visible = sh;
        const e = [x0, y, 0],
          h = [x0 + lam, y, 0];
        sh
          ? (a.set([e, h]),
            b1.set([
              [x0, y - 0.02, 0],
              [x0, y + 0.02, 0],
            ]),
            b2.set([
              [x0 + lam, y - 0.02, 0],
              [x0 + lam, y + 0.02, 0],
            ]))
          : (a.set([]), b1.set([]), b2.set([]));
        lb.position.set(x0 + lam / 2, y - 0.055, 0);
        V.set([0.6, Y + 0.24, 0], [0.12 + p.v * 0.1, 0, 0]);
      },
      out: () => [
        ['Bước sóng', n(p.v / p.f, 2), 'm'],
        ['Chu kì', n(1 / p.f, 2), 's'],
      ],
      calc: () => [
        ['Chu kì', 'T = {1|f}', `{1|${n(p.f, 2)}}`, n(1 / p.f, 2) + ' s'],
        ['Bước sóng', 'λ = vT = {v|f}', `{${n(p.v, 2)}|${n(p.f, 2)}}`, n(p.v / p.f, 2) + ' m'],
        [
          'Tốc độ dao động cực đại của phần tử',
          'v_{max} = 2πfA',
          `2π·${n(p.f, 2)}·${n(p.A / 100, 3)}`,
          n((TAU * p.f * p.A) / 100, 2) + ' m/s',
        ],
        ['Phương trình sóng', 'u = Acos(2πft − {2πx|λ})', '', ''],
      ],
    };
  },
};

const BAND = [
  [1e-11, 'Tia gamma'],
  [1e-8, 'Tia X'],
  [3.8e-7, 'Tia tử ngoại'],
  [7.6e-7, 'Ánh sáng nhìn thấy'],
  [1e-3, 'Tia hồng ngoại'],
  [1, 'Sóng vi ba'],
  [1e9, 'Sóng vô tuyến'],
];
export const emwave = {
  t: 'Sóng điện từ và thang sóng',
  f: 'c = λf',
  hint: 'Kéo bước sóng qua vùng từ 380 nm đến 760 nm và nhìn màu của sóng.',
  box: [[0, 0.45, 0], 1.12, 0.4],
  el: 0.42,
  az: 0.3,
  p: [
    ['e', 'Số mũ x trong λ = 10ˣ m', '', -13, 4, 0.01, -6.28],
    ['E', 'Cường độ điện trường cực đại', 'V/m', 1, 100, 1, 60],
  ],
  run(K, p) {
    const Y = 0.56,
      N = 61,
      L = 2.1,
      lE = range(N, () => K.line('hot', 2, 2.5, 0.8)),
      lB = range(N, () => K.line('cool', 2, 2.5, 0.8)),
      cE = K.line('hot', N * 2, 5),
      cB = K.line('cool', N * 2, 5),
      ax = K.line('dim', 2, 3);
    ax.set([
      [-L / 2 - 0.05, Y, 0],
      [L / 2 + 0.1, Y, 0],
    ]);
    const c = K.arrow('green', 'c');
    c.set([L / 2 - 0.05, Y, 0], [0.24, 0, 0]);
    K.label('E', [-L / 2 - 0.08, Y + 0.25, 0], { color: 'hot', bold: true });
    K.label('B', [-L / 2 - 0.02, Y, 0.28], { color: 'cool', bold: true });
    const bar = K.screen(
      2.1,
      0.2,
      [0, 0.13, 0.12],
      (g, W, H) => {
        const X = (l) => ((l + 13) / 17) * W;
        let a = -13;
        BAND.forEach(([m, s], i) => {
          const b = Math.min(4, Math.log10(m));
          g.fillStyle = i % 2 ? (K.dark ? '#1c2c33' : '#e6ebe7') : K.dark ? '#152228' : '#f4f6f3';
          g.fillRect(X(a), 0, X(b) - X(a), H);
          if (i !== 3) {
            g.fillStyle = K.C.ink;
            g.font = '600 25px "Be Vietnam Pro",sans-serif';
            g.textAlign = 'center';
            g.fillText(s, (X(a) + X(b)) / 2, H * 0.42);
          }
          a = b;
        });
        for (let q = 380; q < 760; q += 4) {
          const [r, gg, b] = light(q);
          g.fillStyle = `rgb(${r * 255},${gg * 255},${b * 255})`;
          g.fillRect(X(Math.log10(q * 1e-9)) - 0.5, 0, 3, H);
        }
        g.fillStyle = K.C.dim;
        g.font = '500 20px "Be Vietnam Pro",sans-serif';
        for (let q = -12; q <= 3; q += 3) g.fillText(`10${String(q).replace(/./g, (c) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[c] || '⁻')} m`, X(q), H * 0.78);
        g.fillStyle = K.c('brass');
        g.fillRect(X(p.e) - 3, 0, 6, H);
      },
      1400,
    );
    const lam = () => 10 ** p.e,
      nm = () => BAND.find(([m]) => lam() < m)?.[1] || 'Sóng vô tuyến';
    return {
      draw(t) {
        const A = 0.08 + 0.2 * (p.E / 100),
          l = lam() * 1e9,
          vis = l > 380 && l < 760,
          f = (x) => Math.sin(9 * x - 3.2 * t),
          col = vis ? light(l) : null;
        for (const [s, k] of [...lE.map((q) => [q, 'hot']), [cE, 'hot']]) {
          const u = s.m.material.uniforms.slow.value;
          col ? u.setRGB(...col).multiplyScalar(K.dark ? 1.8 : 0.9) : u.set(K.c(k)).multiplyScalar(K.dark ? 1.1 : 1);
        }
        const E = [],
          B = [];
        for (let i = 0; i < N * 2; i++) {
          const x = -L / 2 + (i / (N * 2 - 1)) * L,
            q = f(x) * A;
          E.push([x, Y + q, 0]);
          B.push([x, Y, q]);
          if (!(i % 2)) {
            lE[i / 2].set([
              [x, Y, 0],
              [x, Y + q, 0],
            ]);
            lB[i / 2].set([
              [x, Y, 0],
              [x, Y, q],
            ]);
          }
        }
        cE.set(E);
        cB.set(B);
        if (this.lk !== p.e) {
          this.lk = p.e;
          bar.draw();
        }
        if (!bar.ok) {
          bar.ok = 1;
          bar.draw();
        }
      },
      out: () => [
        [nm(), '', ''],
        ['Bước sóng', n(lam()), 'm'],
        ['Tần số', n(3e8 / lam()), 'Hz'],
      ],
      calc: () => [
        ['Bước sóng', 'λ = 10^x', `10^{${n(p.e, 2)}}`, n(lam()) + ' m'],
        ['Tần số', 'f = {c|λ}', `{3·10^8|${n(lam())}}`, n(3e8 / lam()) + ' Hz'],
        ['Cảm ứng từ cực đại', 'B_0 = {E_0|c}', `{${p.E}|3·10^8}`, n(p.E / 3e8) + ' T'],
        ['Năng lượng một photon', 'ε = {hc|λ}', '', n((6.626e-34 * 3e8) / lam() / QE) + ' eV'],
      ],
    };
  },
};

export const interference = {
  t: 'Giao thoa sóng nước',
  f: 'd_2 − d_1 = kλ: cực đại',
  hint: 'Tăng khoảng cách hai nguồn. Số đường cực đại thay đổi thế nào?',
  box: [[0, 0.2, 0], 0.7, 0.25],
  el: 0.75,
  at: 6,
  p: [
    ['f', 'Tần số', 'Hz', 5, 30, 0.5, 15],
    ['v', 'Tốc độ truyền sóng', 'cm/s', 15, 60, 1, 30],
    ['d', 'Khoảng cách hai nguồn', 'cm', 2, 16, 0.1, 9],
  ],
  run(K, p) {
    const s = 0.045,
      Y = 0.16;
    K.box(1.72, 0.06, 1.02, K.glass('#3fb7c9', 0.1), [0, 0.09, 0]);
    const W = K.surface(1.68, 0.98, 136, 80, [0, Y, 0], ['#021217', '#2f93a8'], 0.05),
      a = K.rod([0, 0, 0], [0, 1, 0], 0.006, 'brass'),
      b = K.rod([0, 0, 0], [0, 1, 0], 0.006, 'brass'),
      br = K.box(1, 0.02, 0.02, 'iron'),
      la = K.label('S_1', [0, 0, 0]),
      lb = K.label('S_2', [0, 0, 0]),
      H = range(9, () => [K.line('brass', 60, 3.5), K.line('brass', 60, 3.5)]);
    let key = '';
    const lam = () => p.v / p.f,
      cnt = () => 2 * Math.ceil(p.d / lam() - 1e-9) - 1;
    return {
      draw(t) {
        const w = TAU * Math.min(p.f, 30) * 0.06,
          k = TAU / (lam() * s),
          x = (p.d * s) / 2,
          cut = (r) => clamp(((w * t) / k - r) * 12, 0, 1);
        W.set((X, Z) => {
          const r1 = Math.sqrt((X + x) ** 2 + Z * Z),
            r2 = Math.sqrt((X - x) ** 2 + Z * Z),
            g = (r) => (cut(r) * Math.sin(w * t - k * r)) / Math.sqrt(1 + r * 9);
          return 0.021 * (g(r1) + g(r2));
        });
        const y = 0.018 * Math.sin(w * t);
        K.span(a, [-x, Y + y, 0], [-x, 0.42 + y, 0]);
        K.span(b, [x, Y + y, 0], [x, 0.42 + y, 0]);
        br.scale.x = p.d * s + 0.06;
        br.position.set(0, 0.42 + y, 0);
        la.position.set(-x, 0.49, 0);
        lb.position.set(x, 0.49, 0);
        // các đường cực đại chỉ đổi khi đổi thông số
        if (key === (key = `${p.f},${p.v},${p.d}`)) return;
        H.forEach(([q, r], i) => {
          const D = i * lam() * s,
            c = x;
          if (D >= 2 * c) return (q.set([]), r.set([]));
          const A = D / 2,
            B = Math.sqrt(c * c - A * A),
            P = range(41, (_, u) => {
              const z = (u - 0.5) * 0.96;
              return [A * Math.sqrt(1 + (z * z) / (B * B)), Y + 0.05, z];
            }).filter((e) => Math.abs(e[0]) < 0.83);
          q.set(P);
          r.set(i ? P.map((e) => [-e[0], e[1], e[2]]) : []);
        });
      },
      out: () => [
        ['Bước sóng', n(lam(), 2), 'cm'],
        ['Số cực đại giữa hai nguồn', String(cnt()), ''],
      ],
      calc: () => [
        ['Bước sóng', 'λ = {v|f}', `{${p.v}|${n(p.f, 1)}}`, n(lam(), 2) + ' cm'],
        [
          'Điều kiện cực đại trên đoạn S₁S₂',
          '−{S_1S_2|λ} < k < {S_1S_2|λ}',
          `∣k∣ < {${n(p.d, 1)}|${n(lam(), 2)}} = ${n(p.d / lam(), 2)}`,
          cnt() + ' điểm',
        ],
        ['Khoảng cách hai cực đại liền nhau', 'i = {λ|2}', `{${n(lam(), 2)}|2}`, n(lam() / 2, 2) + ' cm'],
        ['Điểm M dao động mạnh nhất', 'd_2 − d_1 = kλ', '', 'đường màu đồng'],
      ],
    };
  },
};

export const young = {
  t: 'Giao thoa ánh sáng qua khe Young',
  f: 'i = {λD|a}',
  hint: 'Đổi từ ánh sáng tím sang đỏ. Các vân giãn ra hay co lại?',
  box: [[0.05, 0.52, 0], 1.12, 0.56],
  p: [
    ['l', 'Bước sóng', 'nm', 380, 760, 1, 600],
    ['a', 'Khoảng cách hai khe', 'mm', 0.1, 2, 0.05, 0.5],
    ['D', 'Khoảng cách đến màn', 'm', 0.5, 3, 0.05, 1.5],
  ],
  run(K, p) {
    const Y = 0.42;
    K.box(0.26, 0.09, 0.09, 'iron', [-1.0, Y, 0]);
    K.cyl(0.03, 0.05, 'brass', [-0.86, Y, 0]).rotation.z = Math.PI / 2;
    K.rod([-1, 0, 0], [-1, Y - 0.04, 0], 0.01);
    K.box(0.16, 0.014, 0.14, 'iron', [-1, 0.007, 0]);
    const sl = K.add(new K.g.constructor(), [-0.5, Y, 0]);
    for (const [y, h] of [
      [0.115, 0.17],
      [0, 0.03],
      [-0.115, 0.17],
    ])
      sl.add(K.box(0.01, h, 0.3, 'iron', [0, y, 0], 0.002));
    K.rod([-0.5, 0, 0], [-0.5, Y - 0.2, 0], 0.007);
    const m = K.glow('#ffffff', 1.8),
      beam = K.cyl(0.006, 0.36, m, [-0.68, Y, 0]);
    beam.rotation.z = Math.PI / 2;
    beam.castShadow = false;
    const cone = range(10, () => K.line('brass', 2, 2.5, 1));
    const scr = K.screen(
      0.5,
      0.62,
      [0, 0, 0],
      (g, W, H) => {
        const i = I(),
          [r, gg, b] = light(p.l);
        for (let y = 0; y < H; y++) {
          const mm = ((y / H) * 2 - 1) * 10,
            k = Math.cos((Math.PI * mm) / i) ** 2 * (0.35 + 0.65 * Math.exp(-((mm / 9) ** 2)));
          g.fillStyle = `rgb(${r * k * 255},${gg * k * 255},${b * k * 255})`;
          g.fillRect(0, y, W, 1);
        }
      },
      300,
    );
    scr.rotation.y = scr.frame.rotation.y = -1.15;
    const zoom = K.screen(0.66, 0.5, [0.72, 0.86, -0.42], (g, W, H) => {
      const i = I(),
        Q = K.axes(g, W, H, { x: [-3 * i, 3 * i], y: [0, 1.15], xl: 'x (mm)', yl: 'Cường độ sáng', nx: 6, ny: 2 }),
        [r, gg, b] = light(p.l);
      Q.plot((x) => Math.cos((Math.PI * x) / i) ** 2, -3 * i, 3 * i, K.dark ? `rgb(${r * 255},${gg * 255},${b * 255})` : 'ink', 5);
      for (let k = -2; k <= 2; k++) Q.text(String(k), k * i, 1.08, 'brass', 'center');
    });
    const I = () => ((p.l * 1e-9 * p.D) / (p.a * 1e-3)) * 1e3;
    let key;
    return {
      still: true,
      draw() {
        const q = p.l + '|' + p.a + '|' + p.D,
          x = -0.42 + (p.D / 3) * 1.02;
        if (q === key) return;
        key = q;
        m.color.setRGB(...light(p.l)).multiplyScalar(K.dark ? 2.2 : 1);
        scr.position.set(x, Y, 0);
        scr.frame.position.set(x + 0.008, Y, -0.004);
        scr.draw();
        zoom.draw();
        cone.forEach((s, i) => {
          s.m.material.uniforms.slow.value.setRGB(...light(p.l)).multiplyScalar(K.dark ? 0.9 : 0.8);
          s.set(
            [
              [-0.49, Y + (i % 2 ? 0.022 : -0.022), 0],
              [x, Y + (Math.floor(i / 2) - 2) * 0.12, 0],
            ],
            [1, 0.25],
          );
        });
      },
      out: () => [
        ['Khoảng vân', n(I(), 2), 'mm'],
        ['Vân sáng bậc 3', n(3 * I(), 2), 'mm'],
      ],
      calc: () => [
        ['Khoảng vân', 'i = {λD|a}', `{${n(p.l / 1000, 3)}·10^{−6}·${n(p.D, 2)}|${n(p.a, 2)}·10^{−3}}`, n(I(), 2) + ' mm'],
        ['Vân sáng bậc k', 'x_s = ki', `3·${n(I(), 2)}`, n(3 * I(), 2) + ' mm (k = 3)'],
        ['Vân tối thứ 3', 'x_t = (k + ½)i', `2,5·${n(I(), 2)}`, n(2.5 * I(), 2) + ' mm'],
        ['Đo ngược bước sóng', 'λ = {ia|D}', '', p.l + ' nm'],
      ],
    };
  },
};

export const standing = {
  t: 'Sóng dừng trên dây',
  f: 'L = n{λ|2}',
  hint: 'Tăng dần tần số. Dây chỉ rung mạnh ở một số tần số nhất định.',
  box: [[0, 0.45, 0], 1.1, 0.46],
  p: [
    [
      'k',
      'Hai đầu dây',
      [
        [0, 'Hai đầu cố định'],
        [1, 'Một đầu tự do'],
      ],
      0,
    ],
    ['f', 'Tần số', 'Hz', 5, 120, 0.5, 60],
    ['v', 'Tốc độ truyền sóng', 'm/s', 10, 80, 1, 40],
    ['L', 'Chiều dài dây', 'm', 0.6, 2, 0.05, 1],
  ],
  run(K, p) {
    const Y = 0.46,
      X0 = -0.95,
      X1 = 0.95;
    K.box(0.08, 0.2, 0.1, 'iron', [X0 - 0.06, 0.1, 0]);
    K.rod([X0, 0.2, 0], [X0, Y, 0], 0.007);
    K.rod([X1, 0, 0], [X1, Y + (p.k ? 0.32 : 0.02), 0], 0.007);
    if (p.k) K.ring(0.016, 0.003, 'brass', [X1, Y, 0]).rotation.x = Math.PI / 2;
    else K.box(0.03, 0.03, 0.03, 'brass', [X1, Y, 0]);
    const s = K.line('cool', 240, 6),
      g1 = K.line('cool', 240, 2.5, 0.5),
      g2 = K.line('cool', 240, 2.5, 0.5),
      nd = K.dots(40, 0.012, 'hot', { glow: 1.3 }),
      lam = () => p.v / p.f,
      kk = () => TAU / lam(),
      D = () => Math.abs(p.k ? Math.cos(kk() * p.L) : Math.sin(kk() * p.L)),
      num = () => (p.k ? (2 * p.L) / lam() - 0.5 : (2 * p.L) / lam()),
      near = () => Math.max(p.k ? 0 : 1, Math.round(num())),
      fn = (m) => (p.k ? ((m + 0.5) * p.v) / (2 * p.L) : (m * p.v) / (2 * p.L));
    return {
      draw(t) {
        const A = Math.min(0.26, 0.016 / Math.max(D(), 0.02)),
          k = kk(),
          S = (x) => (p.k ? Math.cos(k * (p.L - x)) : Math.sin(k * (p.L - x))),
          w = Math.cos(t * 9),
          P = (q) => range(200, (_, u) => [X0 + u * (X1 - X0), Y + A * q * S(u * p.L), 0]);
        s.set(P(w));
        g1.set(
          P(1),
          range(200, () => 0.6),
        );
        g2.set(
          P(-1),
          range(200, () => 0.6),
        );
        let c = 0;
        for (let i = 0; i < 40; i++) {
          const x = p.L - (p.k ? ((i + 0.5) * lam()) / 2 : (i * lam()) / 2);
          if (x > -1e-6) nd.at(c++, X0 + (Math.max(0, x) / p.L) * (X1 - X0), Y, 0);
        }
        nd.done(c);
      },
      out: () => [
        ['Bước sóng', n(lam(), 2), 'm'],
        ['Trạng thái', D() < 0.09 ? 'sóng dừng ổn định' : 'chưa cộng hưởng', ''],
        ['Tần số cộng hưởng gần nhất', n(fn(near()), 1), 'Hz'],
      ],
      calc: () => [
        ['Bước sóng', 'λ = {v|f}', `{${p.v}|${n(p.f, 1)}}`, n(lam(), 3) + ' m'],
        ['Số nửa bước sóng trên dây', '{L|λ/2}', `{${n(p.L, 2)}|${n(lam() / 2, 3)}}`, n((2 * p.L) / lam(), 2)],
        [
          'Điều kiện sóng dừng',
          p.k ? 'L = (2n + 1){λ|4}' : 'L = n{λ|2}',
          '',
          p.k ? 'nút ở đầu cố định, bụng ở đầu tự do' : 'hai đầu là nút',
        ],
        [
          'Tần số cộng hưởng gần nhất',
          p.k ? 'f = (2n + 1){v|4L}' : 'f = n{v|2L}',
          p.k ? `${2 * near() + 1}·{${p.v}|4·${n(p.L, 2)}}` : `${near()}·{${p.v}|2·${n(p.L, 2)}}`,
          n(fn(near()), 1) + ' Hz',
        ],
      ],
    };
  },
};

export const sound = {
  t: 'Đo tốc độ truyền âm bằng ống cộng hưởng',
  f: 'v = 2f(l_2 − l_1)',
  hint: 'Kéo dài cột khí cho đến khi âm to lên lần đầu, ghi lại, rồi tìm lần thứ hai.',
  box: [[0.05, 0.6, 0], 0.95, 0.66],
  p: [
    ['f', 'Tần số âm thoa', 'Hz', 256, 1024, 1, 512],
    ['l', 'Chiều dài cột khí', 'cm', 5, 90, 0.2, 16.6],
    ['T', 'Nhiệt độ không khí', '°C', 0, 40, 1, 20],
  ],
  run(K, p) {
    const X = -0.5,
      top = 1.0,
      r = 0.055,
      v = () => 331.3 * Math.sqrt(1 + p.T / 273.15),
      lam = () => v() / p.f,
      l = () => p.l / 100,
      D = () => 1 / Math.hypot(Math.cos((TAU / lam()) * l()), 0.06),
      first = () => (lam() / 4) * 100;
    K.cyl(r, 0.96, K.glass('#cfeef4', 0.16), [X, 0.52, 0], r, true);
    K.cyl(0.1, 0.03, 'iron', [X, 0.015, 0]);
    const w = K.cyl(r * 0.95, 1, K.glass('#2b9fc0', 0.55)),
      fk = K.add(new K.g.constructor(), [X, top + 0.07, 0]);
    for (const s of [-1, 1]) fk.add(K.box(0.14, 0.012, 0.02, 'steel', [0.02, s * 0.022, 0]));
    fk.add(K.box(0.02, 0.056, 0.02, 'steel', [0.09, 0, 0]), K.rod([0.09, 0, 0], [0.22, 0, 0], 0.007));
    const N = 260,
      d = K.dots(N, 0.0052, 'brass', { glow: 1.1, seg: 8 }),
      R = dice(5),
      P = range(N, () => {
        const a = R() * TAU,
          q = Math.sqrt(R()) * r * 0.85;
        return [Math.cos(a) * q, R(), Math.sin(a) * q];
      }),
      en = [K.line('hot', 60, 4), K.line('hot', 60, 4)];
    const S = K.screen(0.95, 0.62, [0.52, 0.66, -0.2], (g, W, H) => {
      const Q = K.axes(g, W, H, { x: [0, 90], y: [0, 18], xl: 'l (cm)', yl: 'Độ to', nx: 9, ny: 3 });
      Q.plot((q) => 1 / Math.hypot(Math.cos(((TAU / lam()) * q) / 100), 0.06), 0, 90, 'cool', 5);
      Q.dot(p.l, D(), 'hot', 13);
    });
    let key;
    return {
      draw(t) {
        const a = 0.028 * Math.min(1, D() / 14),
          y0 = top - l(),
          k = TAU / lam();
        w.scale.y = Math.max(0.01, y0 - 0.03);
        w.position.set(X, (y0 + 0.03) / 2, 0);
        P.forEach(([x, u, z], i) => {
          const y = y0 + u * l();
          d.at(i, X + x, y + a * Math.sin(k * (y - y0)) * Math.cos(t * 14), z);
        });
        d.done();
        en.forEach((s, i) =>
          s.set(range(60, (_, u) => [X + (i ? 1 : -1) * (r * 0.9) * Math.sin(k * u * l()) * Math.min(1, D() / 9), y0 + u * l(), 0.01])),
        );
        fk.children[0].position.y = -0.022 + 0.003 * Math.sin(t * 60);
        const q = [p.f, p.l, p.T].join();
        if (q !== key) {
          key = q;
          S.draw();
        }
      },
      out: () => [
        ['Bước sóng', n(lam() * 100, 1), 'cm'],
        ['Độ to', D() > 8 ? 'cộng hưởng' : 'nhỏ', ''],
        ['Tốc độ truyền âm', n(v(), 1), 'm/s'],
      ],
      calc: () => [
        ['Cộng hưởng lần thứ nhất', 'l_1 = {λ|4}', `{${n(lam() * 100, 1)}|4}`, n(first(), 1) + ' cm'],
        ['Cộng hưởng lần thứ hai', 'l_2 = {3λ|4}', '', n(3 * first(), 1) + ' cm'],
        ['Bước sóng', 'λ = 2(l_2 − l_1)', `2·(${n(3 * first(), 1)} − ${n(first(), 1)})`, n(lam() * 100, 1) + ' cm'],
        ['Tốc độ truyền âm', 'v = λf', `${n(lam(), 3)}·${p.f}`, n(v(), 1) + ' m/s'],
        ['Theo nhiệt độ', 'v = 331√[1 + {t|273}]', `t = ${p.T} °C`, ''],
      ],
    };
  },
};

export const efield = {
  t: 'Lực Coulomb và điện trường',
  f: 'F = k{∣q_1q_2∣|r^2},  E = k{∣q∣|r^2}',
  hint: 'Nắm kéo từng điện tích. Đổi dấu một điện tích để đường sức nối lại với nhau.',
  box: [[0, 0.6, 0], 1.0, 0.6],
  p: [
    ['a', 'Điện tích q₁', 'nC', -10, 10, 0.5, 6],
    ['b', 'Điện tích q₂', 'nC', -10, 10, 0.5, -6],
    ['r', 'Khoảng cách', 'cm', 5, 30, 0.1, 14],
  ],
  run(K, p) {
    const Y = 0.62,
      s = 0.05,
      mk = () => {
        const o = K.ball(0.05, K.paint('#ffffff', { roughness: 0.2 }), [0, Y, 0]);
        o.sg = K.label('+', [0, 0, 0], { size: 0.07, color: '#ffffff' });
        return o;
      },
      A = mk(),
      B = mk(),
      L = range(54, () => K.line('brass', 150, 2.6, 0.9)),
      fl = K.dots(54 * 3, 0.0075, 'brass', { glow: 1.9, seg: 8 }),
      FA = K.arrow('hot', 'F'),
      FB = K.arrow('hot', 'F');
    const x = () => (p.r * s) / 2;
    K.drag(A, (q) => {
      p.r = clamp(Math.round(((-2 * q[0]) / s) * 10) / 10, 5, 30);
    });
    K.drag(B, (q) => {
      p.r = clamp(Math.round(((2 * q[0]) / s) * 10) / 10, 5, 30);
    });
    let key,
      paths = [];
    const trace = () => {
      paths = [];
      const h = x(),
        Q = [
          [-h, p.a],
          [h, p.b],
        ].filter((q) => q[1]),
        M = Math.max(...Q.map((q) => Math.abs(q[1])), 1e-9),
        per = 9;
      const src = Q.length === 2 && p.a * p.b < 0 ? [Math.abs(p.a) >= Math.abs(p.b) ? 0 : 1] : Q.map((_, i) => i);
      for (const i of src) {
        const [qx, q] = Q[i],
          sg = Math.sign(q),
          ln = Math.max(3, Math.round((per * Math.abs(q)) / M));
        for (const pl of [0, 60, 120])
          for (let j = 0; j < ln; j++) {
            const a0 = ((j + 0.5) / ln) * TAU;
            let u = qx + 0.052 * Math.cos(a0),
              w = 0.052 * Math.sin(a0);
            const P = [[u, w]];
            for (let c = 0; c < 145; c++) {
              const fE = (X, Z) => {
                let ex = 0,
                  ey = 0;
                for (const [cx, cq] of Q) {
                  const dx = X - cx,
                    d3 = (dx * dx + Z * Z) ** 1.5 + 1e-9;
                  ex += (cq * dx) / d3;
                  ey += (cq * Z) / d3;
                }
                const m = Math.hypot(ex, ey) || 1;
                return [(sg * ex) / m, (sg * ey) / m];
              };
              const st = 0.02,
                [e1, e2] = fE(u, w),
                [f1, f2] = fE(u + (e1 * st) / 2, w + (e2 * st) / 2);
              u += f1 * st;
              w += f2 * st;
              P.push([u, w]);
              if (Q.some(([cx], z) => z !== i && Math.hypot(u - cx, w) < 0.05)) break;
              if (Math.hypot(u, w) > 0.95) break;
            }
            const c = Math.cos(pl * RAD),
              d = Math.sin(pl * RAD),
              W = P.map(([a, b]) => [a, Y + b * c, b * d]);
            if (sg < 0) W.reverse();
            paths.push(W);
          }
      }
      L.forEach((l, i) => {
        const W = paths[i];
        l.set(
          W || [],
          W && W.map((e) => clamp(1.25 - Math.hypot(e[0], e[1] - Y, e[2]) * 1.05, 0, 1) * (Math.abs(e[2]) < 0.002 ? 1 : 0.55)),
        );
      });
    };
    const F = () => (KE * Math.abs(p.a * p.b) * 1e-18) / (p.r / 100) ** 2,
      Em = () => (KE * (p.a - p.b) * 1e-9) / (p.r / 200) ** 2;
    return {
      free: true,
      step() {},
      draw(t) {
        const h = x();
        [
          [A, -h, p.a],
          [B, h, p.b],
        ].forEach(([o, X, q]) => {
          o.position.x = X;
          o.scale.setScalar(0.6 + 0.4 * Math.cbrt(Math.abs(q) / 6));
          o.material.color.set(q > 0 ? '#d8432a' : q < 0 ? '#2d6fd0' : '#8a9496');
          o.sg.position.set(X, Y, 0.06);
          o.sg.say(q > 0 ? '+' : q < 0 ? '−' : '0');
        });
        const k = [p.a, p.b, p.r].join();
        if (k !== key) {
          key = k;
          trace();
        }
        let c = 0;
        paths.forEach((W, i) => {
          for (let j = 0; j < 3 && c < fl.instanceMatrix.count; j++) {
            const u = ((t * 0.16 + j / 3 + i * 0.137) % 1) * (W.length - 1),
              a = W[Math.floor(u)];
            if (Math.hypot(a[0], a[1] - Y) < 0.85) fl.at(c++, ...a);
          }
        });
        fl.done(c);
        const sg = p.a * p.b < 0 ? 1 : -1,
          f = F() ? clamp(0.1 + 0.05 * Math.log10(F() / 1e-6), 0.05, 0.34) : 0;
        FA.set([-h, Y, 0.06], [sg * f, 0, 0]);
        FB.set([h, Y, 0.06], [-sg * f, 0, 0]);
      },
      out: () => [
        ['Lực tương tác', n(F()), 'N'],
        [p.a * p.b < 0 ? 'Hai điện tích hút nhau' : p.a * p.b > 0 ? 'Hai điện tích đẩy nhau' : 'Không có lực', '', ''],
        ['Cường độ điện trường tại trung điểm', n(Math.abs(Em())), 'V/m'],
      ],
      calc: () => [
        [
          'Lực Coulomb',
          'F = k{∣q_1q_2∣|r^2}',
          `9·10^9·{${n(Math.abs(p.a), 1)}·${n(Math.abs(p.b), 1)}·10^{−18}|${n(p.r / 100, 3)}^2}`,
          n(F()) + ' N',
        ],
        ['Do q₁ gây ra tại trung điểm', 'E_1 = k{∣q_1∣|(r/2)^2}', '', n((KE * Math.abs(p.a) * 1e-9) / (p.r / 200) ** 2) + ' V/m'],
        ['Do q₂ gây ra tại trung điểm', 'E_2 = k{∣q_2∣|(r/2)^2}', '', n((KE * Math.abs(p.b) * 1e-9) / (p.r / 200) ** 2) + ' V/m'],
        ['Tổng hợp', p.a * p.b < 0 ? 'E = E_1 + E_2' : 'E = ∣E_1 − E_2∣', '', n(Math.abs(Em())) + ' V/m'],
      ],
    };
  },
};

export const plates = {
  t: 'Điện trường đều và chuyển động của electron',
  f: 'E = {U|d},  a = {eU|md}',
  hint: 'Tăng hiệu điện thế cho đến khi electron chạm bản tụ.',
  box: [[0, 0.52, 0], 1.0, 0.5],
  p: [
    ['U', 'Hiệu điện thế', 'V', -300, 300, 1, 60, 1],
    ['d', 'Khoảng cách hai bản', 'cm', 2, 8, 0.1, 5, 1],
    ['v', 'Tốc độ ban đầu', '10⁶ m/s', 3, 30, 0.1, 10, 1],
    ['l', 'Chiều dài bản', 'cm', 4, 15, 0.5, 10, 1],
  ],
  run(K, p) {
    const s = 0.08,
      Y = 0.55,
      x0 = -0.75,
      h = (p.d * s) / 2,
      E = p.U / (p.d / 100),
      a = (QE * E) / ME,
      v = p.v * 1e6,
      tl = p.l / 100 / v,
      Lx = p.l * s,
      th = Math.abs(a) ? Math.sqrt(p.d / 100 / Math.abs(a)) : Infinity,
      hit = th < tl,
      y1 = (a * tl * tl) / 2,
      ts = 1.4 / (0.2 / v);
    const T = hit ? th : tl + 0.7 / s / 100 / v;
    for (const q of [1, -1]) {
      K.box(Lx, 0.012, 0.36, 'steel', [x0 + Lx / 2, Y + q * (h + 0.006), 0]);
      K.rod([x0 + Lx / 2, q > 0 ? Y + h : 0, -0.14], [x0 + Lx / 2, q > 0 ? Y + h + 0.1 : Y - h, -0.14], 0.006, 'brass');
      const n0 = 11;
      for (let i = 0; i < n0 && p.U; i++)
        K.label(q * p.U > 0 ? '+' : '−', [x0 + ((i + 0.5) / n0) * Lx, Y + q * (h + 0.045), 0.17], {
          size: 0.045,
          color: q * p.U > 0 ? 'red' : 'blue',
        });
    }
    if (p.U)
      for (let i = 0; i < 9; i++) {
        const X = x0 + ((i + 0.5) / 9) * Lx,
          up = p.U < 0 ? 1 : -1,
          l = K.line('brass', 2, 2.2, 0.7);
        l.set([
          [X, Y - up * h, -0.08],
          [X, Y + up * h, -0.08],
        ]);
        const c = K.cyl(0.01, 0.03, K.glow('brass', 0.9), [X, Y, -0.08], 0.001);
        if (up < 0) c.rotation.x = Math.PI;
      }
    const gun = K.cyl(0.03, 0.22, 'iron', [x0 - 0.2, Y, 0]);
    gun.rotation.z = Math.PI / 2;
    const e = K.ball(0.014, K.glow('cool', 2.4)),
      tr = K.line('cool', 300, 6),
      F = K.arrow('hot', 'F'),
      V = K.arrow('green', 'v');
    const pos = (t) => {
      const X = v * t,
        inn = t <= tl;
      return [x0 + X * 100 * s, Y + clamp((inn ? (a * t * t) / 2 : y1 + a * tl * (t - tl)) * 100 * s, -0.5, 0.6), 0];
    };
    const sc = 1 / ts;
    return {
      end: T / sc,
      draw(u) {
        const t = u * sc,
          q = pos(t),
          k = Math.max(2, Math.ceil((t / T) * 200));
        e.position.set(...q);
        tr.set(range(k, (_, w) => pos(w * t)));
        const inn = t <= tl;
        F.set(q, inn && p.U ? [0, Math.sign(a) * 0.15, 0] : [0, 0, 0]);
        const vy = a * Math.min(t, tl),
          m = 0.2 / Math.max(Math.hypot(v, vy), 1);
        V.set(q, [v * m, vy * m, 0]);
      },
      out: () => [
        ['Cường độ điện trường', n(Math.abs(E), 0), 'V/m'],
        ['Gia tốc của electron', n(Math.abs(a)), 'm/s²'],
        hit ? ['Electron', 'chạm bản tụ', ''] : ['Độ lệch khi ra khỏi hai bản', n(Math.abs(y1) * 100, 2), 'cm'],
      ],
      calc: () => [
        ['Cường độ điện trường', 'E = {U|d}', `{${n(Math.abs(p.U), 0)}|${n(p.d / 100, 3)}}`, n(Math.abs(E), 0) + ' V/m'],
        ['Lực điện', 'F = eE', `1,6·10^{−19}·${n(Math.abs(E), 0)}`, n(QE * Math.abs(E)) + ' N'],
        ['Gia tốc', 'a = {F|m}', `{${n(QE * Math.abs(E))}|9,1·10^{−31}}`, n(Math.abs(a)) + ' m/s²'],
        ['Thời gian bay giữa hai bản', 't = {l|v_0}', `{${n(p.l / 100, 3)}|${n(p.v, 1)}·10^6}`, n(tl) + ' s'],
        ['Độ lệch', 'y = ½at^2', '', n(Math.abs(y1) * 100, 2) + ' cm' + (hit ? ', lớn hơn d/2 nên chạm bản' : '')],
      ],
    };
  },
};

export const capacitor = {
  t: 'Tụ điện',
  f: 'Q = CU,  W = ½CU^2',
  hint: 'Cho tụ nạp đầy rồi chuyển sang phóng điện qua bóng đèn.',
  box: [[0.05, 0.52, 0], 1.0, 0.58],
  at: 1.5,
  p: [
    [
      'k',
      'Khóa K',
      [
        [1, 'Nối nguồn, nạp điện'],
        [0, 'Nối đèn, phóng điện'],
      ],
      1,
    ],
    ['U', 'Hiệu điện thế nguồn', 'V', 1, 24, 0.5, 12],
    ['C', 'Điện dung', 'µF', 50, 2000, 10, 1000],
    ['R', 'Điện trở mạch', 'Ω', 200, 5000, 50, 1500],
  ],
  run(K, p) {
    let u = p.k ? 0 : p.U,
      i = 0,
      tt = 0;
    const h = [],
      X = -0.55;
    for (const s of [-1, 1]) {
      K.box(0.05, 0.4, 0.3, 'steel', [X + s * 0.09, 0.55, 0], 0.003);
      K.rod([X + s * 0.09, 0.35, 0], [X + s * 0.09, 0.06, 0], 0.005, 'brass');
    }
    K.box(0.62, 0.05, 0.3, 'iron', [X, 0.025, 0]);
    K.box(0.07, 0.38, 0.28, K.glass('#cfe9ef', 0.2), [X, 0.55, 0]);
    const N = 40,
      a = K.dots(N, 0.0088, '#ff6b57', { glow: 1.4, seg: 10 }),
      b = K.dots(N, 0.0088, '#6f9bff', { glow: 1.4, seg: 10 }),
      bg = K.glow('#ffdf9e', 1),
      bulb = K.ball(0.05, bg, [X + 0.24, 0.2, 0.08]);
    bulb.castShadow = false;
    K.cyl(0.024, 0.06, 'brass', [X + 0.24, 0.12, 0.08]);
    K.label('', [0, 0, 0]);
    const S = K.screen(0.98, 0.64, [0.5, 0.64, -0.18], (g, W, H) => {
      const M = Math.max(5 * tau(), 3),
        t0 = Math.max(0, tt - M),
        Q = K.axes(g, W, H, { x: [t0, t0 + M], y: [0, 26], xl: 't (s)', yl: 'u (V)' });
      Q.poly(
        h.filter((q) => q[0] >= t0),
        'cool',
        6,
      );
      Q.dot(tt, u, 'brass', 11);
    });
    const tau = () => p.R * p.C * 1e-6;
    return {
      free: true,
      step(dt) {
        const v = p.k ? p.U : 0;
        i = (v - u) / p.R;
        u += (i / (p.C * 1e-6)) * dt;
        tt += dt;
        if (!h.length || tt - h.at(-1)[0] > 0.04) h.push([tt, u]);
        if (h.length > 2000) h.shift();
      },
      draw() {
        const c = Math.round((N * p.C * u) / 24000);
        for (let j = 0; j < c; j++) {
          const y = 0.37 + (Math.floor(j / 2) / 19) * 0.36,
            x = (j % 2 ? 1 : -1) * 0.0115;
          a.at(j, X - 0.09 + x, y, 0.156);
          b.at(j, X + 0.09 + x, y, 0.156);
        }
        a.done(c);
        b.done(c);
        bg.color.set('#ffdf9e').multiplyScalar(p.k ? 0.25 : 0.25 + (2.6 * u) / 24);
        S.draw();
      },
      out: () => [
        ['Hiệu điện thế trên tụ', n(u, 2), 'V'],
        ['Điện tích', n((p.C * u) / 1000, 2), 'mC'],
        ['Năng lượng', n(0.5 * p.C * 1e-6 * u * u * 1000, 2), 'mJ'],
      ],
      calc: () => [
        ['Điện tích', 'Q = Cu', `${p.C}·10^{−6}·${n(u, 2)}`, n((p.C * u) / 1000, 2) + ' mC'],
        ['Năng lượng', 'W = ½Cu^2', `½·${p.C}·10^{−6}·${n(u, 2)}^2`, n((0.5 * p.C * u * u) / 1000, 2) + ' mJ'],
        ['Thời gian đặc trưng', 'τ = RC', `${p.R}·${p.C}·10^{−6}`, n(tau(), 2) + ' s'],
        ['Dòng điện', p.k ? 'i = {U − u|R}' : 'i = {u|R}', '', n(Math.abs(i) * 1000, 2) + ' mA'],
        ['Hai tụ giống nhau', 'C_{//} = 2C,  C_{nt} = {C|2}', '', `${2 * p.C} µF; ${p.C / 2} µF`],
      ],
    };
  },
};

const MET = {
  cu: ['Đồng', 8.5e28, 1.68e-8, 3.9e-3, '#d07a3e'],
  al: ['Nhôm', 1.8e29, 2.65e-8, 4.0e-3, '#cfd4d8'],
  w: ['Vonfram', 1.26e29, 5.6e-8, 4.5e-3, '#8f959b'],
  ct: ['Constantan', 8.5e28, 4.9e-7, 2e-5, '#b9a37c'],
};
export const current = {
  t: 'Dòng điện, điện trở và nhiệt độ',
  f: 'I = nSve,  R = ρ{l|S}',
  hint: 'Tăng nhiệt độ. Các ion dao động mạnh hơn và cản electron nhiều hơn.',
  box: [[0, 0.45, 0], 1.0, 0.42],
  p: [
    ['m', 'Vật liệu', Object.entries(MET).map(([k, v]) => [k, v[0]]), 'cu'],
    ['I', 'Cường độ dòng điện', 'A', 0, 20, 0.1, 5],
    ['S', 'Tiết diện dây', 'mm²', 0.2, 6, 0.1, 1],
    ['T', 'Nhiệt độ', '°C', 0, 300, 5, 20],
  ],
  run(K, p) {
    const [, nn, r0, al, col] = MET[p.m],
      L = 1.9,
      Y = 0.45,
      r = () => 0.085 + 0.055 * Math.sqrt(p.S / 6) * 1.5,
      R0 = dice(3),
      sh = K.cyl(1, L, K.glass(col, 0.2), [0, Y, 0]);
    sh.rotation.z = Math.PI / 2;
    const caps = [-1, 1].map((s) => {
      const c = K.cyl(1, 0.05, K.paint(col, { metalness: 0.9, roughness: 0.3 }), [s * (L / 2 + 0.02), Y, 0]);
      c.rotation.z = Math.PI / 2;
      return c;
    });
    const G = [];
    for (let x = 0; x < 15; x++)
      for (let j = 0; j < 7; j++) {
        const a = (j - 1) * (TAU / 6);
        G.push([-L / 2 + ((x + 0.5) / 15) * L, j ? 0.62 * Math.cos(a + (x % 2) * 0.5) : 0, j ? 0.62 * Math.sin(a + (x % 2) * 0.5) : 0]);
      }
    const io = K.dots(G.length, 0.019, col),
      N = 170,
      e = K.dots(N, 0.0085, 'cool', { glow: 1.7, seg: 9 }),
      P = range(N, () => ({ x: (R0() - 0.5) * L, a: R0() * TAU, q: Math.sqrt(R0()) * 0.9, u: 0, w: 0, c: 0 })),
      A = K.arrow('hot', 'I'),
      E = K.arrow('cool', 'v_e');
    const rho = () => r0 * (1 + al * (p.T - 20)),
      vd = () => p.I / (nn * p.S * 1e-6 * QE),
      res = () => rho() / (p.S * 1e-6);
    return {
      free: true,
      step(dt) {
        for (const q of P) {
          if ((q.c -= dt * (5 + p.T / 25)) < 0) {
            q.c = R0() * 1.4;
            q.u = (R0() - 0.5) * 1.5;
            q.w = (R0() - 0.5) * 4;
          }
          q.x += (q.u - p.I * 0.035 * Math.sqrt(1 / p.S)) * dt;
          q.a += q.w * dt;
          if (q.x < -L / 2) q.x += L;
          if (q.x > L / 2) q.x -= L;
        }
      },
      draw(t, now) {
        const R = r();
        sh.scale.set(R, 1, R);
        for (const c of caps) c.scale.set(R, 1, R);
        const am = 0.002 + p.T * 0.00005;
        G.forEach(([x, a, b], i) =>
          io.at(i, x + am * Math.sin(now * 31 + i * 3), Y + a * R + am * Math.sin(now * 37 + i * 5), b * R + am * Math.cos(now * 29 + i)),
        );
        io.done();
        P.forEach((q, i) => e.at(i, q.x, Y + Math.cos(q.a) * q.q * R, Math.sin(q.a) * q.q * R));
        e.done();
        A.set([-0.1, Y + R + 0.08, 0], [p.I * 0.016 + (p.I ? 0.08 : 0), 0, 0]);
        E.set([0.1, Y - R - 0.08, 0], [-(p.I * 0.016 + (p.I ? 0.08 : 0)), 0, 0]);
      },
      out: () => [
        ['Tốc độ trôi của electron', n(vd() * 1000, 3), 'mm/s'],
        ['Điện trở mỗi mét dây', n(res() * 1000, 1), 'mΩ'],
        ['Công suất tỏa nhiệt mỗi mét', n(p.I ** 2 * res(), 2), 'W'],
      ],
      calc: () => [
        ['Tốc độ trôi', 'v = {I|nSe}', `{${n(p.I, 1)}|${n(nn)}·${n(p.S, 1)}·10^{−6}·1,6·10^{−19}}`, n(vd() * 1000, 3) + ' mm/s'],
        ['Điện trở suất', 'ρ = ρ_0(1 + α(t − 20))', `${n(r0)}·(1 + ${n(al)}·${p.T - 20})`, n(rho()) + ' Ω·m'],
        ['Điện trở của 1 m dây', 'R = ρ{l|S}', '', n(res() * 1000, 1) + ' mΩ'],
        ['Hiệu điện thế trên 1 m', 'U = IR', '', n(p.I * res() * 1000, 1) + ' mV'],
        ['Số electron qua tiết diện mỗi giây', 'N = {I|e}', '', n(p.I / QE)],
      ],
    };
  },
};

export const circuit = {
  t: 'Định luật Ohm cho mạch kín, công suất điện',
  f: 'I = {E|R + r}',
  hint: 'Chuyển hai đèn từ nối tiếp sang song song. Đèn nào sáng hơn, dòng qua nguồn thế nào?',
  box: [[0, 0.12, 0], 0.95, 0.3],
  el: 0.62,
  p: [
    [
      'k',
      'Cách mắc',
      [
        [0, 'Nối tiếp'],
        [1, 'Song song'],
      ],
      1,
    ],
    ['E', 'Suất điện động', 'V', 1.5, 24, 0.5, 12],
    ['r', 'Điện trở trong', 'Ω', 0, 5, 0.1, 1],
    ['a', 'Điện trở đèn 1', 'Ω', 1, 50, 0.5, 10],
    ['b', 'Điện trở đèn 2', 'Ω', 1, 50, 0.5, 20],
  ],
  run(K, p) {
    const y = 0.05,
      z1 = 0.36,
      z0 = -0.36,
      W = 0.8,
      cu = K.paint('#c8682f', { metalness: 1, roughness: 0.25 }),
      wire = (P) => K.tube(P, 0.008, cu);
    K.box(1.9, 0.02, 1.0, K.paint(K.dark ? '#1b2a30' : '#e8ebe6', { roughness: 0.6 }), [0, 0.01, 0], 0.01);
    const bat = K.cyl(0.07, 0.34, K.paint('#1c1f22'), [0, 0.1, z1]);
    bat.rotation.z = Math.PI / 2;
    const cap = K.cyl(0.071, 0.1, 'brass', [-0.13, 0.1, z1]);
    cap.rotation.z = Math.PI / 2;
    K.cyl(0.02, 0.03, 'steel', [-0.185, 0.1, z1]).rotation.z = Math.PI / 2;
    K.label('+', [-0.25, 0.2, z1]);
    K.label('−', [0.25, 0.2, z1]);
    const lamp = (x, z, nm) => {
      K.cyl(0.05, 0.05, 'iron', [x, 0.045, z]);
      K.cyl(0.03, 0.05, 'brass', [x, 0.09, z]);
      const g = K.ball(0.068, K.glass('#fff6e0', 0.2), [x, 0.19, z]),
        f = K.glow('#ffcf7a', 1),
        w = K.coil(0.012, 5, 0.003, f, [x, 0.19, z]);
      w.scale.y = 0.05;
      w.castShadow = false;
      const ha = K.ball(0.05, K.glow('#ffcf7a', 1, 0.3), [x, 0.19, z]);
      K.label(nm, [x + 0.11, 0.25, z], { color: 'brass' });
      return { f, ha };
    };
    const zA = p.k ? 0 : z0,
      D = p.k ? [lamp(0, 0, 'R_1'), lamp(0, z0, 'R_2')] : [lamp(-0.35, z0, 'R_1'), lamp(0.35, z0, 'R_2')];
    const q = 0.045,
      loop = (z) => [
        [-0.2, 0.1, z1],
        [-W + 0.05, 0.1, z1],
        [-W, q, z1 - 0.05],
        [-W, q, z + 0.05],
        [-W + 0.05, q, z],
        [W - 0.05, q, z],
        [W, q, z + 0.05],
        [W, q, z1 - 0.05],
        [W - 0.05, 0.1, z1],
        [0.17, 0.1, z1],
      ];
    wire(loop(z0));
    if (p.k)
      wire([
        [-W, q, 0],
        [W, q, 0],
      ]);
    const am = K.cyl(0.07, 0.05, 'iron', [-W, 0.05, 0.18]);
    const dl = K.label('', [-W - 0.02, 0.2, 0.18], { color: 'cool', size: 0.05 });
    const path = (z) => {
        const P = loop(z),
          S = [0];
        for (let i = 1; i < P.length; i++) S.push(S.at(-1) + Math.hypot(...P[i].map((v, j) => v - P[i - 1][j])));
        return {
          L: S.at(-1),
          at: (s) => {
            s = ((s % S.at(-1)) + S.at(-1)) % S.at(-1);
            let i = 1;
            while (S[i] < s) i++;
            const u = (s - S[i - 1]) / (S[i] - S[i - 1] || 1);
            return P[i].map((v, j) => P[i - 1][j] + (v - P[i - 1][j]) * u);
          },
        };
      },
      PA = path(z0),
      PB = path(0),
      N = 34,
      e = K.dots(N * 2, 0.012, 'cool', { glow: 1.8, seg: 10 });
    let s1 = 0,
      s2 = 0;
    const V = () => {
      const R = p.k ? (p.a * p.b) / (p.a + p.b) : p.a + p.b,
        I = p.E / (R + p.r),
        U = I * R,
        i1 = p.k ? U / p.a : I,
        i2 = p.k ? U / p.b : I;
      return { R, I, U, i1, i2, P1: i1 * i1 * p.a, P2: i2 * i2 * p.b };
    };
    return {
      free: true,
      step(dt) {
        const { i1, i2 } = V(),
          k = 0.28;
        s1 -= Math.min(2.5, i2 * k + 0.02) * dt;
        s2 -= Math.min(2.5, i1 * k + 0.02) * dt;
      },
      draw() {
        const { P1, P2, I } = V();
        let c = 0;
        for (let j = 0; j < N; j++) e.at(c++, ...PA.at(s1 + (j / N) * PA.L).map((v, i) => v + (i === 1 ? 0.012 : 0)));
        if (p.k)
          for (let j = 0; j < N * 0.7; j++) e.at(c++, ...PB.at(s2 + (j / (N * 0.7)) * PB.L).map((v, i) => v + (i === 1 ? 0.012 : 0)));
        e.done(c);
        [P1, P2].forEach((P, i) => {
          const b = Math.min(1, Math.pow(P / 20, 0.6));
          D[i].f.color.set('#ffb95a').multiplyScalar(0.25 + b * 5);
          D[i].ha.scale.setScalar(0.4 + b * 0.9);
          D[i].ha.material.opacity = 0.05 + b * 0.5;
        });
        dl.say(`${n(I, 2)} A`);
      },
      out: () => {
        const v = V();
        return [
          ['Dòng điện mạch chính', n(v.I, 2), 'A'],
          ['Hiệu điện thế hai cực nguồn', n(v.U, 2), 'V'],
          ['Công suất đèn 1', n(v.P1, 2), 'W'],
          ['Công suất đèn 2', n(v.P2, 2), 'W'],
        ];
      },
      calc: () => {
        const v = V(),
          a = n(p.a, 1),
          b = n(p.b, 1);
        return [
          [
            'Điện trở mạch ngoài',
            p.k ? 'R = {R_1R_2|R_1 + R_2}' : 'R = R_1 + R_2',
            p.k ? `{${a}·${b}|${a} + ${b}}` : `${a} + ${b}`,
            n(v.R, 2) + ' Ω',
          ],
          ['Dòng điện mạch chính', 'I = {E|R + r}', `{${n(p.E, 1)}|${n(v.R, 2)} + ${n(p.r, 1)}}`, n(v.I, 2) + ' A'],
          ['Hiệu điện thế mạch ngoài', 'U = E − Ir', `${n(p.E, 1)} − ${n(v.I, 2)}·${n(p.r, 1)}`, n(v.U, 2) + ' V'],
          ['Dòng qua từng đèn', p.k ? 'I_1 = {U|R_1},  I_2 = {U|R_2}' : 'I_1 = I_2 = I', '', `${n(v.i1, 2)} A; ${n(v.i2, 2)} A`],
          ['Công suất từng đèn', 'P = I^2R', '', `${n(v.P1, 2)} W; ${n(v.P2, 2)} W`],
          ['Hiệu suất nguồn', 'H = {U|E}', `{${n(v.U, 2)}|${n(p.E, 1)}}`, n((v.U / p.E) * 100, 0) + ' %'],
        ];
      },
    };
  },
};

export const kepler = {
  t: 'Trường hấp dẫn, chuyển động của vệ tinh',
  f: 'g = {GM|r^2},  v_1 = √[{GM|r}]',
  hint: 'Tìm tốc độ để quỹ đạo tròn, rồi tăng dần đến khi vệ tinh thoát hẳn.',
  box: [[0.05, 0.62, 0], 1.0, 0.62],
  at: 2,
  p: [
    ['h', 'Độ cao phóng', 'km', 200, 36000, 100, 6000, 1],
    ['v', 'Tốc độ phóng', 'km/s', 1, 11, 0.01, 6.5, 1],
  ],
  run(K, p) {
    const GM = 398600,
      Re = 6371,
      r0 = Re + p.h,
      s = Math.min(0.24 / Re, 0.5 / r0),
      O = [0.05, 0.62, 0];
    let x = r0,
      y = 0,
      vx = 0,
      vy = p.v,
      bad = false;
    const e = K.ball(Re * s, K.paint('#2a78ad', { roughness: 0.6 }), O),
      H = [],
      land = K.dots(70, 1, '#5b8f55', { seg: 8 });
    land.castShadow = false;
    const R = dice(21);
    let c = 0;
    for (let k = 0; k < 7; k++) {
      const a = R() * TAU,
        b = (R() - 0.5) * 2;
      for (let j = 0; j < 10; j++) {
        const A = a + (R() - 0.5) * 0.9,
          B = clamp(b + (R() - 0.5) * 0.7, -1.3, 1.3),
          q = Re * s * 0.985;
        land.at(
          c++,
          O[0] + q * Math.cos(B) * Math.cos(A),
          O[1] + q * Math.sin(B),
          q * Math.cos(B) * Math.sin(A),
          Re * s * (0.06 + R() * 0.09),
        );
      }
    }
    land.done();
    const at = K.ball(Re * s * 1.06, K.glow('#7cc8ff', 1, 0.13), O);
    at.castShadow = false;
    const sat = K.add(new K.g.constructor());
    sat.add(K.box(0.024, 0.024, 0.024, 'brass'), K.box(0.09, 0.002, 0.026, K.paint('#1d3f8a', { metalness: 0.4 })));
    const tr = K.line('hot', 900, 5),
      ci = K.line('dim', 130, 2.4, 0.8),
      F = K.arrow('green', 'F_hd'),
      V = K.arrow('cool', 'v');
    ci.set(range(121, (_, u) => [O[0] + r0 * s * Math.cos(u * TAU), O[1] + r0 * s * Math.sin(u * TAU), 0]));
    const v1 = Math.sqrt(GM / r0),
      v2 = v1 * Math.SQRT2,
      a0 = 1 / (2 / r0 - (p.v * p.v) / GM),
      T1 = TAU * Math.sqrt(r0 ** 3 / GM),
      sp = T1 / 9;
    return {
      free: true,
      step(dt) {
        if (bad) return;
        const h = (dt * sp) / 4;
        for (let k = 0; k < 4; k++) {
          const f = (X, Y) => {
            const q = -GM / (X * X + Y * Y) ** 1.5;
            return [q * X, q * Y];
          };
          let [ax, ay] = f(x, y);
          vx += (ax * h) / 2;
          vy += (ay * h) / 2;
          x += vx * h;
          y += vy * h;
          [ax, ay] = f(x, y);
          vx += (ax * h) / 2;
          vy += (ay * h) / 2;
        }
        if (Math.hypot(x, y) < Re) bad = true;
        const l = H.at(-1);
        if (Math.hypot(x, y) * s < 1.6 && (!l || Math.hypot(l[0] - x * s, l[1] - y * s) > 0.006)) {
          H.push([x * s, y * s]);
          if (H.length > 880) H.shift();
        }
      },
      draw() {
        const q = [O[0] + x * s, O[1] + y * s, 0],
          r = Math.hypot(x, y);
        sat.position.set(...q);
        sat.rotation.z = Math.atan2(y, x);
        tr.set(H.map(([a, b]) => [O[0] + a, O[1] + b, 0]));
        const f = clamp(0.28 * (r0 / r) ** 2 * (Re / r0) ** 0.5, 0.05, 0.3);
        F.set(q, [(-x / r) * f, (-y / r) * f, 0]);
        V.set(q, [vx * 0.028, vy * 0.028, 0]);
      },
      out: () => {
        const r = Math.hypot(x, y);
        return [
          ['Độ cao lúc này', n(r - Re, 0), 'km'],
          ['Tốc độ lúc này', n(Math.hypot(vx, vy), 2), 'km/s'],
          [
            bad ? 'Vệ tinh rơi xuống đất' : p.v >= v2 ? 'Thoát khỏi Trái Đất' : Math.abs(p.v - v1) < 0.02 ? 'Quỹ đạo tròn' : 'Quỹ đạo elip',
            '',
            '',
          ],
        ];
      },
      calc: () => [
        [
          'Cường độ trường hấp dẫn',
          'g = {GM|(R + h)^2}',
          `{3,986·10^{14}|(${n(r0 / 1000, 2)}·10^6)^2}`,
          n((GM / r0 ** 2) * 1000, 2) + ' m/s²',
        ],
        ['Tốc độ vũ trụ cấp 1 ở độ cao này', 'v_1 = √[{GM|R + h}]', '', n(v1, 2) + ' km/s'],
        ['Tốc độ thoát', 'v_2 = √[2]·v_1', '', n(v2, 2) + ' km/s'],
        [
          'Chu kì',
          'T = 2π√[{a^3|GM}]',
          a0 > 0 ? `a = ${n(a0, 0)} km` : '',
          a0 > 0 ? n((TAU * Math.sqrt(a0 ** 3 / GM)) / 3600, 2) + ' giờ' : 'không khép kín',
        ],
        ['Vệ tinh địa tĩnh', 'T = 24 giờ', '', 'h ≈ 35 800 km'],
      ],
    };
  },
};

export const radio = {
  t: 'Biến điệu AM và FM',
  f: 'u = A(1 + m·s(t))cos 2πf_ct',
  hint: 'So sánh AM và FM: tín hiệu âm thanh nằm trong biên độ hay trong tần số?',
  box: [[0, 0.58, 0], 1.1, 0.58],
  p: [
    [
      'k',
      'Kiểu biến điệu',
      [
        [0, 'AM, biến điệu biên độ'],
        [1, 'FM, biến điệu tần số'],
      ],
      0,
    ],
    ['s', 'Tần số âm thanh', 'kHz', 0.5, 5, 0.1, 1],
    ['c', 'Tần số sóng mang', 'kHz', 10, 40, 1, 20],
    ['m', 'Độ sâu biến điệu', '', 0, 1, 0.05, 0.7],
  ],
  run(K, p) {
    const N = 900,
      L = 2.0,
      R = [
        ['cool', 'Tín hiệu', 1.0],
        ['dim', 'Sóng mang', 0.68],
        ['hot', '', 0.32],
      ].map(([c, l, y]) => ({ y, s: K.line(c, N, 4), l: K.label(l, [-L / 2 + 0.1, y + 0.145, 0], { color: c, size: 0.036 }) })),
      T = 3,
      en = [K.line('brass', 200, 3), K.line('brass', 200, 3)];
    K.rod([1.12, 0, -0.1], [1.12, 0.75, -0.1], 0.01);
    for (let i = 0; i < 4; i++)
      K.rod([1.12 - 0.09 + i * 0.012, 0.42 + i * 0.09, -0.1], [1.12 + 0.09 - i * 0.012, 0.42 + i * 0.09, -0.1], 0.004, 'brass');
    return {
      draw(t) {
        const o = t * 0.35,
          sg = (u) => Math.sin(TAU * p.s * u),
          ca = (u) => Math.cos(TAU * p.c * u),
          am = (u) => ((1 + p.m * sg(u)) * ca(u)) / 2,
          fmq = (u) => Math.cos(TAU * p.c * u - ((p.m * p.c * 0.45) / p.s) * Math.cos(TAU * p.s * u)) * 0.6,
          F = [sg, ca, p.k ? fmq : am];
        R[2].l.say(p.k ? 'Sóng FM phát đi' : 'Sóng AM phát đi');
        R.forEach((r, i) => r.s.set(range(N, (_, u) => [-L / 2 + u * L, r.y + 0.105 * F[i](u * T + o) * (i === 1 ? 0.7 : 1), 0])));
        en.forEach((e, i) =>
          e.set(p.k ? [] : range(160, (_, u) => [-L / 2 + u * L, R[2].y + ((i ? 1 : -1) * 0.105 * (1 + p.m * sg(u * T + o))) / 2, 0.002])),
        );
      },
      out: () => [
        ['Bước sóng của sóng mang', n(3e8 / (p.c * 1000) / 1000, 1), 'km'],
        ['Bề rộng băng tần', n(p.k ? 2 * (p.m * p.c * 0.45 + p.s) : 2 * p.s, 1), 'kHz'],
      ],
      calc: () => [
        ['Sóng mang', 'λ = {c|f_c}', `{3·10^8|${p.c}·10^3}`, n(3e8 / (p.c * 1000) / 1000, 1) + ' km'],
        p.k
          ? ['Độ lệch tần', 'Δf', '', n(p.m * p.c * 0.45, 1) + ' kHz']
          : ['Biên độ lớn nhất, nhỏ nhất', 'A(1 ± m)', `1 ± ${n(p.m, 2)}`, `${n(1 + p.m, 2)}A; ${n(1 - p.m, 2)}A`],
        ['Bề rộng băng tần', p.k ? 'B ≈ 2(Δf + f_s)' : 'B = 2f_s', '', n(p.k ? 2 * (p.m * p.c * 0.45 + p.s) : 2 * p.s, 1) + ' kHz'],
        ['Lưu ý', 'tần số ở đây được thu nhỏ để nhìn thấy sóng', '', 'AM thật: 530 đến 1700 kHz, FM thật: 88 đến 108 MHz'],
      ],
    };
  },
};

export const sensor = {
  t: 'Cảm biến ánh sáng và khuếch đại thuật toán',
  f: 'U_+ > U_− thì đèn sáng',
  hint: 'Kéo độ rọi xuống như trời tối dần. Đèn đường bật ở mức nào?',
  box: [[0, 0.5, 0], 0.95, 0.56],
  p: [
    ['E', 'Độ rọi', 'lx', 1, 1000, 1, 300],
    ['R', 'Điện trở cố định', 'kΩ', 1, 50, 0.5, 10],
    ['v', 'Điện áp so sánh', 'V', 1, 11, 0.1, 6],
  ],
  run(K, p) {
    const U = 12,
      ld = () => 500 / p.E ** 0.8,
      up = () => (U * ld()) / (ld() + p.R),
      on = () => up() > p.v;
    K.box(1.1, 0.02, 0.6, K.paint('#14584a', { roughness: 0.4 }), [-0.2, 0.01, 0]);
    const sun = K.glow('#ffe2a0', 2),
      s = K.ball(0.07, sun, [-0.6, 0.95, -0.2]);
    s.castShadow = false;
    const ry = range(7, () => K.line('brass', 2, 3));
    const q = K.cyl(0.075, 0.02, K.paint('#d9c9a0'), [-0.55, 0.05, 0.05]);
    const z = K.line('hot', 30, 4);
    z.set(range(25, (i) => [-0.55 + (((i % 4) + 1) % 4 > 1 ? 0.045 : -0.045), 0.063, 0.0 + i * 0.0042]));
    K.label('LDR', [-0.55, 0.12, 0.2], { size: 0.036 });
    const r = K.cyl(0.024, 0.13, K.paint('#d8b98a'), [-0.25, 0.05, 0.05]);
    r.rotation.z = Math.PI / 2;
    for (const [i, c] of ['#7a4a1c', '#111111', '#e08a1e'].entries())
      K.cyl(0.0245, 0.012, K.paint(c), [-0.285 + i * 0.03, 0.05, 0.05]).rotation.z = Math.PI / 2;
    K.label('R', [-0.25, 0.12, 0.05], { size: 0.036 });
    K.box(0.16, 0.05, 0.1, K.paint('#15181a'), [0.05, 0.05, 0.05]);
    for (let i = 0; i < 4; i++)
      for (const e of [-1, 1]) K.box(0.012, 0.03, 0.03, 'steel', [-0.01 + i * 0.04, 0.03, 0.05 + e * 0.06], 0.002);
    K.label('Op-amp', [0.05, 0.13, 0.05], { size: 0.036 });
    for (const [a, b] of [
      [-0.48, -0.32],
      [-0.18, -0.03],
      [0.13, 0.55],
    ])
      K.rod([a, 0.024, 0.05], [b, 0.024, 0.05], 0.004, 'brass');
    K.rod([0.62, 0, 0], [0.62, 0.8, 0], 0.012, 'iron');
    K.rod([0.62, 0.8, 0], [0.8, 0.84, 0], 0.01, 'iron');
    const lm = K.glow('#ffd58a', 1),
      hd = K.box(0.13, 0.016, 0.07, lm, [0.84, 0.822, 0]);
    hd.castShadow = false;
    K.box(0.15, 0.02, 0.085, 'iron', [0.84, 0.842, 0]);
    const cg = K.glow('#ffd58a', 0.8, 0.12),
      cn = K.cyl(0.24, 0.8, cg, [0.84, 0.41, 0], 0.05, true);
    cn.castShadow = false;
    const a = [
      ['cool', 'U₊'],
      ['brass', 'U₋'],
    ].map(([c, l], i) => {
      const x = 0.24 + i * 0.13;
      K.cyl(0.03, 0.5, K.glass('#cfeef4', 0.14), [x, 0.27, -0.2]);
      const m = K.cyl(0.026, 1, K.glow(c, 1.2), [x, 0.2, -0.2]);
      m.castShadow = false;
      const t = K.label(l, [x, 0.57, -0.2], { size: 0.034, color: c });
      return { m, t, l };
    });
    return {
      still: true,
      draw() {
        const k = Math.min(1, Math.log10(p.E + 1) / 3);
        sun.color.set('#ffe2a0').multiplyScalar(0.1 + k * 2.6);
        ry.forEach((l, i) =>
          l.set(
            [
              [-0.6 + (i - 3) * 0.012, 0.88, -0.18],
              [-0.55 + (i - 3) * 0.022, 0.07, 0.05],
            ],
            [k, k * 0.5],
          ),
        );
        const o = on();
        lm.color.set('#ffd58a').multiplyScalar(o ? 4 : 0.12);
        cn.visible = o;
        [up(), p.v].forEach((v, i) => {
          a[i].m.scale.y = Math.max(0.004, (v / U) * 0.5);
          a[i].m.position.y = 0.02 + (v / U) * 0.25;
          a[i].t.say(`${a[i].l} ${n(v, 1)} V`);
        });
      },
      out: () => [
        ['Điện trở LDR', n(ld(), 2), 'kΩ'],
        ['Điện áp U₊', n(up(), 2), 'V'],
        ['Đèn', on() ? 'sáng' : 'tắt', ''],
      ],
      calc: () => [
        ['Điện trở quang trở, mô hình', 'R_{LDR} = {500|E^{0,8}}', `{500|${p.E}^{0,8}}`, n(ld(), 2) + ' kΩ'],
        ['Điện áp trên quang trở', 'U_+ = U{R_{LDR}|R_{LDR} + R}', `12·{${n(ld(), 2)}|${n(ld(), 2)} + ${n(p.R, 1)}}`, n(up(), 2) + ' V'],
        ['So sánh', 'U_+ và U_−', `${n(up(), 2)} và ${n(p.v, 1)}`, on() ? 'U₊ lớn hơn, đèn sáng' : 'U₊ nhỏ hơn, đèn tắt'],
        ['Ngưỡng bật', 'R_{LDR} = {U_−R|U − U_−}', '', 'E ≈ ' + n(((500 * (U - p.v)) / (p.v * p.R)) ** 1.25, 0) + ' lx'],
      ],
    };
  },
};
