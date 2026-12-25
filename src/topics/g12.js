// Lớp 12: nhiệt, khí, từ trường, hạt nhân và ba chuyên đề.
import { TAU, RAD, clamp, n, light, dice } from './kit.js';
const g0 = 9.81,
  QE = 1.602e-19,
  HC = 1239.84,
  RG = 8.314;
const range = (k, f) => Array.from({ length: k }, (_, i) => f(i, i / (k - 1)));

export const phases = {
  t: 'Nhiệt dung riêng và sự chuyển thể',
  f: 'Q = mcΔT,  Q = λm,  Q = Lm',
  hint: 'Nhìn đoạn nằm ngang trên đồ thị. Nhiệt vẫn cấp vào nhưng nhiệt độ không tăng, vì sao?',
  box: [[0.05, 0.52, 0], 1.0, 0.58],
  at: 4.2,
  p: [
    ['m', 'Khối lượng nước đá', 'g', 20, 500, 10, 100, 1],
    ['P', 'Công suất đun', 'W', 100, 2000, 50, 600, 1],
    ['T', 'Nhiệt độ ban đầu', '°C', -40, 0, 1, -20, 1],
  ],
  run(K, p) {
    const m = p.m / 1000,
      q = [2100 * m * -p.T, 334000 * m, 4180 * m * 100, 2.26e6 * m],
      c = q.reduce((a, b) => (a.push(a.at(-1) + b), a), [0]),
      end = c[4] / p.P,
      tp = (Q) =>
        Q < c[1]
          ? [p.T + Q / (2100 * m), 0, 0]
          : Q < c[2]
            ? [0, (Q - c[1]) / q[1], 0]
            : Q < c[3]
              ? [(Q - c[2]) / (4180 * m), 1, 0]
              : [100, 1, Math.min(1, (Q - c[3]) / q[3])];
    const X = -0.55,
      N = 180,
      R = dice(9),
      d = K.dots(N, 0.019, 'cool', { seg: 12 });
    K.box(0.5, 0.6, 0.34, K.glass('#cfeef4', 0.1), [X, 0.42, 0]);
    K.box(0.6, 0.05, 0.42, 'iron', [X, 0.09, 0]);
    const hot = K.glow('#ff7a3c', 1.4),
      pl = K.cyl(0.17, 0.012, hot, [X, 0.121, 0]);
    pl.castShadow = false;
    for (const x of [-0.26, 0.26]) for (const z of [-0.17, 0.17]) K.rod([X + x, 0, z], [X + x, 0.07, z], 0.01, 'iron');
    const Pt = range(N, (i) => {
      const a = i % 6,
        b = Math.floor(i / 6) % 5,
        e = Math.floor(i / 30);
      return {
        s: [(a - 2.5) * 0.054 + (e % 2) * 0.02, 0.15 + e * 0.047, (b - 2) * 0.054],
        x: 0,
        y: 0,
        z: 0,
        u: R(),
        v: [R() - 0.5, R() - 0.5, R() - 0.5],
        w: R() * TAU,
      };
    });
    for (const o of Pt) [o.x, o.y, o.z] = o.s;
    const S = K.screen(1.0, 0.64, [0.52, 0.64, -0.18], (g, W, H, t) => {
      const Q = K.axes(g, W, H, { x: [0, end / 60], y: [-45, 125], xl: 't (phút)', yl: 'Nhiệt độ (°C)' });
      const f = (u) => tp(u * 60 * p.P)[0];
      Q.plot(f, 0, end / 60, 'dim', 2.5, [8, 8]);
      Q.plot(f, 0, t / 60, 'hot', 6);
      Q.dot(t / 60, f(t / 60), 'brass', 12);
      Q.text('nóng chảy', (c[1] / p.P + c[2] / p.P) / 120, 14, 'dim', 'center');
      Q.text('sôi', (c[3] / p.P + c[4] / p.P) / 120, 113, 'dim', 'center');
    });
    return {
      end,
      rate: end / 24,
      draw(t, now) {
        const [T, l, v] = tp(t * p.P),
          dt = Math.min(0.05, now - (this.z ?? now));
        this.z = now;
        const j = 0.0025 + (T + 45) * 0.00006,
          Lv = Math.floor(N * (1 - v));
        Pt.forEach((o, i) => {
          const gas = i >= Lv,
            liq = !gas && (i * 0.618) % 1 < l;
          if (gas) {
            if (!o.g) {
              o.g = 1;
              o.v = [R() - 0.5, R() * 0.6 + 0.4, R() - 0.5];
            }
            o.x += o.v[0] * dt * 1.1;
            o.y += o.v[1] * dt * 1.1;
            o.z += o.v[2] * dt * 1.1;
            if (Math.abs(o.x) > 0.22) ((o.v[0] *= -1), (o.x = clamp(o.x, -0.22, 0.22)));
            if (Math.abs(o.z) > 0.14) ((o.v[2] *= -1), (o.z = clamp(o.z, -0.14, 0.14)));
            if (o.y > 1.05) o.y = 0.3;
          } else if (liq) {
            const w = now * (0.5 + T * 0.012);
            o.x = 0.2 * Math.sin(w * (0.6 + o.u) + o.w);
            o.z = 0.125 * Math.sin(w * (0.8 - o.u * 0.4) + o.w * 2.1);
            o.y = 0.15 + (((i * 0.413) % 1) * 0.92 + 0.08 * Math.sin(w + o.w)) * 0.19 * (0.25 + 0.75 * (Lv / N));
          } else {
            o.x = o.s[0] + j * Math.sin(now * 23 + o.w);
            o.y = o.s[1] + j * Math.cos(now * 27 + o.w);
            o.z = o.s[2] + j * Math.sin(now * 21 + o.w * 2);
          }
          d.at(i, X + o.x, o.y, o.z);
          d.tint(i, gas ? '#ffd9b0' : liq ? '#2fa3d0' : '#d5eefa');
        });
        d.done();
        S.draw(t);
      },
      out: (t) => {
        const [T, l, v] = tp(t * p.P),
          Q = t * p.P;
        return [
          ['Nhiệt độ', n(T, 1), '°C'],
          ['Nhiệt lượng đã cấp', n(Q / 1000, 1), 'kJ'],
          [
            Q < c[1]
              ? 'Nước đá đang nóng lên'
              : l < 1
                ? `Đang nóng chảy, ${n(l * 100, 0)}%`
                : v === 0 && T < 100
                  ? 'Nước đang nóng lên'
                  : v < 1
                    ? `Đang hóa hơi, ${n(v * 100, 0)}%`
                    : 'Đã hóa hơi hết',
            '',
            '',
          ],
        ];
      },
      calc: () => [
        ['Làm nóng nước đá đến 0 °C', 'Q_1 = mc_đΔT', `${n(m, 2)}·2100·${-p.T}`, n(q[0] / 1000, 1) + ' kJ'],
        ['Làm nóng chảy hoàn toàn', 'Q_2 = λm', `3,34·10^5·${n(m, 2)}`, n(q[1] / 1000, 1) + ' kJ'],
        ['Đun nước từ 0 đến 100 °C', 'Q_3 = mc_nΔT', `${n(m, 2)}·4180·100`, n(q[2] / 1000, 1) + ' kJ'],
        ['Hóa hơi hoàn toàn', 'Q_4 = Lm', `2,26·10^6·${n(m, 2)}`, n(q[3] / 1000, 1) + ' kJ'],
        ['Tổng thời gian đun', 't = {Q|P}', `{${n(c[4] / 1000, 1)}·10^3|${p.P}}`, n(end / 60, 1) + ' phút'],
      ],
    };
  },
};

export const thermo = {
  t: 'Nội năng, định luật I nhiệt động lực học',
  f: 'ΔU = A + Q',
  hint: 'Cho khí nhận nhiệt nhưng để khí sinh công (A âm). Nội năng có thể không đổi không?',
  box: [[0.05, 0.5, 0], 0.98, 0.56],
  p: [
    ['Q', 'Nhiệt lượng khí nhận', 'J', -200, 200, 5, 120],
    ['A', 'Công khí nhận', 'J', -200, 200, 5, -50],
    ['T', 'Nhiệt độ đầu', 'K', 200, 500, 5, 300],
    ['nm', 'Lượng khí đơn nguyên tử', 'mol', 0.02, 0.2, 0.01, 0.05],
  ],
  run(K, p) {
    const X = -0.6,
      dU = () => p.A + p.Q,
      T2 = () => Math.max(20, p.T + dU() / (1.5 * p.nm * RG)),
      H = () => 0.36 - p.A * 0.0008,
      N = 110,
      R = dice(4),
      d = K.dots(N, 0.011, 'cool', { glow: 1.4, seg: 9 }),
      P = range(N, () => ({ x: [R(), R(), R()], v: [R() - 0.5, R() - 0.5, R() - 0.5].map((e) => e * 1.6 + Math.sign(e) * 0.2) }));
    K.cyl(0.18, 0.66, K.glass('#cfeef4', 0.14), [X, 0.4, 0], 0.18, true);
    K.cyl(0.19, 0.03, 'iron', [X, 0.06, 0]);
    const ps = K.cyl(0.176, 0.03, 'steel'),
      rd = K.rod([X, 0.5, 0], [X, 1, 0], 0.012, 'steel'),
      hd = K.cyl(0.07, 0.016, 'brass'),
      hm = K.glow('#ff7a3c', 1),
      ht = K.cyl(0.2, 0.03, hm, [X, 0.025, 0]);
    ht.castShadow = false;
    const aA = K.arrow('green', 'A', 0.008),
      aQ = K.arrow('hot', 'Q', 0.008);
    const base = 0.42,
      bars = [
        ['hot', 'Q', () => p.Q],
        ['green', 'A', () => p.A],
        ['cool', 'ΔU', dU],
      ].map(([c, l, f], i) => {
        const x = 0.28 + i * 0.3,
          m = K.box(0.15, 1, 0.12, K.glow(c, 1.1), [x, base, -0.1], 0.004);
        m.castShadow = false;
        const t = K.label('', [x, 0, 0], { size: 0.04, color: c });
        K.label(l, [x, 0.03, 0.02], { size: 0.05, color: c, bold: true });
        return { m, f, t, x };
      });
    K.rod([0.12, base, -0.1], [1.04, base, -0.1], 0.004, 'steel');
    let h = H(),
      k = p.T,
      q0 = p.T;
    return {
      free: true,
      step(dt) {
        h += (H() - h) * Math.min(1, dt * 3);
        k += (T2() - k) * Math.min(1, dt * 3);
        const s = Math.sqrt(k / 300) * 1.1;
        for (const o of P)
          for (let i = 0; i < 3; i++) {
            o.x[i] += o.v[i] * s * dt * (i === 1 ? 0.36 / h : 1);
            if (o.x[i] < 0 || o.x[i] > 1) {
              o.v[i] *= -1;
              o.x[i] = clamp(o.x[i], 0, 1);
            }
          }
      },
      draw() {
        P.forEach((o, i) => {
          const a = o.x[0] * 2 - 1,
            b = o.x[2] * 2 - 1,
            r = 0.165 / Math.max(1, Math.hypot(a, b));
          d.at(i, X + a * r, 0.09 + o.x[1] * (h - 0.03), b * r);
          const u = clamp((k - 150) / 500, 0, 1);
          d.tint(i, [0.3 + u * 0.9, 0.65 - u * 0.25, 1 - u * 0.75]);
        });
        d.done();
        const y = 0.09 + h;
        ps.position.set(X, y, 0);
        K.span(rd, [X, y, 0], [X, y + 0.24, 0]);
        hd.position.set(X, y + 0.245, 0);
        hm.color.set(p.Q >= 0 ? '#ff7a3c' : '#4aa8e8').multiplyScalar(0.3 + Math.abs(p.Q) / 110);
        aA.set([X + 0.24, y + (p.A > 0 ? Math.abs(p.A) * 0.0018 : 0), 0], [0, -p.A * 0.0018, 0]);
        aQ.set([X + 0.24, p.Q > 0 ? 0.02 : 0.02 + Math.abs(p.Q) * 0.0018, 0.06], [0, p.Q * 0.0018, 0]);
        for (const b of bars) {
          const v = b.f(),
            L = Math.max(0.003, Math.abs(v) * 0.00095);
          b.m.scale.y = L;
          b.m.position.y = base + (Math.sign(v) * L) / 2;
          b.t.position.y = base + Math.sign(v || 1) * (L + 0.045);
          b.t.say(`${v > 0 ? '+' : ''}${n(v, 0)} J`);
        }
      },
      out: () => [
        ['Độ biến thiên nội năng', n(dU(), 0), 'J'],
        ['Nhiệt độ sau', n(T2(), 0), 'K'],
      ],
      calc: () => [
        ['Định luật I', 'ΔU = A + Q', `${n(p.A, 0)} + (${n(p.Q, 0)})`, n(dU(), 0) + ' J'],
        ['Quy ước dấu', 'Q > 0: khí nhận nhiệt', 'A > 0: khí nhận công', ''],
        ['Nội năng khí lí tưởng đơn nguyên tử', 'U = {3|2}nRT', `{3|2}·${n(p.nm, 2)}·8,31·${p.T}`, n(1.5 * p.nm * RG * p.T, 0) + ' J'],
        ['Độ tăng nhiệt độ', 'ΔT = {ΔU|{3|2}nR}', `{${n(dU(), 0)}|1,5·${n(p.nm, 2)}·8,31}`, n(dU() / (1.5 * p.nm * RG), 0) + ' K'],
      ],
    };
  },
};

const GAS = [
  [2, 'Hydrogen H₂'],
  [4, 'Helium He'],
  [28, 'Nitrogen N₂'],
  [32, 'Oxygen O₂'],
  [44, 'Carbon dioxide CO₂'],
];
export const gas = {
  t: 'Thuyết động học phân tử, áp suất khí',
  f: 'p = {1|3}{Nm\u0304v^2|V}'.replace('m\u0304', 'm'),
  hint: 'Theo dõi hạt phấn hoa lớn. Nó đi ngoằn ngoèo vì sao?',
  box: [[0.05, 0.5, 0], 0.98, 0.56],
  p: [
    ['M', 'Chất khí', GAS, 28],
    ['T', 'Nhiệt độ', 'K', 100, 1000, 10, 300],
    ['V', 'Thể tích', 'lít', 5, 30, 0.5, 20],
    ['nm', 'Lượng khí', 'mol', 0.2, 2, 0.05, 1, 1],
  ],
  run(K, p) {
    const R = dice(17),
      N = Math.round(150 * p.nm),
      Xc = -0.55,
      d = K.dots(N, 0.011, 'cool', { glow: 1.35, seg: 9 }),
      gs = () => {
        const u = Math.sqrt(-2 * Math.log(R() + 1e-9));
        return u * Math.cos(TAU * R());
      },
      P = range(N, () => ({ x: [R() - 0.5, R() - 0.5, R() - 0.5], v: [gs(), gs(), gs()] }));
    const v2 = P.reduce((a, o) => a + o.v[0] ** 2 + o.v[1] ** 2 + o.v[2] ** 2, 0) / N,
      nr = Math.sqrt(3 / v2);
    for (const o of P) o.v = o.v.map((e) => e * nr);
    const bx = K.box(1, 1, 1, K.glass('#cfeef4', 0.12), [Xc, 0.5, 0], 0.002),
      B = K.ball(0.04, 'c1'),
      b = { x: [0, 0, 0], v: [0, 0, 0] },
      tr = K.line('hot', 400, 3.5),
      H = [];
    K.box(0.5, 0.03, 0.4, 'iron', [Xc, 0.015, 0]);
    let imp = 0,
      tm = 0,
      pm = 0;
    const S3 = () => 0.62 * Math.cbrt(p.V / 30),
      sp = () => 0.34 * Math.sqrt((p.T / 300) * (28 / p.M)),
      vr = () => Math.sqrt((3 * RG * p.T) / (p.M / 1000)),
      pt = () => (p.nm * RG * p.T) / (p.V / 1000);
    const S = K.screen(1.0, 0.62, [0.52, 0.62, -0.2], (g, W, h) => {
      const Q = K.axes(g, W, h, { x: [0, 3000], y: [0, 1.15], xl: 'v (m/s)', yl: 'Phân bố tốc độ phân tử', nx: 6, ny: 2 }),
        a = vr() / Math.sqrt(3),
        top = 2 * a * a * Math.exp(-1);
      Q.plot((v) => (v * v * Math.exp((-v * v) / (2 * a * a))) / top, 0, 3000, 'cool', 6);
      g.strokeStyle = K.c('brass');
      g.lineWidth = 3;
      g.setLineDash([8, 8]);
      const X = Q.X(Math.min(3000, vr()));
      g.beginPath();
      g.moveTo(X, Q.Y(0));
      g.lineTo(X, Q.Y(1.1));
      g.stroke();
      g.setLineDash([]);
    });
    let key;
    return {
      free: true,
      step(dt) {
        const L = S3(),
          s = sp();
        tm += dt;
        for (const o of P)
          for (let i = 0; i < 3; i++) {
            o.x[i] += (o.v[i] * s * dt) / L;
            if (Math.abs(o.x[i]) > 0.5) {
              o.x[i] = Math.sign(o.x[i]) - o.x[i];
              imp += 2 * Math.abs(o.v[i]);
              o.v[i] *= -1;
            }
          }
        for (const o of P) {
          const q = [0, 1, 2].map((i) => (o.x[i] - b.x[i]) * L),
            r = Math.hypot(...q);
          if (r < 0.05 && r > 1e-6) {
            const u = q.map((e) => e / r),
              c = u.reduce((a, e, i) => a + e * o.v[i], 0);
            if (c < 0) {
              for (let i = 0; i < 3; i++) {
                o.v[i] -= 2 * c * u[i];
                b.v[i] += c * u[i] * 0.22;
              }
            }
          }
        }
        for (let i = 0; i < 3; i++) {
          b.x[i] += (b.v[i] * s * dt) / L;
          b.v[i] *= 1 - 1.4 * dt;
          const m = 0.5 - 0.045 / L;
          if (Math.abs(b.x[i]) > m) {
            b.x[i] = Math.sign(b.x[i]) * m;
            b.v[i] *= -1;
          }
        }
        if (tm > 1.2) {
          const th = (6 * N * (1.2 * s)) / L;
          pm = pm ? pm * 0.6 + 0.4 * (imp / th) : imp / th;
          imp = tm = 0;
        }
      },
      draw() {
        const L = S3();
        bx.scale.set(L, L, L);
        bx.position.y = 0.03 + L / 2;
        P.forEach((o, i) => {
          d.at(i, Xc + o.x[0] * L, 0.03 + L / 2 + o.x[1] * L, o.x[2] * L);
          const u = clamp(Math.hypot(...o.v) * sp() * 0.75, 0, 1);
          d.tint(i, [0.25 + u * 1.1, 0.65 - u * 0.2, 1 - u * 0.8]);
        });
        d.done();
        const q = [Xc + b.x[0] * L, 0.03 + L / 2 + b.x[1] * L, b.x[2] * L];
        B.position.set(...q);
        H.push(q);
        if (H.length > 380) H.shift();
        tr.set(
          H,
          H.map((_, i) => i / H.length),
        );
        const k = p.T + '|' + p.M;
        if (k !== key) {
          key = k;
          S.draw();
        }
      },
      out: () => [
        ['Áp suất lí thuyết', n(pt() / 1000, 1), 'kPa'],
        ['Đo từ va chạm vào thành', pm ? n((pm * pt()) / 1000, 1) : 'đang đo', pm ? 'kPa' : ''],
        ['Tốc độ căn quân phương', n(vr(), 0), 'm/s'],
      ],
      calc: () => [
        ['Phương trình Clapeyron', 'p = {nRT|V}', `{${n(p.nm, 2)}·8,31·${p.T}|${n(p.V / 1000, 4)}}`, n(pt() / 1000, 1) + ' kPa'],
        ['Động năng trung bình của phân tử', 'W_đ = {3|2}kT', `1,5·1,38·10^{−23}·${p.T}`, n(1.5 * 1.38e-23 * p.T) + ' J'],
        ['Tốc độ căn quân phương', 'v = √[{3RT|M}]', `√[{3·8,31·${p.T}|${n(p.M / 1000, 3)}}]`, n(vr(), 0) + ' m/s'],
        ['Số phân tử', 'N = nN_A', `${n(p.nm, 2)}·6,02·10^{23}`, n(p.nm * 6.02e23)],
      ],
    };
  },
};

export const gaslaw = {
  t: 'Các đẳng quá trình của khí lí tưởng',
  f: '{pV|T} = hằng số',
  hint: 'Chọn từng quá trình, kéo thông số còn lại và xem điểm trạng thái đi theo đường nào.',
  box: [[0.05, 0.54, 0], 1.0, 0.6],
  p: [
    [
      'k',
      'Quá trình',
      [
        ['T', 'Đẳng nhiệt, định luật Boyle'],
        ['p', 'Đẳng áp, định luật Charles'],
        ['V', 'Đẳng tích'],
      ],
      'T',
    ],
    ['V', 'Thể tích khi đẳng nhiệt', 'lít', 0.5, 3, 0.01, 1.5],
    ['T', 'Nhiệt độ', 'K', 200, 600, 1, 300],
  ],
  run(K, p) {
    const c = (100 * 1.5) / 300,
      st = () =>
        p.k === 'T'
          ? { V: p.V, T: p.T, p: (c * p.T) / p.V }
          : p.k === 'p'
            ? { p: 100, T: p.T, V: (c * p.T) / 100 }
            : { V: 1.5, T: p.T, p: (c * p.T) / 1.5 },
      X = -0.62;
    K.box(0.5, 0.03, 0.3, 'iron', [X + 0.06, 0.015, 0]);
    K.cyl(0.1, 0.7, K.glass('#cfeef4', 0.14), [X, 0.38, 0], 0.1, true);
    for (let i = 0; i <= 6; i++) {
      const y = 0.05 + i * 0.1;
      K.rod([X + 0.1, y, 0], [X + 0.125, y, 0], 0.0016, 'brass');
      K.label(n(i / 2, 1), [X + 0.165, y, 0], { size: 0.028, color: 'dim' });
    }
    const gm = K.glass('#ff9a5c', 0.3),
      gb = K.cyl(0.097, 1, gm),
      ps = K.cyl(0.097, 0.026, 'steel'),
      rd = K.rod([0, 0, 0], [0, 1, 0], 0.01),
      hd = K.cyl(0.055, 0.014, 'brass');
    const ga = K.cyl(0.085, 0.025, 'iron', [X + 0.36, 0.52, 0.02]);
    ga.rotation.x = Math.PI / 2;
    K.rod([X + 0.1, 0.09, 0], [X + 0.36, 0.09, 0], 0.006, 'brass');
    K.rod([X + 0.36, 0.09, 0], [X + 0.36, 0.5, 0], 0.006, 'brass');
    K.ring(0.085, 0.006, 'brass', [X + 0.36, 0.52, 0.034]);
    for (let i = 0; i <= 8; i++) {
      const a = (225 - i * 33.75) * RAD;
      K.rod(
        [X + 0.36 + 0.062 * Math.cos(a), 0.52 + 0.062 * Math.sin(a), 0.036],
        [X + 0.36 + 0.075 * Math.cos(a), 0.52 + 0.075 * Math.sin(a), 0.036],
        0.0014,
        'brass',
      );
    }
    const nd = K.rod([0, 0, 0], [0, 1, 0], 0.0026, K.glow('hot', 1.4));
    const N = 70,
      R = dice(8),
      d = K.dots(N, 0.0085, 'cool', { glow: 1.4, seg: 8 }),
      P = range(N, () => ({ x: [R(), R(), R()], v: [R() - 0.5, R() - 0.5, R() - 0.5].map((e) => 1.6 * e + Math.sign(e) * 0.2) }));
    const S = K.screen(1.02, 0.68, [0.52, 0.66, -0.18], (g, W, H) => {
      const s = st(),
        o =
          p.k === 'T'
            ? { x: [0, 3.2], y: [0, 420], xl: 'V (lít)', yl: 'p (kPa)' }
            : p.k === 'p'
              ? { x: [0, 650], y: [0, 3.4], xl: 'T (K)', yl: 'V (lít)' }
              : { x: [0, 650], y: [0, 220], xl: 'T (K)', yl: 'p (kPa)' },
        Q = K.axes(g, W, H, o);
      if (p.k === 'T') {
        for (const T of [200, 400, 600]) {
          Q.plot((V) => (c * T) / V, 0.2, 3.2, 'dim', 2.5);
          Q.text(`${T} K`, 2.75, (c * T) / 2.75 + 13, 'dim');
        }
        Q.plot((V) => (c * p.T) / V, 0.2, 3.2, 'cool', 6);
        Q.dot(s.V, s.p, 'hot', 13);
      } else {
        const f = p.k === 'p' ? (T) => (c * T) / 100 : (T) => (c * T) / 1.5;
        Q.plot(f, 0, 200, 'cool', 3, [8, 8]);
        Q.plot(f, 200, 600, 'cool', 6);
        Q.dot(s.T, f(s.T), 'hot', 13);
      }
    });
    return {
      free: true,
      step(dt) {
        const s = st(),
          k = Math.sqrt(s.T / 300);
        for (const o of P)
          for (let i = 0; i < 3; i++) {
            o.x[i] += o.v[i] * k * dt * (i === 1 ? 1.5 / s.V : 2);
            if (o.x[i] < 0 || o.x[i] > 1) {
              o.v[i] *= -1;
              o.x[i] = clamp(o.x[i], 0, 1);
            }
          }
      },
      draw() {
        const s = st(),
          h = s.V * 0.2;
        gb.scale.y = h;
        gb.position.set(X, 0.03 + h / 2 + 0.02, 0);
        const u = clamp((s.T - 200) / 400, 0, 1);
        gm.color.setRGB(0.25 + u, 0.55 - u * 0.2, 1 - u * 0.85);
        gm.opacity = 0.14 + clamp(s.p / 700, 0, 0.35);
        const y = 0.05 + h;
        ps.position.set(X, y + 0.013, 0);
        K.span(rd, [X, y, 0], [X, y + 0.3, 0]);
        hd.position.set(X, y + 0.3, 0);
        P.forEach((o, i) => {
          const a = o.x[0] * 2 - 1,
            b = o.x[2] * 2 - 1,
            r = 0.088 / Math.max(1, Math.hypot(a, b));
          d.at(i, X + a * r, 0.06 + o.x[1] * (h - 0.02), b * r);
        });
        d.done();
        const a = (225 - clamp(s.p / 400, 0, 1.03) * 270) * RAD;
        K.span(nd, [X + 0.36, 0.52, 0.04], [X + 0.36 + 0.06 * Math.cos(a), 0.52 + 0.06 * Math.sin(a), 0.04]);
        S.draw();
      },
      out: () => {
        const s = st();
        return [
          ['Áp suất', n(s.p, 1), 'kPa'],
          ['Thể tích', n(s.V, 2), 'lít'],
          ['Nhiệt độ', n(s.T, 0), 'K'],
        ];
      },
      calc: () => {
        const s = st(),
          nn = (c * 1000) / 1000 / RG;
        return [
          ['Trạng thái gốc', '{p_1V_1|T_1}', '{100·1,5|300}', n(c, 2) + ' J/K'],
          [
            { T: 'Đẳng nhiệt', p: 'Đẳng áp', V: 'Đẳng tích' }[p.k],
            { T: 'p_1V_1 = p_2V_2', p: '{V_1|T_1} = {V_2|T_2}', V: '{p_1|T_1} = {p_2|T_2}' }[p.k],
            '',
            '',
          ],
          p.k === 'T'
            ? ['Áp suất', 'p = {nRT|V}', `{${n(c * p.T, 1)}|${n(s.V, 2)}}`, n(s.p, 1) + ' kPa']
            : p.k === 'p'
              ? ['Thể tích', 'V = {nRT|p}', `{${n(c * p.T, 1)}|100}`, n(s.V, 2) + ' lít']
              : ['Áp suất', 'p = {nRT|V}', `{${n(c * p.T, 1)}|1,5}`, n(s.p, 1) + ' kPa'],
          ['Lượng khí', 'n = {pV|RT}', `{${n(c, 2)}|8,31}`, n(nn, 3) + ' mol'],
        ];
      },
    };
  },
};

export const bfield = {
  t: 'Từ trường của dòng điện',
  f: 'B quanh dây, trong vòng dây, trong ống dây',
  hint: 'Đổi chiều dòng điện và xem các kim nam châm quay ngược lại.',
  box: [[0, 0.52, 0], 0.98, 0.56],
  p: [
    [
      'k',
      'Dạng dây dẫn',
      [
        ['w', 'Dây thẳng dài'],
        ['l', 'Vòng dây tròn'],
        ['s', 'Ống dây dài'],
      ],
      's',
    ],
    ['I', 'Cường độ dòng điện', 'A', -10, 10, 0.1, 5],
    ['N', 'Số vòng mỗi mét ống dây', 'vòng/m', 200, 5000, 100, 1000],
    ['r', 'Khoảng cách, bán kính', 'cm', 1, 20, 0.5, 5],
  ],
  run(K, p) {
    const Y = 0.55,
      seg = [];
    if (p.k === 'w') {
      K.rod([0, 0.01, 0], [0, 1.12, 0], 0.011, K.paint('#c8682f', { metalness: 1, roughness: 0.25 }));
      const pl = K.box(1.3, 0.008, 0.8, K.glass('#cfeef4', 0.12), [0, Y - 0.02, 0]);
    } else {
      const T = p.k === 'l' ? 1 : 14,
        Ln = p.k === 'l' ? 0.02 : 0.8,
        R = p.k === 'l' ? 0.24 : 0.13;
      if (p.k === 'l') {
        const q = K.ring(R, 0.009, K.paint('#c8682f', { metalness: 1, roughness: 0.25 }), [0, Y, 0]);
        q.rotation.y = Math.PI / 2;
      } else K.winding(R, T, Ln, 0.0085, 'copper', [0, Y, 0]);
      for (let i = 0; i < T; i++) {
        const x = T === 1 ? 0 : ((i + 0.5) / T - 0.5) * Ln;
        for (let j = 0; j < 18; j++) {
          const a = (j / 18) * TAU,
            b = ((j + 1) / 18) * TAU,
            m = (a + b) / 2;
          seg.push([x, R * Math.cos(m), R * Math.sin(m), 0, R * (Math.cos(b) - Math.cos(a)), R * (Math.sin(b) - Math.sin(a))]);
        }
      }
      for (const x of [-Ln / 2, Ln / 2]) K.rod([x, 0, 0], [x, Y - R, 0], 0.006, 'brass');
    }
    const B = (x, y, z) => {
        if (p.k === 'w') {
          const r2 = x * x + z * z + 1e-6;
          return [z / r2, 0, -x / r2];
        }
        let a = 0,
          b = 0,
          c = 0;
        for (const s of seg) {
          const X = x - s[0],
            Q = y - s[1],
            Z = z - s[2],
            d = (X * X + Q * Q + Z * Z + 4e-4) ** -1.5;
          a += (s[4] * Z - s[5] * Q) * d;
          b += (s[5] * X - s[3] * Z) * d;
          c += (s[3] * Q - s[4] * X) * d;
        }
        return [a, b, c];
      },
      W = [];
    if (p.k === 'w')
      for (const r of [0.1, 0.2, 0.32, 0.46]) W.push(range(97, (_, u) => [r * Math.cos(-u * TAU), Y, r * Math.sin(-u * TAU)]));
    else {
      const R = p.k === 'l' ? 0.24 : 0.13;
      for (const f of p.k === 'l' ? [0, 0.35, 0.65, 0.85] : [0, 0.3, 0.6, 0.85])
        for (const s of f ? [1, -1] : [1]) {
          let q = [0, s * f * R, 0];
          const P = [q];
          const go = (dir) => {
            let v = [0, s * f * R, 0],
              O = [];
            for (let i = 0; i < 260; i++) {
              const b = B(...v),
                m = Math.hypot(...b) || 1,
                h = 0.016 * dir,
                w = v.map((e, k) => e + (b[k] / m) * h * 0.5),
                b2 = B(...w),
                m2 = Math.hypot(...b2) || 1;
              v = v.map((e, k) => e + (b2[k] / m2) * h);
              O.push(v);
              if (Math.hypot(...v) > 1.0) break;
              if (i > 20 && Math.abs(v[0]) < 0.009 && Math.abs(v[1]) > R) break;
            }
            return O;
          };
          const A = go(1),
            C = go(-1);
          W.push([...C.reverse(), ...P, ...A].map(([a, b, c]) => [a, b + Y, c]));
          if (p.k === 's' && f > 0.5) W.push(W.at(-1).map(([a, b]) => [a, Y, b - Y]));
        }
    }
    W.forEach((P) => {
      const l = K.line('cool', 640, 3, 1);
      l.set(
        P,
        P.map((e) => clamp(1.3 - Math.hypot(e[0], e[1] - Y, e[2]) * 1.1, 0.12, 1)),
      );
    });
    const fl = K.dots(W.length * 4, 0.0085, 'cool', { glow: 2.2, seg: 8 });
    let ph = 0;
    const cp = [];
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU,
        q =
          p.k === 'w'
            ? [(i % 2 ? 0.2 : 0.46) * Math.cos(a), Y + 0.012, (i % 2 ? 0.2 : 0.46) * Math.sin(a)]
            : [0.86 * Math.cos(a) * 0.95, Y + 0.36 * Math.sin(a), 0.0];
      const G = K.add(new K.g.constructor(), q),
        N1 = K.cyl(0.0085, 0.036, K.paint('#d8432a'), [0, 0.018, 0], 0.0005),
        S1 = K.cyl(0.0005, 0.036, K.paint('#e8ecee'), [0, -0.018, 0], 0.0085);
      G.add(N1, S1);
      cp.push([G, B(q[0], q[1] - Y, q[2])]);
    }
    const II = p.k === 'w' ? K.arrow('hot', 'I') : null;
    const Bv = () => {
      const m = 4e-7 * Math.PI,
        I = Math.abs(p.I);
      return p.k === 'w' ? (m * I) / ((TAU * p.r) / 100) : p.k === 'l' ? (m * I) / ((2 * p.r) / 100) : m * p.N * I;
    };
    return {
      free: true,
      step(dt) {
        ph += p.I * 0.03 * dt;
      },
      draw() {
        const s = Math.sign(p.I) || 1;
        for (const [G, b] of cp) {
          const m = Math.hypot(...b) || 1;
          G.quaternion.setFromUnitVectors(G.up, G.position.clone().set((s * b[0]) / m, (s * b[1]) / m, (s * b[2]) / m));
        }
        let c = 0;
        if (p.I)
          W.forEach((P, i) => {
            for (let j = 0; j < 4; j++) {
              const u = (((ph + j / 4 + i * 0.13) % 1) + 1) % 1;
              fl.at(c++, ...P[Math.floor(u * (P.length - 1))]);
            }
          });
        fl.done(c);
        if (II) II.set([0.04, 0.82, 0], [0, p.I * 0.022, 0]);
      },
      out: () => [
        ['Cảm ứng từ', n(Bv() * 1e6, 1), 'µT'],
        [p.k === 'w' ? `Tại điểm cách dây ${n(p.r, 1)} cm` : p.k === 'l' ? 'Tại tâm vòng dây' : 'Trong lòng ống dây', '', ''],
      ],
      calc: () => [
        p.k === 'w'
          ? ['Dây thẳng dài', 'B = 2·10^{−7}{I|r}', `2·10^{−7}·{${n(Math.abs(p.I), 1)}|${n(p.r / 100, 3)}}`, n(Bv() * 1e6, 1) + ' µT']
          : p.k === 'l'
            ? ['Tâm vòng dây', 'B = 2π·10^{−7}{I|R}', `2π·10^{−7}·{${n(Math.abs(p.I), 1)}|${n(p.r / 100, 3)}}`, n(Bv() * 1e6, 1) + ' µT']
            : ['Trong ống dây', 'B = 4π·10^{−7}nI', `4π·10^{−7}·${p.N}·${n(Math.abs(p.I), 1)}`, n(Bv() * 1000, 2) + ' mT'],
        [
          'Chiều đường sức',
          'quy tắc nắm tay phải',
          '',
          p.k === 'w' ? 'ngón cái theo dòng điện' : 'ngón cái chỉ chiều đường sức trong lòng',
        ],
        ['So với từ trường Trái Đất', '{B|50 µT}', '', n((Bv() * 1e6) / 50, 1) + ' lần'],
      ],
    };
  },
};

export const force = {
  t: 'Lực từ tác dụng lên dòng điện',
  f: 'F = BILsin θ',
  hint: 'Đổi chiều dòng điện, rồi xoay từ trường song song với dây.',
  box: [[0, 0.52, 0], 0.85, 0.58],
  p: [
    ['B', 'Cảm ứng từ', 'T', 0, 1, 0.01, 0.4],
    ['I', 'Cường độ dòng điện', 'A', -10, 10, 0.1, 5],
    ['L', 'Chiều dài dây trong từ trường', 'cm', 5, 30, 1, 20],
    ['a', 'Góc giữa dây và B', '°', 0, 90, 1, 90],
    ['m', 'Khối lượng dây', 'g', 10, 200, 1, 100],
  ],
  run(K, p) {
    const Y = 1.02,
      h = 0.58;
    let th = 0,
      w = 0;
    for (const z of [-0.3, 0.3]) {
      K.rod([-0.3, 0, z], [-0.3, Y, z], 0.009);
      K.box(0.16, 0.018, 0.12, 'iron', [-0.3, 0.009, z]);
      K.rod([-0.3, Y, z], [0, Y, z], 0.006, 'brass');
    }
    const mg = K.add(new K.g.constructor(), [0, 0.32, 0]),
      N = K.box(0.26, 0.08, 0.3, K.paint('#d8432a'), [0, 0.02, 0]),
      S = K.box(0.26, 0.08, 0.3, K.paint('#2d6fd0'), [0, 0.02, 0]);
    K.g.remove(N, S);
    N.position.set(0, -0.26, 0);
    S.position.set(0, 0.0, 0);
    const bk = K.box(0.05, 0.06, 0.3, 'iron');
    K.g.remove(bk);
    mg.add(N);
    S.position.y = 0.36;
    K.label('N', [0, 0.06, 0.17], { size: 0.07, color: '#ffffff' });
    const Sp = S;
    Sp.visible = false;
    const bar = K.rod([0, 0, 0], [0, 1, 0], 0.009, K.paint('#c8682f', { metalness: 1, roughness: 0.25 })),
      w1 = K.rod([0, 0, 0], [0, 1, 0], 0.0025, 'brass'),
      w2 = K.rod([0, 0, 0], [0, 1, 0], 0.0025, 'brass'),
      F = K.arrow('hot', 'F', 0.008),
      I = K.arrow('brass', 'I', 0.007),
      B = K.arrow('cool', 'B', 0.007),
      ls = range(15, () => K.line('cool', 2, 2.4, 0.8)),
      e = K.dots(12, 0.008, 'cool', { glow: 1.8, seg: 8 });
    const f = () => p.B * p.I * (p.L / 100) * Math.sin(p.a * RAD);
    let s = 0;
    return {
      free: true,
      step(dt) {
        const m = p.m / 1000;
        w += ((f() * Math.cos(th) - m * g0 * Math.sin(th)) / (m * h) - 1.8 * w) * dt;
        th = clamp(th + w * dt, -1.5, 1.5);
        s += p.I * 0.02 * dt;
      },
      draw() {
        const x = h * Math.sin(th),
          y = Y - h * Math.cos(th),
          q = (z) => [x, y, z];
        K.span(bar, q(-0.3), q(0.3));
        K.span(w1, [0, Y, -0.3], q(-0.3));
        K.span(w2, [0, Y, 0.3], q(0.3));
        I.set([x, y + 0.03, Math.sign(p.I || 1) * 0.1], [0, 0, -p.I * 0.03]); // F = I × B: dòng đi vào trong, B hướng lên thì lực sang phải

        F.set([x, y, 0], [clamp(f() * 0.55, -0.4, 0.4), 0, 0]);
        const c = Math.cos(p.a * RAD),
          d = Math.sin(p.a * RAD);
        B.set([-0.36, 0.42, 0.1], [0, d * p.B * 0.36, c * p.B * 0.36]);
        ls.forEach((l, i) => {
          const X = ((i % 5) - 2) * 0.07,
            Z = (Math.floor(i / 5) - 1) * (p.L / 100) * 0.5;
          l.set(
            [
              [X, 0.13 + (1 - d) * 0.28, Z - c * 0.28],
              [X, 0.13 + (1 - d) * 0.28 + 0.62 * d, Z + c * 0.34],
            ],
            [p.B ** 0.5, 0.1 * p.B],
          );
        });
        mg.position.y = 0.32;
        N.scale.z = p.L / 30;
        for (let i = 0; i < 12; i++) {
          const u = (((s + i / 12) % 1) + 1) % 1;
          e.at(i, x, y + 0.0095, -0.3 + u * 0.6);
        }
        e.done(p.I ? 12 : 0);
      },
      out: () => [
        ['Lực từ', n(Math.abs(f()), 3), 'N'],
        ['Góc lệch của dây treo', n(th / RAD, 1), '°'],
      ],
      calc: () => [
        ['Lực từ', 'F = BILsin θ', `${n(p.B, 2)}·${n(Math.abs(p.I), 1)}·${n(p.L / 100, 2)}·sin ${p.a}°`, n(Math.abs(f()), 3) + ' N'],
        ['Trọng lượng dây', 'P = mg', `${n(p.m / 1000, 3)}·9,81`, n((p.m / 1000) * g0, 3) + ' N'],
        ['Góc lệch khi cân bằng', 'tan φ = {F|P}', '', n(Math.atan2(Math.abs(f()), (p.m / 1000) * g0) / RAD, 1) + '°'],
        ['Chiều của lực', 'quy tắc bàn tay trái', '', ''],
      ],
    };
  },
};

export const induction = {
  t: 'Cảm ứng điện từ',
  f: 'e = −N{ΔΦ|Δt}',
  hint: 'Kéo nam châm qua ống dây thật nhanh rồi thật chậm. Kim lệch khác nhau thế nào?',
  box: [[0.05, 0.52, 0], 1.0, 0.56],
  at: 2.6,
  p: [
    ['f', 'Tần số đưa nam châm', 'Hz', 0, 3, 0.05, 0.6],
    ['N', 'Số vòng dây', 'vòng', 50, 1000, 10, 400],
    ['B', 'Độ mạnh nam châm', 'T', 0.05, 0.6, 0.01, 0.3],
  ],
  run(K, p) {
    const Y = 0.42,
      X = -0.42,
      R = 0.12;
    let ph = -Math.PI / 2,
      x = -0.42,
      px = x,
      e = 0,
      tt = 0,
      man = 0;
    const H = [];
    K.winding(R, 13, 0.32, 0.008, 'copper', [X, Y, 0]);
    K.cyl(R - 0.012, 0.36, K.glass('#cfeef4', 0.1), [X, Y, 0]).rotation.z = Math.PI / 2;
    for (const s of [-1, 1]) K.box(0.03, Y - R, 0.2, 'iron', [X + s * 0.17, (Y - R) / 2, 0]);
    const mg = K.add(new K.g.constructor()),
      N = K.box(0.15, 0.07, 0.07, K.paint('#d8432a'), [0.075, 0, 0]),
      S = K.box(0.15, 0.07, 0.07, K.paint('#dfe4e6'), [-0.075, 0, 0]);
    mg.add(N, S);
    const ln = K.label('N', [0, 0, 0], { color: '#ffffff', size: 0.05 }),
      ga = K.cyl(0.13, 0.03, 'iron', [X, 0.86, -0.16]);
    ga.rotation.x = Math.PI / 2;
    const fc = K.cyl(0.118, 0.006, K.paint('#efe9da', { clearcoat: 0 }), [X, 0.86, -0.142]);
    fc.rotation.x = Math.PI / 2;
    K.rod([X, 0, -0.18], [X, 0.75, -0.18], 0.008);
    for (let i = -5; i <= 5; i++) {
      const a = Math.PI / 2 - i * 0.2;
      K.rod(
        [X + 0.085 * Math.cos(a), 0.82 + 0.085 * Math.sin(a) + 0.02, -0.137],
        [X + 0.1 * Math.cos(a), 0.82 + 0.1 * Math.sin(a) + 0.02, -0.137],
        0.0014,
        'iron',
      );
    }
    const nd = K.rod([0, 0, 0], [0, 1, 0], 0.003, K.glow('#d8432a', 1.2));
    const phi = (d) => (p.B * Math.PI * 0.02 ** 2 * 0.012 ** 0) / (1 + (d / 0.13) ** 2) ** 1.5;
    K.drag(
      mg,
      (q) => {
        man = 2;
        x = clamp(q[0], -1.05, 0.3);
      },
      0,
    );
    const S2 = K.screen(1.0, 0.64, [0.55, 0.64, -0.2], (g, W, h) => {
      const t0 = Math.max(0, tt - 4),
        M = Math.max(0.5, ...H.map((q) => Math.abs(q[1]))) * 1.15,
        Q = K.axes(g, W, h, { x: [t0, t0 + 4], y: [-M, M], xl: 't (s)', yl: 'e (V)' });
      Q.poly(
        H.map((q) => [Math.max(t0, q[0]), clamp(q[1], -M, M)]),
        'hot',
        5,
      );
      Q.dot(tt, e, 'brass', 11);
    });
    let ne = 0;
    return {
      free: true,
      step(dt) {
        if (man > 0) man -= dt;
        else {
          ph += TAU * p.f * dt;
          const goal = X + 0.42 * Math.sin(ph);
          x += (goal - x) * Math.min(1, dt * 30);
        }
        tt += dt;
        const v = (phi(x - X) - phi(px - X)) / dt;
        e += (-p.N * v - e) * Math.min(1, dt * 60);
        px = x;
        ne += (clamp(e / 3, -1.1, 1.1) - ne) * Math.min(1, dt * 14);
        if (!H.length || tt - H.at(-1)[0] > 0.02) {
          H.push([tt, e]);
          while (H.length && H[0][0] < tt - 4.1) H.shift();
        }
      },
      draw() {
        mg.position.set(x, Y, 0);
        ln.position.set(x + 0.075, Y, 0.05);
        const a = Math.PI / 2 - ne;
        K.span(nd, [X, 0.82, -0.134], [X + 0.095 * Math.cos(a), 0.82 + 0.095 * Math.sin(a), -0.134]);
        S2.draw();
      },
      out: () => [
        ['Suất điện động', n(e, 2), 'V'],
        ['Từ thông qua một vòng', n(phi(x - X) * 1e6, 1), 'µWb'],
      ],
      calc: () => [
        ['Từ thông qua một vòng dây', 'Φ = BScos α', '', n(phi(x - X) * 1e6, 1) + ' µWb'],
        ['Định luật Faraday', 'e = −N{ΔΦ|Δt}', `−${p.N}·{ΔΦ|Δt}`, n(e, 2) + ' V'],
        ['Định luật Lenz', 'dòng cảm ứng chống lại sự biến thiên từ thông', '', 'nên e đổi dấu khi nam châm đi ra'],
        ['Nam châm đứng yên', 'ΔΦ = 0', '', 'e = 0'],
      ],
    };
  },
};

export const generator = {
  t: 'Máy phát điện xoay chiều',
  f: 'e = NBSωsin ωt',
  hint: 'Tăng tốc độ quay gấp đôi. Cả biên độ và tần số đều thay đổi, vì sao?',
  box: [[0.05, 0.52, 0], 1.02, 0.56],
  at: 0.9,
  p: [
    ['f', 'Tốc độ quay', 'vòng/s', 0, 60, 0.5, 50],
    ['N', 'Số vòng dây', 'vòng', 10, 500, 5, 100],
    ['B', 'Cảm ứng từ', 'T', 0.05, 1, 0.01, 0.2],
    ['S', 'Diện tích khung', 'cm²', 20, 400, 5, 100],
  ],
  run(K, p) {
    const X = -0.55,
      Y = 0.5,
      slow = 60;
    let a = 0;
    for (const [s, c, l] of [
      [-1, '#d8432a', 'N'],
      [1, '#2d6fd0', 'S'],
    ]) {
      K.box(0.13, 0.36, 0.34, K.paint(c), [X + s * 0.32, Y, 0], 0.02);
      K.box(0.13, 0.32, 0.3, 'iron', [X + s * 0.32, 0.16, 0]);
      K.label(l, [X + s * 0.32, Y, 0.19], { color: '#ffffff', size: 0.08 });
    }
    for (let i = 0; i < 9; i++) {
      const l = K.line('cool', 2, 2.2, 0.6);
      l.set([
        [X - 0.25, Y + ((i % 3) - 1) * 0.1, (Math.floor(i / 3) - 1) * 0.1],
        [X + 0.25, Y + ((i % 3) - 1) * 0.1, (Math.floor(i / 3) - 1) * 0.1],
      ]);
    }
    const G = K.add(new K.g.constructor(), [X, Y, 0]);
    const lp = K.tube(
      [
        [-0.15, 0, -0.14],
        [0.15, 0, -0.14],
        [0.15, 0, 0.14],
        [-0.15, 0, 0.14],
      ],
      0.011,
      K.paint('#c8682f', { metalness: 1, roughness: 0.25 }),
      true,
    );
    G.add(lp);
    G.add(K.rod([0, 0, -0.34], [0, 0, 0.36], 0.007));
    for (const z of [0.25, 0.3]) {
      const r = K.ring(0.03, 0.007, 'brass', [0, 0, z]);
      G.add(r);
    }
    const nv = K.arrow('green', 'n');
    const bg = K.glow('#ffcf7a', 1),
      bl = K.ball(0.05, bg, [X, 0.12, 0.34]);
    bl.castShadow = false;
    K.cyl(0.03, 0.05, 'brass', [X, 0.04, 0.34]);
    const E0 = () => p.N * p.B * p.S * 1e-4 * TAU * p.f,
      S2 = K.screen(1.0, 0.64, [0.55, 0.66, -0.2], (g, W, h) => {
        const T = 0.06,
          M = Math.max(10, E0() * 1.2),
          Q = K.axes(g, W, h, { x: [0, 60], y: [-M, M], xl: 't (ms)', yl: 'e (V)', nx: 6 });
        const f = (u) => E0() * Math.sin(TAU * p.f * u * 1e-3 + a0);
        const a0 = 0;
        Q.plot(f, 0, 60, 'cool', 2.5, [8, 8]);
        const now = ((a / TAU / Math.max(p.f, 0.01)) * 1000) % 60;
        Q.plot(f, 0, now, 'hot', 6);
        Q.dot(now, f(now), 'brass', 12);
        if (p.f) {
          Q.plot(() => E0() / Math.SQRT2, 0, 60, 'brass', 2.5, [4, 8]);
          Q.text('E', 57, E0() / Math.SQRT2 + M * 0.07, 'brass', 'right');
        }
      });
    return {
      free: true,
      step(dt) {
        a += ((TAU * p.f * dt) / slow) * 1.0;
      },
      draw() {
        G.rotation.z = a;
        nv.set([X, Y, 0], [0.26 * Math.sin(-a), 0.26 * Math.cos(a), 0]);
        const e = E0() * Math.sin(a);
        bg.color.set('#ffb95a').multiplyScalar(0.2 + Math.min(5, (e / 100) ** 2 * 2));
        S2.draw();
      },
      out: () => [
        ['Suất điện động cực đại', n(E0(), 1), 'V'],
        ['Giá trị hiệu dụng', n(E0() / Math.SQRT2, 1), 'V'],
        ['Tần số', n(p.f, 1), 'Hz'],
      ],
      calc: () => [
        ['Tốc độ góc', 'ω = 2πf', `2π·${n(p.f, 1)}`, n(TAU * p.f, 1) + ' rad/s'],
        ['Từ thông cực đại', 'Φ_0 = NBS', `${p.N}·${n(p.B, 2)}·${p.S}·10^{−4}`, n(p.N * p.B * p.S * 1e-4, 3) + ' Wb'],
        ['Suất điện động cực đại', 'E_0 = ωNBS', `${n(TAU * p.f, 1)}·${n(p.N * p.B * p.S * 1e-4, 3)}`, n(E0(), 1) + ' V'],
        ['Suất điện động hiệu dụng', 'E = {E_0|√[2]}', '', n(E0() / Math.SQRT2, 1) + ' V'],
        ['Hình vẽ', 'khung quay chậm lại 60 lần', '', ''],
      ],
    };
  },
};

export const transformer = {
  t: 'Máy biến áp',
  f: '{U_2|U_1} = {N_2|N_1} = {I_1|I_2}',
  hint: 'Tăng số vòng cuộn thứ cấp lên gấp đôi cuộn sơ cấp. Dòng điện ở hai cuộn thay đổi ra sao?',
  box: [[0, 0.42, 0], 0.95, 0.5],
  p: [
    ['a', 'Số vòng sơ cấp', 'vòng', 50, 2000, 10, 1000, 1],
    ['b', 'Số vòng thứ cấp', 'vòng', 50, 2000, 10, 500, 1],
    ['U', 'Điện áp sơ cấp', 'V', 10, 500, 5, 220],
    ['R', 'Điện trở tải', 'Ω', 5, 500, 5, 50],
  ],
  run(K, p) {
    const Y = 0.42,
      w = 0.56,
      h = 0.5,
      t = 0.12,
      fe = K.paint('#5a646a', { metalness: 0.7, roughness: 0.45 });
    for (let i = 0; i < 6; i++) {
      const z = (i - 2.5) * 0.024;
      for (const s of [-1, 1]) {
        K.box(w + t, t, 0.021, fe, [0, Y + (s * h) / 2, z], 0.002);
        K.box(t, h - t, 0.021, fe, [(s * w) / 2, Y, z], 0.002);
      }
    }
    K.box(0.9, 0.03, 0.3, 'iron', [0, 0.05, 0]);
    const mk = (x, N, c) => {
      const T = Math.max(3, Math.round(N / 80)),
        P = [];
      for (let i = 0; i <= T * 24; i++) {
        const u = i / (T * 24),
          a = u * T * TAU,
          q = Math.cos(a),
          r = Math.sin(a),
          k = (0.092 / Math.max(Math.abs(q), Math.abs(r))) * 0.97;
        P.push([x + q * Math.min(k, 0.108), Y + (u - 0.5) * 0.32, r * Math.min(k, 0.108)]);
      }
      const m = K.tube(
        P.filter((_, i) => i % 2 === 0),
        0.0068,
        K.paint(c, { metalness: 1, roughness: 0.25 }),
      );
      for (const e of [P[0], P.at(-1)]) K.rod(e, [x + Math.sign(x) * 0.36, e[1], 0.0], 0.005, 'brass');
      return m;
    };
    mk(-w / 2, p.a, '#c8682f');
    mk(w / 2, p.b, '#d9a441');
    const fx = K.dots(44, 0.011, 'cool', { glow: 2, seg: 8 }),
      l1 = K.label('', [-0.78, Y, 0], { color: 'hot', size: 0.055 }),
      l2 = K.label('', [0.78, Y, 0], { color: 'cool', size: 0.055 }),
      per = 2 * (w + h),
      at = (s) => {
        s = ((s % per) + per) % per;
        return s < w
          ? [-w / 2 + s, Y + h / 2]
          : s < w + h
            ? [w / 2, Y + h / 2 - (s - w)]
            : s < 2 * w + h
              ? [w / 2 - (s - w - h), Y - h / 2]
              : [-w / 2, Y - h / 2 + (s - 2 * w - h)];
      };
    const V = () => {
      const U2 = (p.U * p.b) / p.a,
        I2 = U2 / p.R;
      return { U2, I2, I1: (I2 * p.b) / p.a, P: U2 * I2 };
    };
    return {
      draw(tt) {
        const s = 0.13 * Math.sin(tt * 3);
        for (let i = 0; i < 44; i++) {
          const [x, y] = at((i / 44) * per + s);
          fx.at(i, x, y, 0.075, 0.35 + 0.9 * Math.abs(Math.cos(tt * 3)));
        }
        fx.done();
        const v = V();
        l1.say(`${n(p.U, 0)} V`);
        l2.say(`${n(v.U2, 0)} V`);
      },
      out: () => {
        const v = V();
        return [
          ['Điện áp thứ cấp', n(v.U2, 1), 'V'],
          ['Dòng thứ cấp', n(v.I2, 2), 'A'],
          ['Dòng sơ cấp', n(v.I1, 2), 'A'],
        ];
      },
      calc: () => {
        const v = V();
        return [
          ['Điện áp thứ cấp', 'U_2 = U_1{N_2|N_1}', `${p.U}·{${p.b}|${p.a}}`, n(v.U2, 1) + ' V'],
          ['Dòng thứ cấp', 'I_2 = {U_2|R}', `{${n(v.U2, 1)}|${p.R}}`, n(v.I2, 2) + ' A'],
          ['Dòng sơ cấp, máy lí tưởng', 'I_1 = I_2{N_2|N_1}', '', n(v.I1, 2) + ' A'],
          ['Công suất', 'P = U_1I_1 = U_2I_2', '', n(v.P, 1) + ' W'],
          [
            'Hao phí khi truyền tải',
            'P_{hp} = {P^2R_d|U^2}',
            '',
            `tăng U ${p.b > p.a ? n(p.b / p.a, 1) : 'k'} lần, hao phí giảm ${p.b > p.a ? n((p.b / p.a) ** 2, 1) : 'k²'} lần`,
          ],
        ];
      },
    };
  },
};

export const rutherford = {
  t: 'Thí nghiệm tán xạ hạt alpha',
  f: 'd_{min} = k{2Ze^2|W_đ}',
  hint: 'Hình đã phóng to quanh một hạt nhân. Tìm những hạt bật ngược trở lại.',
  box: [[0, 0.55, 0], 1.02, 0.56],
  at: 6,
  p: [
    ['Z', 'Số proton của hạt nhân bia', '', 13, 92, 1, 79, 1],
    ['E', 'Động năng hạt alpha', 'MeV', 2, 10, 0.1, 5, 1],
  ],
  run(K, p) {
    const s = 0.0055,
      Y = 0.55,
      D = (2 * p.Z * 1.44) / p.E,
      R = 1.2 * Math.cbrt(p.Z * 2.45),
      r = dice(31),
      nu = K.ball(Math.max(0.03, R * s), 'brass', [0, Y, 0]),
      hl = K.ball(Math.max(0.05, D * s), K.glow('brass', 1, 0.1), [0, Y, 0]);
    hl.castShadow = false;
    K.label('+Ze', [0, Y - 0.1, 0], { color: 'brass', size: 0.045 });
    const Q = 34,
      L = range(Q, () => ({ l: K.line('hot', 260, 3), P: null })),
      d = K.dots(Q, 0.011, 'hot', { glow: 2, seg: 10 });
    K.box(0.14, 0.16, 0.16, 'iron', [-1.05, Y, 0]);
    K.rod([-1.05, 0, 0], [-1.05, Y - 0.08, 0], 0.012);
    K.cyl(0.02, 0.03, K.glow('hot', 1.2), [-0.97, Y, 0]).rotation.z = Math.PI / 2;
    let back = 0,
      tot = 0,
      next = 0;
    const fire = (o) => {
      const b = (r() * 2 - 1) * 92 * (r() < 0.14 ? 0.2 : 1),
        a = r() * TAU,
        dir = [Math.cos(a), Math.sin(a)];
      let x = -175,
        y = b,
        vx = 1,
        vy = 0;
      const P = [[x, y]],
        q = D / 2;
      for (let i = 0; i < 2400; i++) {
        const rr = Math.hypot(x, y),
          h = 0.35 * Math.min(4, 0.2 + rr / 22),
          f = q / rr ** 3;
        vx += (f * x * h) / 2;
        vy += (f * y * h) / 2;
        x += vx * h;
        y += vy * h;
        const r2 = Math.hypot(x, y),
          f2 = q / r2 ** 3;
        vx += (f2 * x * h) / 2;
        vy += (f2 * y * h) / 2;
        if (i % 3 === 0) P.push([x, y]);
        if (r2 > 185 && i > 60) break;
      }
      o.P = P.slice(0, 255).map(([X, V]) => [X * s, Y + V * s * dir[0], V * s * dir[1]]);
      o.k = 0;
      tot++;
      if (vx < 0) back++;
    };
    return {
      free: true,
      step(dt) {
        next -= dt;
        for (const o of L)
          if (o.P) {
            o.k += dt * 62;
            if (o.k > o.P.length * 1.9) o.P = null;
          }
        if (next < 0) {
          const o = L.find((q) => !q.P);
          if (o) fire(o);
          next = 0.17;
        }
      },
      draw() {
        let c = 0;
        for (const o of L) {
          if (!o.P) {
            o.l.set([]);
            continue;
          }
          const m = Math.min(o.P.length, Math.floor(o.k) + 2),
            f = clamp(1.9 - o.k / o.P.length, 0, 1),
            W = o.P.slice(0, m);
          o.l.set(
            W,
            W.map(() => f * 0.8),
          );
          if (o.k < o.P.length) d.at(c++, ...W.at(-1));
        }
        d.done(c);
      },
      out: () => [
        ['Khoảng cách gần nhất', n(D, 1), 'fm'],
        ['Bán kính hạt nhân', n(R, 1), 'fm'],
        ['Số hạt bật ngược', `${back} / ${tot}`, ''],
      ],
      calc: () => [
        ['Khi va chạm trực diện', 'W_đ = k{2Z·e^2|d}', '', ''],
        ['Khoảng cách gần nhất', 'd = {2Z·1,44|W_đ}', `{2·${p.Z}·1,44|${n(p.E, 1)}}`, n(D, 1) + ' fm'],
        ['Bán kính hạt nhân', 'R = 1,2·A^{1/3}', '', n(R, 1) + ' fm'],
        ['Kết luận', 'hạt nhân rất nhỏ, mang điện dương', '', 'tập trung gần hết khối lượng'],
      ],
    };
  },
};

const NUC = {
  H2: ['Deuterium', 1, 2, 2.014102],
  He4: ['Helium-4', 2, 4, 4.002602],
  C12: ['Carbon-12', 6, 12, 12],
  O16: ['Oxygen-16', 8, 16, 15.994915],
  Fe56: ['Sắt-56', 26, 56, 55.934936],
  Ag107: ['Bạc-107', 47, 107, 106.905092],
  Pb208: ['Chì-208', 82, 208, 207.976652],
  U235: ['Uranium-235', 92, 235, 235.04393],
};
const Wl = ([, Z, A, m]) => (Z * 1.00782503 + (A - Z) * 1.00866492 - m) * 931.494;
export const binding = {
  t: 'Cấu trúc hạt nhân, năng lượng liên kết',
  f: 'W_{lk} = (Zm_p + (A − Z)m_n − m_X)c^2',
  hint: 'So sánh năng lượng liên kết riêng của sắt với uranium. Hạt nhân nào bền hơn?',
  box: [[0.05, 0.55, 0], 1.0, 0.58],
  p: [['X', 'Hạt nhân', Object.entries(NUC).map(([k, v]) => [k, v[0]]), 'Fe56']],
  run(K, p) {
    const q = NUC[p.X],
      [nm, Z, A] = q,
      O = [-0.55, 0.56, 0],
      r = 0.034,
      R = r * 1.12 * Math.cbrt(A) * (A > 60 ? 0.86 : 1),
      k = A > 60 ? 0.8 : 1,
      P = range(A, (i) => {
        const u = Math.cbrt((i + 0.5) / A),
          y = 1 - (2 * (i + 0.5)) / A,
          a = i * 2.39996;
        return [u * Math.sqrt(1 - y * y) * Math.cos(a), u * y, u * Math.sqrt(1 - y * y) * Math.sin(a)].map((e) => e * R);
      });
    for (let it = 0; it < 26; it++)
      for (let i = 0; i < A; i++)
        for (let j = i + 1; j < A; j++) {
          const d = [0, 1, 2].map((z) => P[j][z] - P[i][z]),
            l = Math.hypot(...d) || 1e-6,
            m = 2 * r * k * 0.93;
          if (l < m)
            for (let z = 0; z < 3; z++) {
              const e = ((m - l) / l) * d[z] * 0.4;
              P[i][z] -= e;
              P[j][z] += e;
            }
        }
    const G = K.add(new K.g.constructor(), O),
      d = K.dots(A, r * k, '#e8ecee', { seg: 18 });
    K.g.remove(d);
    G.add(d);
    P.forEach((e, i) => {
      d.at(i, ...e);
      d.tint(i, (i * 0.618034) % 1 < Z / A ? '#d8432a' : '#8fa3ab');
    });
    let c = 0;
    for (let i = 0; i < A; i++) {
      const pr = Math.floor(((i + 1) * Z) / A) > Math.floor((i * Z) / A);
      d.tint(i, pr ? '#d8432a' : '#8fa3ab');
    }
    d.done();
    K.cyl(0.09, 0.014, 'iron', [O[0], 0.007, 0]);
    const S = K.screen(1.02, 0.7, [0.52, 0.66, -0.18], (g, W, H) => {
      const Q = K.axes(g, W, H, { x: [0, 250], y: [0, 9.6], xl: 'Số khối A', yl: 'Năng lượng liên kết riêng (MeV/nucleon)', ny: 5 }),
        T = Object.values(NUC).map((e) => [e[2], Wl(e) / e[2]]);
      const f = (a) => {
        const z = a / (1.98 + 0.015 * a ** (2 / 3));
        return (15.75 * a - 17.8 * a ** (2 / 3) - (0.711 * z * (z - 1)) / Math.cbrt(a) - (23.7 * (a - 2 * z) ** 2) / a) / a;
      };
      Q.plot(f, 12, 248, 'cool', 4);
      for (const e of T) Q.dot(...e, 'brass', 8);
      Q.dot(A, Wl(q) / A, 'hot', 15);
      Q.text(nm, A + (A > 180 ? -8 : 6), Wl(q) / A + (A < 10 ? 0.5 : -0.75), 'hot', A > 180 ? 'right' : 'left');
    });
    let dn = false;
    const W = Wl(q),
      dm = W / 931.494;
    return {
      free: true,
      step() {},
      draw(t) {
        G.rotation.y = t * 0.35;
        G.rotation.x = 0.2;
        if (!dn) {
          dn = true;
          S.draw();
        }
      },
      out: () => [
        ['Proton, neutron', `${Z}, ${A - Z}`, ''],
        ['Năng lượng liên kết', n(W, 1), 'MeV'],
        ['Tính trên một nucleon', n(W / A, 2), 'MeV'],
      ],
      calc: () => [
        ['Độ hụt khối', 'Δm = Zm_H + (A − Z)m_n − m', `${Z}·1,007825 + ${A - Z}·1,008665 − ${n(q[3], 6)}`, n(dm, 5) + ' u'],
        ['Năng lượng liên kết', 'W_{lk} = Δm·c^2', `${n(dm, 5)}·931,5`, n(W, 1) + ' MeV'],
        ['Năng lượng liên kết riêng', '{W_{lk}|A}', `{${n(W, 1)}|${A}}`, n(W / A, 2) + ' MeV/nucleon'],
        ['Bán kính hạt nhân', 'R = 1,2·A^{1/3}', '', n(1.2 * Math.cbrt(A), 1) + ' fm'],
      ],
    };
  },
};

export const fission = {
  t: 'Phân hạch và phản ứng dây chuyền',
  f: 'n + U → X + Y + kn + 200 MeV',
  hint: 'Tăng dần thanh điều khiển. Tìm mức để phản ứng duy trì đều, không bùng lên, không tắt.',
  box: [[0, 0.56, 0], 0.98, 0.58],
  at: 1.6,
  p: [
    ['c', 'Thanh điều khiển cắm vào', '%', 0, 100, 1, 0],
    ['e', 'Tỉ lệ U-235', '%', 5, 100, 1, 80, 1],
  ],
  run(K, p) {
    const r = dice(77),
      N = 150,
      W = 0.86,
      H = 0.86,
      D = 0.34,
      U = range(N, () => ({ p: [(r() - 0.5) * 2 * W, 0.12 + r() * H, (r() - 0.5) * 2 * D], u: r() * 100 < p.e, on: 1, f: 0 })),
      d = K.dots(N, 0.024, '#7fb069', { seg: 14 }),
      fr = K.dots(N * 2, 0.016, '#ff9a4a', { glow: 1.6, seg: 10 }),
      nt = K.dots(500, 0.008, 'cool', { glow: 2.2, seg: 8 }),
      fl = K.dots(N, 0.05, '#ffd9a0', { glow: 1.6, seg: 12 });
    let ns = [],
      cnt = 0,
      wait = 0.4;
    U.forEach((o, i) => d.tint(i, o.u ? '#8fd06a' : '#6d7f86'));
    const rods = range(6, (i) =>
      K.cyl(0.02, 1, K.paint('#23292d', { metalness: 0.6 }), [-W + 0.17 + i * 0.28, 1, (i % 2 ? 1 : -1) * 0.13]),
    );
    K.box(2 * W + 0.1, 0.03, 2 * D + 0.1, 'iron', [0, 0.05, 0]);
    const shoot = (q, k) => {
      for (let i = 0; i < k; i++) {
        const a = r() * TAU,
          z = r() * 2 - 1,
          s = Math.sqrt(1 - z * z);
        ns.push({ p: [...q], v: [s * Math.cos(a) * 0.75, z * 0.75, s * Math.sin(a) * 0.75], a: 0 });
      }
    };
    return {
      free: true,
      step(dt) {
        wait -= dt;
        if (!ns.length && wait < 0) {
          ns.push({ p: [-W, 0.12 + H / 2, 0], v: [0.75, (r() - 0.5) * 0.3, (r() - 0.5) * 0.2], a: 0 });
          wait = 1.4;
        }
        const k = [];
        for (const o of ns) {
          o.a += dt;
          for (let i = 0; i < 3; i++) o.p[i] += o.v[i] * dt;
          const [x, y, z] = o.p;
          if (Math.abs(x) > W + 0.08 || y < 0.1 || y > H + 0.2 || Math.abs(z) > D + 0.08) {
            if (r() < 0.45) {
              if (Math.abs(x) > W + 0.08) o.v[0] *= -1;
              if (y < 0.1 || y > H + 0.2) o.v[1] *= -1;
              if (Math.abs(z) > D + 0.08) o.v[2] *= -1;
              for (let i = 0; i < 3; i++) o.p[i] += o.v[i] * dt * 2;
            } else continue;
          }
          const dp = (p.c / 100) * H;
          if (y > 0.12 + H - dp && rods.some((q) => Math.hypot(x - q.position.x, z - q.position.z) < 0.055)) continue;
          let hit = null;
          if (o.a > 0.05)
            for (const u of U)
              if (u.on && u.u && (u.p[0] - x) ** 2 + (u.p[1] - y) ** 2 + (u.p[2] - z) ** 2 < 0.0032) {
                hit = u;
                break;
              }
          if (hit) {
            hit.on = 0;
            hit.f = 1;
            hit.q = r() * TAU;
            cnt++;
            wait = 1;
            const m = r() < 0.5 ? 2 : 3;
            for (let i = 0; i < m && ns.length + k.length < 480; i++) {
              const a = r() * TAU,
                c = r() * 2 - 1,
                s = Math.sqrt(1 - c * c);
              k.push({ p: [...hit.p], v: [s * Math.cos(a) * 0.75, c * 0.75, s * Math.sin(a) * 0.75], a: 0 });
            }
            continue;
          }
          k.push(o);
        }
        ns = k;
        for (const u of U)
          if (!u.on) {
            u.f = Math.max(0, u.f - dt * 1.6);
            u.s = Math.min(1, (u.s || 0) + dt * 3);
            u.back = (u.back || 0) + dt;
            if (u.back > 9) {
              u.on = 1;
              u.back = u.s = 0;
            }
          }
      },
      draw() {
        let c = 0,
          f = 0;
        U.forEach((u, i) => {
          d.at(i, ...u.p, u.on ? 1 : 0.001);
          if (!u.on) {
            const s = 0.03 + 0.05 * u.s,
              x = Math.cos(u.q) * s,
              y = Math.sin(u.q) * s;
            fr.at(c++, u.p[0] + x, u.p[1] + y, u.p[2]);
            fr.at(c++, u.p[0] - x, u.p[1] - y, u.p[2]);
            if (u.f > 0) fl.at(f++, ...u.p, u.f);
          }
        });
        d.done();
        fr.done(c);
        fl.done(f);
        ns.forEach((o, i) => nt.at(i, ...o.p));
        nt.done(ns.length);
        for (const q of rods) {
          const h = Math.max(0.02, (p.c / 100) * H);
          q.scale.y = h + 0.12;
          q.position.y = 0.12 + H - h + (h + 0.12) / 2;
        }
      },
      out: () => [
        ['Số phân hạch', String(cnt), ''],
        ['Neutron đang bay', String(ns.length), ''],
        ['Năng lượng tỏa ra', n(cnt * 200, 0), 'MeV'],
      ],
      calc: () => [
        ['Mỗi phân hạch U-235', 'W ≈ 200 MeV', '200·1,6·10^{−13}', '3,2·10^{−11} J'],
        ['Phân hạch hết 1 kg U-235', 'E = {m|M}N_AW', '{1000|235}·6,02·10^{23}·3,2·10^{−11}', '8,2·10^{13} J'],
        ['Tương đương than đá', '{8,2·10^{13}|3·10^7}', '', '2700 tấn'],
        ['Hệ số nhân neutron', 'k < 1: tắt dần; k = 1: ổn định; k > 1: tăng nhanh', '', ''],
      ],
    };
  },
};

export const fusion = {
  t: 'Phản ứng nhiệt hạch',
  f: 'D + T → He + n + 17,6 MeV',
  hint: 'Nâng nhiệt độ plasma cho đến khi các hạt nhân thắng được lực đẩy Coulomb.',
  box: [[0, 0.56, 0], 0.9, 0.56],
  at: 4,
  p: [['T', 'Nhiệt độ plasma', 'triệu K', 5, 300, 1, 150]],
  run(K, p) {
    const r = dice(55),
      N = 54,
      R = 0.46,
      O = [0, 0.56, 0],
      P = range(N, (i) => ({ x: [0, 1, 2].map(() => (r() - 0.5) * R), v: [0, 1, 2].map(() => r() - 0.5), k: i % 2, on: 1, t: 0 })),
      a = K.dots(N * 3, 0.017, '#d8432a', { glow: 1.2, seg: 12 }),
      al = K.dots(40, 0.028, '#ffd48a', { glow: 1.8, seg: 12 }),
      nn = K.dots(40, 0.014, 'cool', { glow: 2.2, seg: 10 }),
      fl = K.dots(24, 0.09, '#fff0d0', { glow: 1.6, seg: 14 });
    let out = [],
      F = [],
      cnt = 0;
    const sh = K.ball(R + 0.06, K.glow('#ff9a5c', 1, 0.07), O);
    sh.castShadow = false;
    for (let i = 0; i < 5; i++) {
      const g = K.ring(R + 0.1, 0.005, 'iron', O);
      g.rotation.y = (i * Math.PI) / 5;
    }
    return {
      free: true,
      step(dt) {
        const s = 0.9 * Math.sqrt(p.T / 150),
          pr = clamp(Math.exp(-3.1 * (Math.cbrt(150 / p.T) - 1)) * 0.5, 0, 0.9);
        for (const o of P) {
          if (!o.on) {
            if ((o.t -= dt) < 0) {
              o.on = 1;
              o.x = [0, 1, 2].map(() => (r() - 0.5) * R);
            }
            continue;
          }
          for (let i = 0; i < 3; i++) o.x[i] += o.v[i] * s * dt;
          const l = Math.hypot(...o.x);
          if (l > R) {
            const d = o.x.reduce((q, e, i) => q + e * o.v[i], 0) / l;
            if (d > 0) for (let i = 0; i < 3; i++) o.v[i] -= (2 * d * o.x[i]) / l;
          }
        }
        for (let i = 0; i < N; i++)
          for (let j = i + 1; j < N; j++) {
            const A = P[i],
              B = P[j];
            if (!A.on || !B.on) continue;
            const d = A.x.map((e, z) => e - B.x[z]),
              l = Math.hypot(...d);
            if (l < 0.045) {
              if (A.k !== B.k && r() < pr) {
                cnt++;
                A.on = B.on = 0;
                A.t = B.t = 1.5;
                const c = A.x.map((e, z) => (e + B.x[z]) / 2),
                  u = r() * TAU,
                  z = r() * 2 - 1,
                  q = Math.sqrt(1 - z * z),
                  D = [q * Math.cos(u), z, q * Math.sin(u)];
                out.push({ x: [...c], v: D.map((e) => e * 0.35), k: 0, t: 1.8 }, { x: [...c], v: D.map((e) => -e * 1.4), k: 1, t: 1.2 });
                F.push({ x: c, t: 1 });
              } else
                for (let z = 0; z < 3; z++) {
                  const e = d[z] / (l || 1);
                  A.v[z] += e * 0.12;
                  B.v[z] -= e * 0.12;
                }
            }
          }
        for (const o of P) {
          const m = Math.hypot(...o.v) || 1,
            k = 1 + (0.5 / m - 1) * Math.min(1, dt * 2);
          o.v = o.v.map((e) => e * k);
        }
        out = out
          .filter((o) => {
            o.t -= dt;
            for (let i = 0; i < 3; i++) o.x[i] += o.v[i] * dt;
            return o.t > 0;
          })
          .slice(-70);
        F = F.filter((f) => (f.t -= dt * 2.5) > 0).slice(-24);
      },
      draw() {
        let c = 0;
        P.forEach((o) => {
          if (!o.on) return;
          const q = o.x.map((e, i) => e + O[i]);
          a.tint(c, '#d8432a');
          a.at(c++, ...q);
          a.tint(c, '#8fa3ab');
          a.at(c++, q[0] + 0.022, q[1] + 0.008, q[2]);
          if (o.k) {
            a.tint(c, '#8fa3ab');
            a.at(c++, q[0] + 0.006, q[1] - 0.024, q[2]);
          }
        });
        a.done(c);
        let i = 0,
          j = 0;
        for (const o of out) {
          const q = o.x.map((e, z) => e + O[z]);
          o.k ? j < 40 && nn.at(j++, ...q) : i < 40 && al.at(i++, ...q);
        }
        al.done(i);
        nn.done(j);
        F.forEach((f, z) => fl.at(z, ...f.x.map((e, y) => e + O[y]), f.t));
        fl.done(F.length);
      },
      out: () => [
        ['Số phản ứng', String(cnt), ''],
        ['Năng lượng tỏa ra', n(cnt * 17.6, 0), 'MeV'],
        ['Động năng trung bình mỗi hạt', n((1.5 * 1.38e-23 * p.T * 1e6) / QE / 1000, 1), 'keV'],
      ],
      calc: () => [
        ['Tổng khối lượng trước', 'm_D + m_T', '2,014102 + 3,016049', '5,030151 u'],
        ['Tổng khối lượng sau', 'm_{He} + m_n', '4,002602 + 1,008665', '5,011267 u'],
        ['Năng lượng tỏa ra', 'W = Δm·c^2', '0,018884·931,5', '17,6 MeV'],
        ['Động năng trung bình', 'W_đ = {3|2}kT', '', n((1.5 * 1.38e-23 * p.T * 1e6) / QE / 1000, 1) + ' keV'],
        ['Tính trên một nucleon', '{17,6|5}', '', '3,5 MeV, gấp 4 lần phân hạch'],
      ],
    };
  },
};

const ISO = [
  ['I131', 'Iodine-131, 8,02 ngày', 8.02, 'ngày', 86400],
  ['C14', 'Carbon-14, 5730 năm', 5730, 'năm', 3.156e7],
  ['Tc99', 'Technetium-99m, 6,01 giờ', 6.01, 'giờ', 3600],
  ['Co60', 'Cobalt-60, 5,27 năm', 5.27, 'năm', 3.156e7],
];
export const decay = {
  t: 'Phóng xạ, chu kì bán rã',
  f: 'N = N_0·2^{−t/T}',
  hint: 'Không đoán được hạt nào phân rã, nhưng cứ sau một chu kì bán rã là còn khoảng một nửa.',
  box: [[0.05, 0.54, 0], 1.0, 0.58],
  at: 5,
  p: [
    ['X', 'Đồng vị', ISO.map((e) => [e[0], e[1]]), 'I131'],
    ['N', 'Số hạt nhân ban đầu', '', 100, 1000, 50, 800, 1],
  ],
  run(K, p) {
    const [, , T, u, sec] = ISO.find((e) => e[0] === p.X),
      th = 5,
      s = Math.ceil(Math.cbrt(p.N)),
      g = 0.6 / s,
      d = K.dots(p.N, g * 0.36, 'brass', { glow: 1.5, seg: 10 }),
      r = dice(13 + p.N),
      life = range(p.N, () => -Math.log2(r() + 1e-12) * th),
      fl = K.dots(60, g * 0.9, '#fff0cf', { glow: 1.8, seg: 10 }),
      em = K.dots(60, 0.007, 'cool', { glow: 2.4, seg: 8 }),
      P = range(p.N, (i) => [
        -0.55 + ((i % s) - (s - 1) / 2) * g,
        0.24 + g / 2 + Math.floor(i / (s * s)) * g,
        ((Math.floor(i / s) % s) - (s - 1) / 2) * g,
      ]),
      dr = range(p.N, () => {
        const a = r() * TAU,
          z = r() * 2 - 1,
          q = Math.sqrt(1 - z * z);
        return [q * Math.cos(a), z, q * Math.sin(a)];
      });
    K.box(0.76, 0.03, 0.76, 'iron', [-0.55, 0.19, 0]);
    K.cyl(0.03, 0.18, 'iron', [-0.55, 0.09, 0]);
    const cnt = (t) => life.reduce((a, l) => a + (l > t), 0),
      H = [],
      c14 = Math.LN2 / (T * sec);
    const S = K.screen(1.0, 0.66, [0.53, 0.66, -0.18], (gg, W, h, t) => {
      const Q = K.axes(gg, W, h, { x: [0, 5], y: [0, p.N * 1.05], xl: 't / T', yl: 'Số hạt còn lại' });
      Q.plot((x) => p.N * 2 ** -x, 0, 5, 'dim', 3, [8, 8]);
      if (H.length > 1) Q.poly(H, 'brass', 5);
      Q.dot(t / th, H.at(-1)?.[1] ?? p.N, 'hot', 11);
    });
    let lt = -1;
    return {
      end: th * 5,
      draw(t) {
        let f = 0,
          e = 0;
        for (let i = 0; i < p.N; i++) {
          const a = t - life[i];
          d.at(i, ...P[i], a < 0 ? 1 : 0.42);
          d.tint(i, a < 0 ? K.c('brass') : K.dark ? '#26343a' : '#b9c2c2');
          if (a > 0 && a < 0.35 && f < 60) {
            fl.at(f++, ...P[i], 1 - a / 0.35);
            em.at(e++, ...P[i].map((v, z) => v + dr[i][z] * a * 1.6));
          }
        }
        d.done();
        fl.done(f);
        em.done(e);
        if (t < lt) H.length = 0;
        if (Math.floor(t * 15) !== Math.floor(lt * 15)) H.push([t / th, cnt(t)]);
        lt = t;
        S.draw(t);
      },
      out: (t) => [
        ['Thời gian', n((t / th) * T, T > 100 ? 0 : 2), u],
        ['Còn lại', String(cnt(t)), 'hạt'],
        ['Lí thuyết', n(p.N * 2 ** (-t / th), 0), 'hạt'],
      ],
      calc: (t) => [
        ['Số hạt còn lại', 'N = N_0·2^{−t/T}', `${p.N}·2^{−${n(t / th, 2)}}`, n(p.N * 2 ** (-t / th), 0) + ' hạt'],
        ['Hằng số phóng xạ', 'λ = {ln 2|T}', `{0,693|${n(T * sec)}}`, n(c14) + ' s⁻¹'],
        [
          'Độ phóng xạ của 1 µg lúc đầu',
          'H = λN',
          '',
          n((c14 * 1e-6 * 6.022e23) / { I131: 131, C14: 14, Tc99: 99, Co60: 60 }[p.X]) + ' Bq',
        ],
        ['Phần đã phân rã', '1 − 2^{−t/T}', '', n((1 - 2 ** (-t / th)) * 100, 1) + ' %'],
      ],
    };
  },
};

export const rays = {
  t: 'Tia alpha, beta, gamma và an toàn phóng xạ',
  f: 'I = I_0e^{−μd},  I ∼ {1|r^2}',
  hint: 'Tìm vật chắn mỏng nhất dừng được từng loại tia.',
  box: [[0, 0.45, 0], 1.02, 0.48],
  at: 3,
  p: [
    [
      'k',
      'Loại tia',
      [
        ['a', 'Alpha, hạt nhân He'],
        ['b', 'Beta trừ, electron'],
        ['g', 'Gamma, sóng điện từ'],
      ],
      'b',
    ],
    [
      'm',
      'Vật chắn',
      [
        ['0', 'Không có'],
        ['p', 'Tờ giấy, 0,1 mm'],
        ['n', 'Nhôm'],
        ['c', 'Chì'],
      ],
      'n',
    ],
    ['d', 'Độ dày nhôm hoặc chì', 'mm', 0.5, 50, 0.5, 5],
    ['r', 'Khoảng cách đến đầu đo', 'cm', 10, 100, 1, 40],
  ],
  run(K, p) {
    const r = dice(41),
      S = [-0.85, 0.45, 0],
      col = { a: 'hot', b: 'cool', g: 'green' }[p.k];
    const rho = { n: 2.7, c: 11.3 },
      tr = () => {
        if (p.m === '0') return 1;
        if (p.m === 'p') return p.k === 'a' ? 0 : p.k === 'b' ? 0.97 : 1;
        const x = (rho[p.m] * p.d) / 10;
        return p.k === 'a' ? 0 : p.k === 'b' ? (x > 1.1 ? 0 : Math.exp(-5 * x)) : Math.exp(-(p.m === 'n' ? 0.075 : 0.11) * x);
      },
      base = 4000,
      I = () => base * (20 / p.r) ** 2 * tr() + 0.4;
    K.box(0.2, 0.2, 0.2, K.paint('#4c555a', { metalness: 0.7 }), S);
    K.cyl(0.03, 0.03, K.glow(col, 1.6), [S[0] + 0.1, S[1], 0]).rotation.z = Math.PI / 2;
    K.rod([S[0], 0, 0], [S[0], S[1] - 0.1, 0], 0.012);
    K.box(0.2, 0.016, 0.2, 'iron', [S[0], 0.008, 0]);
    const w = K.box(
      1,
      0.5,
      0.42,
      p.m === 'p'
        ? K.paint('#f3eee0', { clearcoat: 0 })
        : p.m === 'n'
          ? K.paint('#c9d0d4', { metalness: 0.9, roughness: 0.35 })
          : K.paint('#565d63', { metalness: 0.7, roughness: 0.5 }),
      [-0.25, 0.45, 0],
      0.001,
    );
    w.visible = p.m !== '0';
    if (p.m !== '0') K.rod([-0.25, 0, 0], [-0.25, 0.2, 0], 0.01);
    const det = K.add(new K.g.constructor()),
      tb = K.cyl(0.05, 0.24, 'steel');
    tb.rotation.z = Math.PI / 2;
    const fc = K.cyl(0.046, 0.01, K.glow('brass', 1), [-0.125, 0, 0]);
    fc.rotation.z = Math.PI / 2;
    det.add(tb, fc);
    const rd = K.rod([0, 0, 0], [0, 1, 0], 0.01),
      lb = K.label('', [0, 0, 0], { color: 'brass', size: 0.055 }),
      N = 150,
      d = K.dots(N, p.k === 'a' ? 0.013 : 0.008, col, { glow: 2, seg: 9 }),
      Q = range(N, () => ({ t: -r() * 1.6 })),
      th = () => (p.m === 'p' ? 0.004 : 0.012 + p.d * 0.004),
      dx = () => S[0] + 0.24 + (p.r / 100) * 1.55;
    const born = (o) => {
      const a = r() * TAU,
        z = r() * 0.42;
      o.t = 0;
      o.v = [1, Math.sin(z) * Math.cos(a), Math.sin(z) * Math.sin(a)];
      o.ok = r() < tr();
      o.dp = r();
    };
    return {
      free: true,
      step(dt) {
        for (const o of Q) {
          o.t += dt;
          if (o.t > 0 && !o.v) born(o);
          if (o.t > 1.7) {
            born(o);
          }
        }
      },
      draw() {
        w.scale.x = th();
        const X = dx();
        det.position.set(X, S[1], 0);
        K.span(rd, [X, 0, 0], [X, S[1] - 0.05, 0]);
        lb.position.set(X, S[1] + 0.13, 0);
        lb.say(`${n(I(), I() < 10 ? 1 : 0)} xung/s`);
        let c = 0;
        for (const o of Q) {
          if (!o.v || o.t < 0) continue;
          const s = o.t * 1.15,
            x = S[0] + 0.11 + s,
            hit = -0.25 - th() / 2 + o.dp * th() * 0.7;
          if (p.m !== '0' && !o.ok && x > hit) continue;
          if (x > 1.05) continue;
          d.at(c++, x, S[1] + o.v[1] * s, o.v[2] * s);
        }
        d.done(c);
      },
      out: () => [
        ['Phần tia đi qua', n(tr() * 100, 1), '%'],
        ['Số đếm', n(I(), I() < 10 ? 1 : 0), 'xung/s'],
      ],
      calc: () => [
        [
          { a: 'Tia alpha', b: 'Tia beta', g: 'Tia gamma' }[p.k],
          { a: 'điện tích +2e, dừng ở tờ giấy', b: 'điện tích −e, dừng ở vài mm nhôm', g: 'không mang điện, giảm dần theo hàm mũ' }[p.k],
          '',
          '',
        ],
        p.k === 'g'
          ? ['Hấp thụ', 'I = I_0e^{−μd}', '', n(tr() * 100, 1) + ' %']
          : ['Khả năng xuyên', 'theo khối lượng trên diện tích', '', n(tr() * 100, 1) + ' %'],
        ['Theo khoảng cách', 'I = I_0({r_0|r})^2', `4000·({20|${p.r}})^2`, n(base * (20 / p.r) ** 2, 0) + ' xung/s'],
        ['Ba nguyên tắc an toàn', 'giảm thời gian, tăng khoảng cách, dùng vật chắn', '', ''],
      ],
    };
  },
};

export const rlc = {
  t: 'Mạch xoay chiều RLC nối tiếp',
  f: 'Z = √[R^2 + (Z_L − Z_C)^2]',
  hint: 'Chỉnh tần số để dòng điện cùng pha với điện áp. Khi đó I lớn nhất.',
  box: [[0, 0.55, 0], 1.08, 0.58],
  p: [
    ['U', 'Điện áp hiệu dụng', 'V', 10, 220, 5, 100],
    ['f', 'Tần số', 'Hz', 10, 200, 1, 50],
    ['R', 'Điện trở', 'Ω', 5, 200, 1, 40],
    ['L', 'Độ tự cảm', 'mH', 10, 1000, 10, 300],
    ['C', 'Điện dung', 'µF', 5, 200, 1, 50],
  ],
  run(K, p) {
    const V = () => {
        const w = TAU * p.f,
          ZL = (w * p.L) / 1000,
          ZC = 1e6 / (w * p.C),
          Z = Math.hypot(p.R, ZL - ZC);
        return { w, ZL, ZC, Z, I: p.U / Z, ph: Math.atan2(ZL - ZC, p.R), f0: 1 / (TAU * Math.sqrt(p.L * 1e-3 * p.C * 1e-6)) };
      },
      O = [-0.6, 0.56, 0],
      dk = K.cyl(0.42, 0.014, K.paint(K.dark ? '#1b2a30' : '#e8ebe6', { roughness: 0.6 }), [O[0], O[1], -0.03]);
    dk.rotation.x = Math.PI / 2;
    K.ring(0.42, 0.005, 'brass', [O[0], O[1], -0.022]);
    const A = [
        ['green', 'U_R'],
        ['hot', 'U_L'],
        ['cool', 'U_C'],
        ['ink', 'U'],
      ].map(([c, l]) => K.arrow(c, l, 0.007)),
      Ia = K.arrow('brass', 'I', 0.005);
    let a = 0;
    const S = K.screen(1.08, 0.7, [0.55, 0.62, -0.18], (g, W, H) => {
      const v = V(),
        T = 1000 / p.f,
        Q = K.axes(g, W, H, {
          x: [0, 2 * T],
          y: [-1.25, 1.25],
          xl: 't (ms)',
          yl: 'u (trắng) và i (đồng)'.replace('trắng', K.dark ? 'trắng' : 'đen'),
          ny: 2,
        }),
        M = 1.1;
      Q.plot((t) => M * 0.95 * Math.sin((TAU * t) / T), 0, 2 * T, 'ink', 5);
      Q.plot((t) => M * clamp(v.I / (p.U / p.R), 0.12, 1) * 0.95 * Math.sin((TAU * t) / T - v.ph), 0, 2 * T, 'brass', 5);
    });
    let key;
    return {
      free: true,
      step(dt) {
        a += dt * 1.1;
      },
      draw() {
        const v = V(),
          k = 0.36 / Math.max(p.U, v.I * v.ZL, v.I * v.ZC),
          i = a - v.ph,
          c = Math.cos(i),
          s = Math.sin(i),
          R = v.I * p.R * k,
          L = v.I * v.ZL * k,
          C = v.I * v.ZC * k;
        A[0].set(O, [R * c, R * s, 0]);
        A[1].set(O, [-L * s, L * c, 0]);
        A[2].set(O, [C * s, -C * c, 0]);
        A[3].set([O[0], O[1], 0.01], [p.U * k * Math.cos(a), p.U * k * Math.sin(a), 0]);
        Ia.set([O[0], O[1], 0.02], [0.14 * c, 0.14 * s, 0]);
        const q = Object.values(p).join();
        if (q !== key) {
          key = q;
          S.draw();
        }
      },
      out: () => {
        const v = V();
        return [
          ['Dòng điện hiệu dụng', n(v.I, 2), 'A'],
          ['Tổng trở', n(v.Z, 1), 'Ω'],
          ['Độ lệch pha u so với i', n(v.ph / RAD, 1), '°'],
          ['Tần số cộng hưởng', n(v.f0, 1), 'Hz'],
        ];
      },
      calc: () => {
        const v = V();
        return [
          ['Cảm kháng', 'Z_L = 2πfL', `2π·${p.f}·${n(p.L / 1000, 3)}`, n(v.ZL, 1) + ' Ω'],
          ['Dung kháng', 'Z_C = {1|2πfC}', `{1|2π·${p.f}·${p.C}·10^{−6}}`, n(v.ZC, 1) + ' Ω'],
          ['Tổng trở', 'Z = √[R^2 + (Z_L − Z_C)^2]', '', n(v.Z, 1) + ' Ω'],
          ['Dòng điện', 'I = {U|Z}', `{${p.U}|${n(v.Z, 1)}}`, n(v.I, 2) + ' A'],
          ['Độ lệch pha', 'tan φ = {Z_L − Z_C|R}', '', n(v.ph / RAD, 1) + '°'],
          ['Công suất', 'P = UIcos φ', '', n(p.U * v.I * Math.cos(v.ph), 1) + ' W'],
        ];
      },
    };
  },
};

export const rectifier = {
  t: 'Chỉnh lưu dòng điện xoay chiều',
  f: 'Diode chỉ cho dòng đi một chiều',
  hint: 'Chuyển từ một diode sang cầu bốn diode, rồi mắc thêm tụ lọc.',
  box: [[0, 0.5, 0], 1.0, 0.5],
  el: 0.32,
  p: [
    [
      'k',
      'Mạch',
      [
        [1, 'Nửa chu kì, một diode'],
        [4, 'Hai nửa chu kì, cầu diode'],
      ],
      4,
      1,
    ],
    ['U', 'Điện áp cực đại', 'V', 3, 24, 0.5, 12],
    ['C', 'Tụ lọc', 'µF', 0, 2000, 50, 0],
    ['R', 'Điện trở tải', 'Ω', 50, 1000, 10, 200],
  ],
  run(K, p) {
    const X = -0.6,
      Y = 0.05,
      D = [];
    K.box(0.95, 0.02, 0.86, K.paint(K.dark ? '#1b2a30' : '#e8ebe6', { roughness: 0.6 }), [X, 0.01, 0]);
    const cu = K.paint('#c8682f', { metalness: 1, roughness: 0.25 });
    const dio = (a, b, on) => {
      const m = [(a[0] + b[0]) / 2, Y, (a[1] + b[1]) / 2],
        L = Math.hypot(b[0] - a[0], b[1] - a[1]),
        u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L],
        g = K.glow('#ffb95a', 1);
      K.rod([a[0], Y, a[1]], [b[0], Y, b[1]], 0.007, cu);
      const c = K.cyl(0.03, 0.08, g, m, 0.004);
      c.castShadow = false;
      c.quaternion.setFromUnitVectors(c.up, c.position.clone().set(u[0], 0, u[1]));
      const q = K.cyl(0.03, 0.008, 'steel', [m[0] + u[0] * 0.045, Y, m[2] + u[1] * 0.045]);
      q.quaternion.copy(c.quaternion);
      D.push([g, on]);
    };
    const A = [X - 0.32, 0],
      B = [X + 0.0, 0.0];
    if (p.k === 4) {
      const N = [X - 0.05, -0.28],
        E = [X + 0.2, 0],
        S = [X - 0.05, 0.28],
        W = [X - 0.3, 0];
      dio(W, N, 1);
      dio(S, W, -1);
      dio(E, N, -1);
      dio(S, E, 1);
      K.label('~', [W[0] - 0.08, 0.1, 0], { size: 0.08 });
      K.label('~', [E[0] + 0.07, 0.1, 0], { size: 0.08 });
      K.label('+', [N[0], 0.12, N[1] - 0.04], { size: 0.07, color: 'hot' });
      K.label('−', [S[0], 0.12, S[1] + 0.05], { size: 0.07, color: 'cool' });
    } else {
      dio([X - 0.3, -0.1], [X + 0.2, -0.1], 1);
      K.label('~', [X - 0.37, 0.1, -0.1], { size: 0.08 });
      K.label('+', [X + 0.27, 0.1, -0.1], { size: 0.07, color: 'hot' });
    }
    const src = (t) => p.U * Math.sin(TAU * 50 * t),
      re = (t) => (p.k === 4 ? Math.max(0, Math.abs(src(t)) - 1.4) : Math.max(0, src(t) - 0.7));
    let key,
      Wv = [];
    const run = () => {
      Wv = [];
      const dt = 2e-5,
        tau = p.R * p.C * 1e-6;
      let u = 0;
      for (let i = 0; i < 6000; i++) {
        const t = i * dt,
          r = re(t);
        u = p.C ? Math.max(r, u * Math.exp(-dt / tau)) : r;
        if (i >= 4000 && i % 10 === 0) Wv.push([(i - 4000) * dt * 1000, u]);
      }
    };
    const S1 = K.screen(1.02, 0.44, [0.55, 0.92, -0.24], (g, W, H, u) => {
        const Q = K.axes(g, W, H, { x: [0, 40], y: [-26, 26], xl: 't (ms)', yl: 'Điện áp vào (V)', ny: 2, nx: 4 });
        Q.plot((t) => src(t / 1000), 0, 40, 'cool', 5);
        Q.dot(u, src(u / 1000), 'brass', 11);
      }),
      S2 = K.screen(1.02, 0.44, [0.55, 0.42, -0.1], (g, W, H, u) => {
        const Q = K.axes(g, W, H, { x: [0, 40], y: [0, 26], xl: 't (ms)', yl: 'Điện áp ra tải (V)', ny: 2, nx: 4 });
        Q.poly(Wv, 'hot', 6);
        Q.dot(u, Wv[Math.floor((u / 40) * (Wv.length - 1))][1], 'brass', 11);
      });
    const mean = () => {
      run();
      return Wv.reduce((a, b) => a + b[1], 0) / Wv.length;
    };
    return {
      draw(t) {
        const q = [p.U, p.C, p.R, p.k].join();
        if (q !== key) {
          key = q;
          run();
        }
        const u = (t * 6) % 40,
          s = src(u / 1000);
        for (const [g, on] of D) g.color.set('#ffb95a').multiplyScalar(on * s > (p.k === 4 ? 1.4 : 0.7) ? 2.4 : 0.12);
        S1.draw(u);
        S2.draw(u);
      },
      out: () => [
        ['Điện áp trung bình trên tải', n(mean(), 2), 'V'],
        ['Độ gợn', n(Math.max(...Wv.map((e) => e[1])) - Math.min(...Wv.map((e) => e[1])), 2), 'V'],
      ],
      calc: () => [
        [
          'Đỉnh điện áp ra',
          p.k === 4 ? 'U_0 − 2·0,7' : 'U_0 − 0,7',
          `${n(p.U, 1)} − ${p.k === 4 ? '1,4' : '0,7'}`,
          n(p.U - (p.k === 4 ? 1.4 : 0.7), 1) + ' V',
        ],
        ['Tần số xung', p.k === 4 ? '2f' : 'f', '', p.k === 4 ? '100 Hz' : '50 Hz'],
        ['Thời gian phóng của tụ', 'τ = RC', `${p.R}·${p.C}·10^{−6}`, n(p.R * p.C * 1e-3, 0) + ' ms'],
        ['Trung bình trên tải', 'tính từ mô phỏng', '', n(mean(), 2) + ' V'],
      ],
    };
  },
};

export const xray = {
  t: 'Tia X và chẩn đoán hình ảnh',
  f: 'I = I_0e^{−μd},  λ_{min} = {hc|eU}',
  hint: 'Tăng điện áp ống tia. Ảnh xương và mô mềm khác nhau nhiều hơn hay ít hơn?',
  box: [[0, 0.5, 0], 1.02, 0.52],
  p: [
    ['U', 'Điện áp ống tia', 'kV', 30, 150, 1, 60],
    ['d', 'Bề dày mô mềm', 'cm', 2, 20, 0.5, 8],
    ['b', 'Bề dày xương', 'cm', 0.5, 5, 0.1, 2],
  ],
  run(K, p) {
    const m1 = () => 0.2 * (60 / p.U) ** 0.55,
      m2 = () => 0.6 * (60 / p.U) ** 1.35,
      Ia = () => Math.exp(-m1() * p.d),
      Ib = () => Math.exp(-m1() * Math.max(0, p.d - p.b) - m2() * p.b),
      Y = 0.5;
    K.cyl(0.09, 0.34, K.glass('#cfeef4', 0.18), [-0.95, Y + 0.12, 0]).rotation.z = Math.PI / 2;
    const an = K.cyl(0.05, 0.05, 'brass', [-0.86, Y + 0.12, 0]);
    an.rotation.z = 0.8;
    K.cyl(0.02, 0.05, K.glow('#ff9a5c', 2), [-1.05, Y + 0.12, 0]).rotation.z = Math.PI / 2;
    K.rod([-0.95, 0, 0], [-0.95, Y, 0], 0.012);
    K.box(0.2, 0.016, 0.2, 'iron', [-0.95, 0.008, 0]);
    const e = K.line('cool', 2, 5);
    e.set([
      [-1.03, Y + 0.12, 0],
      [-0.88, Y + 0.12, 0],
    ]);
    const hand = K.box(1, 0.6, 0.42, K.glass('#e8a58a', 0.32), [-0.1, Y, 0], 0.03),
      bone = K.box(1, 0.6, 0.1, K.paint('#f1ead8', { roughness: 0.6 }), [-0.1, Y, 0], 0.02),
      N = 24,
      rs = range(N, () => K.line('green', 3, 2.6, 1));
    const S = K.screen(
      0.5,
      0.62,
      [0.55, Y, 0],
      (g, W, H) => {
        const f = (I) => {
          const v = Math.round(255 * (1 - clamp(I * 2.4, 0, 1) ** 0.6));
          return `rgb(${v},${v},${Math.min(255, v + 6)})`;
        };
        g.fillStyle = '#050607';
        g.fillRect(0, 0, W, H);
        g.fillStyle = f(Ia());
        g.fillRect(W * 0.08, 0, W * 0.84, H);
        g.fillStyle = f(Ib());
        g.fillRect(W * 0.38, 0, W * 0.24, H);
      },
      300,
    );
    S.rotation.y = S.frame.rotation.y = -1.0;
    S.frame.position.set(0.558, Y, -0.004);
    let key;
    return {
      still: true,
      draw() {
        hand.scale.x = p.d * 0.022;
        bone.scale.x = p.b * 0.022;
        const q = Object.values(p).join();
        if (q !== key) {
          key = q;
          S.draw();
          rs.forEach((l, i) => {
            const z = (((i % 8) - 3.5) / 3.5) * 0.17,
              y = Y + (Math.floor(i / 8) - 1) * 0.16,
              B = Math.abs(z) < 0.05,
              x1 = -0.1 + p.d * 0.011;
            l.set(
              [
                [-0.86, Y + 0.12, 0],
                [-0.1 - p.d * 0.011, y, z],
                [0.46 + z * 0.5, y, z * 1.25],
              ],
              [1, 0.95, Math.sqrt(B ? Ib() : Ia())],
            );
          });
        }
      },
      out: () => [
        ['Qua mô mềm', n(Ia() * 100, 1), '%'],
        ['Qua chỗ có xương', n(Ib() * 100, 2), '%'],
        ['Độ tương phản', n((1 - Ib() / Ia()) * 100, 0), '%'],
      ],
      calc: () => [
        ['Bước sóng ngắn nhất', 'λ_{min} = {hc|eU}', `{1,24|${p.U}}`, n(1240 / p.U, 1) + ' pm'],
        ['Hệ số suy giảm mô mềm, mô hình', 'μ_1', '', n(m1(), 2) + ' cm⁻¹'],
        ['Hệ số suy giảm xương, mô hình', 'μ_2', '', n(m2(), 2) + ' cm⁻¹'],
        ['Cường độ sau mô mềm', 'I = I_0e^{−μ_1d}', `e^{−${n(m1(), 2)}·${n(p.d, 1)}}`, n(Ia() * 100, 1) + ' %'],
        ['Cường độ sau chỗ có xương', 'I = I_0e^{−μ_1(d − b) − μ_2b}', '', n(Ib() * 100, 2) + ' %'],
      ],
    };
  },
};

const WF = [
  [2.14, 'Caesium, 2,14 eV'],
  [2.3, 'Kali, 2,30 eV'],
  [2.75, 'Natri, 2,75 eV'],
  [4.31, 'Kẽm, 4,31 eV'],
  [4.65, 'Đồng, 4,65 eV'],
];
export const photo = {
  t: 'Hiện tượng quang điện',
  f: 'hf = A + W_{đmax}',
  hint: 'Dùng ánh sáng đỏ rất mạnh, rồi ánh sáng tím rất yếu. Loại nào bứt được electron?',
  box: [[0.05, 0.54, 0], 1.02, 0.56],
  at: 2,
  p: [
    ['l', 'Bước sóng', 'nm', 150, 750, 1, 400],
    ['I', 'Cường độ sáng', '%', 0, 100, 1, 60],
    ['A', 'Kim loại catôt', WF, 2.14],
    ['U', 'Hiệu điện thế giữa anôt và catôt', 'V', -4, 4, 0.05, 1],
  ],
  run(K, p) {
    const r = dice(19),
      E = () => HC / p.l,
      Wm = () => E() - p.A,
      Y = 0.5,
      xc = -1.0,
      xa = -0.2,
      tb = K.cyl(0.22, 0.98, K.glass('#cfeef4', 0.1), [-0.6, Y, 0]);
    tb.rotation.z = Math.PI / 2;
    const c = K.box(0.02, 0.28, 0.24, K.paint('#c9b98a', { metalness: 0.9, roughness: 0.3 }), [xc, Y, 0]),
      a = K.box(0.016, 0.28, 0.24, 'steel', [xa, Y, 0]);
    for (const x of [xc, xa]) K.rod([x, 0.03, 0], [x, Y - 0.14, 0], 0.006, 'brass');
    K.box(1.1, 0.03, 0.3, 'iron', [-0.6, 0.015, 0]);
    const bm = K.glow('#ffffff', 1.4, 0.3),
      be = K.cyl(0.075, 1, bm, null, 0.045),
      L0 = [-0.42, Y + 0.56, 0.12],
      C0 = [xc + 0.02, Y, 0];
    be.castShadow = false;
    K.span(be, C0, L0);
    const lp = K.cyl(0.06, 1, 'iron', null, 0.075),
      ld = C0.map((e, i) => L0[i] + (L0[i] - e) * 0.16);
    K.span(lp, L0, ld);
    const N = 90,
      d = K.dots(N, 0.011, 'cool', { glow: 2, seg: 9 }),
      Q = range(N, () => ({ on: 0 }));
    let acc = 0;
    const cur = () => {
      const w = Wm();
      if (w <= 0) return 0;
      const u = p.U;
      return p.I * (u >= 0.5 ? 1 : u <= -w ? 0 : ((u + w) / (w + 0.5)) ** 1.5);
    };
    const S = K.screen(0.92, 0.64, [0.66, 0.66, -0.2], (g, W, H) => {
      const q = K.axes(g, W, H, { x: [-4, 4], y: [0, 110], xl: 'U (V)', yl: 'Dòng quang điện', nx: 8, ny: 2 }),
        u0 = p.U;
      q.plot(
        (u) => {
          const s = p.U;
          p.U = u;
          const v = cur();
          p.U = s;
          return v;
        },
        -4,
        4,
        'cool',
        6,
      );
      q.dot(u0, cur(), 'hot', 13);
      if (Wm() > 0 && Wm() < 4) q.text('−Uₕ', -Wm(), 9, 'brass', 'center');
    });
    let key;
    return {
      free: true,
      step(dt) {
        const w = Wm(),
          L = xa - xc;
        if (w > 0) {
          acc += dt * p.I * 0.5;
          while (acc > 1) {
            acc--;
            const o = Q.find((q) => !q.on);
            if (!o) break;
            const e = w * (0.35 + 0.65 * r());
            Object.assign(o, { on: 1, x: 0, y: (r() - 0.5) * 0.18, z: (r() - 0.5) * 0.16, v: Math.sqrt(e), vy: (r() - 0.5) * 0.08 });
          }
        }
        for (const o of Q)
          if (o.on) {
            o.v += ((p.U / L) * 0.4 * dt * 0.5 * 2) / 2;
            o.x += o.v * 0.4 * dt;
            o.y += o.vy * dt;
            if (o.x > L - 0.015 || o.x < -0.001) o.on = 0;
          }
      },
      draw() {
        const v = p.l >= 380 && p.l <= 760 ? light(p.l) : [0.62, 0.45, 1];
        bm.color.setRGB(...v).multiplyScalar(K.dark ? 1.6 : 1);
        bm.opacity = (p.I / 100) * 0.5;
        let k = 0;
        for (const o of Q) if (o.on) d.at(k++, xc + 0.012 + o.x, Y + o.y, o.z);
        d.done(k);
        const q = Object.values(p).join();
        if (q !== key) {
          key = q;
          S.draw();
        }
      },
      out: () => [
        ['Năng lượng photon', n(E(), 2), 'eV'],
        Wm() > 0 ? ['Động năng cực đại', n(Wm(), 2), 'eV'] : ['Không có electron bứt ra', '', ''],
        ['Giới hạn quang điện', n(HC / p.A, 0), 'nm'],
      ],
      calc: () => [
        ['Năng lượng photon', 'ε = {hc|λ}', `{1240|${p.l}}`, n(E(), 2) + ' eV'],
        ['Giới hạn quang điện', 'λ_0 = {hc|A}', `{1240|${n(p.A, 2)}}`, n(HC / p.A, 0) + ' nm'],
        [
          'Động năng ban đầu cực đại',
          'W_{đmax} = ε − A',
          `${n(E(), 2)} − ${n(p.A, 2)}`,
          Wm() > 0 ? n(Wm(), 2) + ' eV' : 'nhỏ hơn 0, không xảy ra',
        ],
        ['Hiệu điện thế hãm', 'eU_h = W_{đmax}', '', Wm() > 0 ? n(Wm(), 2) + ' V' : '–'],
        ['Tốc độ cực đại', 'v = √[{2W_đ|m}]', '', Wm() > 0 ? n(Math.sqrt((2 * Wm() * QE) / 9.109e-31)) + ' m/s' : '–'],
      ],
    };
  },
};

export const spectrum = {
  t: 'Mức năng lượng và quang phổ vạch',
  f: 'hf = E_n − E_m',
  hint: 'Cho electron nhảy về mức 2 từ các mức 3, 4, 5, 6 để thấy bốn vạch của hydrogen.',
  box: [[0.05, 0.56, 0], 1.04, 0.58],
  at: 1,
  p: [
    ['a', 'Mức ban đầu', '', 2, 7, 1, 3, 1],
    ['b', 'Mức cuối', '', 1, 6, 1, 2, 1],
  ],
  run(K, p) {
    const hi = Math.max(p.a, p.b),
      lo = Math.min(p.a, p.b),
      ab = p.b > p.a,
      E = (k) => -13.6 / (k * k),
      dE = E(hi) - E(lo),
      l = dE ? HC / dE : 0,
      vis = l > 380 && l < 760,
      col = vis ? light(l) : l < 380 ? [0.62, 0.45, 1] : [0.8, 0.25, 0.2],
      O = [-0.6, 0.58, 0],
      R = (k) => 0.07 + (0.4 * (k - 1)) / 6,
      tl = 0.5;
    K.ball(0.03, K.glow('hot', 1.6), O);
    for (let k = 1; k <= 7; k++) {
      const r = K.line(k === hi || k === lo ? 'brass' : 'dim', 100, k === hi || k === lo ? 3.5 : 2, 0.8);
      r.set(
        range(97, (_, u) => [O[0] + R(k) * Math.cos(u * TAU), O[1] + R(k) * Math.sin(u * TAU) * 0.96, R(k) * Math.sin(u * TAU) * 0.28]),
      );
    }
    const e = K.ball(0.022, K.glow('cool', 2.2)),
      ph = K.line('#ffffff', 80, 6);
    ph.m.material.uniforms.slow.value.setRGB(...col).multiplyScalar(K.dark ? 2 : 1);
    K.cyl(0.08, 0.014, 'iron', [O[0], 0.007, 0]);
    K.rod([O[0], 0.01, 0], [O[0], O[1] - 0.5, 0], 0.006);
    const S = K.screen(0.86, 0.68, [0.62, 0.74, -0.2], (g, W, H) => {
        const Y = (v) => H - 40 - ((v + 13.6) / 13.6) * (H - 90);
        g.font = '600 24px "Be Vietnam Pro",sans-serif';
        g.textBaseline = 'middle';
        for (let k = 1; k <= 7; k++) {
          const y = Y(E(k)),
            on = k === hi || k === lo;
          g.strokeStyle = on ? K.c('brass') : K.C.dim;
          g.lineWidth = on ? 5 : 2.5;
          g.beginPath();
          g.moveTo(120, y);
          g.lineTo(W - 190, y);
          g.stroke();
          if (k < 5 || on) {
            g.fillStyle = on ? K.c('brass') : K.C.dim;
            g.textAlign = 'right';
            g.fillText(`n = ${k}`, 108, y);
            g.textAlign = 'left';
            g.fillText(`${n(E(k), 2)} eV`, W - 176, y);
          }
        }
        if (dE) {
          const x = W * 0.45,
            [y1, y2] = ab ? [Y(E(lo)), Y(E(hi))] : [Y(E(hi)), Y(E(lo))];
          g.strokeStyle = g.fillStyle = `rgb(${col.map((c) => Math.round(c * 255))})`;
          g.lineWidth = 6;
          g.beginPath();
          g.moveTo(x, y1);
          g.lineTo(x, y2);
          g.stroke();
          const s = Math.sign(y2 - y1);
          g.beginPath();
          g.moveTo(x, y2);
          g.lineTo(x - 13, y2 - s * 24);
          g.lineTo(x + 13, y2 - s * 24);
          g.fill();
        }
      }),
      Sp = K.screen(0.86, 0.16, [0.62, 0.2, 0.02], (g, W, H) => {
        const X = (v) => ((v - 380) / 380) * W;
        g.fillStyle = '#050607';
        g.fillRect(0, 0, W, H);
        for (const k of [3, 4, 5, 6]) {
          const v = HC / (E(k) - E(2)),
            c = light(v);
          g.fillStyle = `rgba(${c.map((q) => Math.round(q * 255))},${lo === 2 && hi === k ? 1 : 0.3})`;
          g.fillRect(X(v) - (lo === 2 && hi === k ? 5 : 2), 0, lo === 2 && hi === k ? 10 : 4, H);
        }
        g.fillStyle = '#9fb0b2';
        g.font = '500 20px "Be Vietnam Pro",sans-serif';
        for (const v of [400, 500, 600, 700]) g.fillText(`${v} nm`, X(v) + 6, H - 14);
      });
    let dn = 0;
    return {
      draw(t) {
        const T = 2.6,
          u = t % T,
          j = clamp((u - 0.9) / 0.18, 0, 1),
          r = R(p.a) + (R(p.b) - R(p.a)) * j,
          a = t * 2.2;
        e.position.set(O[0] + r * Math.cos(a), O[1] + r * Math.sin(a) * 0.96, r * Math.sin(a) * 0.28);
        const s = ab ? 0.95 - u : u - 1.0;
        if (dE && s > 0 && s < 1.5) {
          const x0 = O[0] - R(lo) - s * 0.55;
          ph.set(
            range(70, (_, v) => {
              const x = x0 - v * 0.24;
              return [x, O[1] + 0.04 * Math.sin(v * 40 * clamp(500 / l, 0.35, 2.2)) * Math.sin(v * Math.PI), 0.1];
            }),
            range(70, (_, v) => Math.sin(v * Math.PI) * clamp(3 - s * 2, 0, 1)),
          );
        } else ph.set([]);
        if (!dn) {
          dn = 1;
          S.draw();
          Sp.draw();
        }
      },
      out: () =>
        dE
          ? [
              ['Năng lượng photon', n(dE, 2), 'eV'],
              ['Bước sóng', n(l, 1), 'nm'],
              [ab ? 'Hấp thụ photon' : 'Phát xạ photon', vis ? 'nhìn thấy' : l < 380 ? 'tử ngoại' : 'hồng ngoại', ''],
            ]
          : [['Hai mức trùng nhau', '', '']],
      calc: () => [
        ['Mức năng lượng hydrogen', 'E_n = −{13,6|n^2} eV', '', `E${hi} = ${n(E(hi), 2)}; E${lo} = ${n(E(lo), 2)} eV`],
        ['Năng lượng photon', 'hf = E_{cao} − E_{thấp}', `${n(E(hi), 2)} − (${n(E(lo), 2)})`, n(dE, 2) + ' eV'],
        ['Bước sóng', 'λ = {hc|ε}', `{1240|${n(dE, 2)}}`, dE ? n(l, 1) + ' nm' : '–'],
        ['Vùng', lo === 1 ? 'dãy Lyman' : lo === 2 ? 'dãy Balmer' : lo === 3 ? 'dãy Paschen' : 'hồng ngoại', '', ''],
      ],
    };
  },
};

export const electron = {
  t: 'Lưỡng tính sóng hạt, nhiễu xạ electron',
  f: 'λ = {h|p} = {h|√[2meU]}',
  hint: 'Từng electron chạm màn như một hạt, nhưng rất nhiều electron tạo thành vân sóng.',
  box: [[0, 0.54, 0], 1.04, 0.55],
  at: 6,
  p: [
    ['U', 'Điện áp tăng tốc', 'kV', 1, 10, 0.1, 4, 1],
    ['d', 'Khoảng cách mặt mạng', 'pm', 80, 300, 1, 123, 1],
  ],
  run(K, p) {
    const lam = 1226.4 / Math.sqrt(p.U * 1000),
      r = dice(3),
      Y = 0.54,
      xs = 0.6,
      D = 1.0,
      th = 2 * Math.asin(clamp(lam / (2 * p.d), 0, 0.7)),
      th2 = 2 * Math.asin(clamp((lam * Math.sqrt(3)) / (2 * p.d), 0, 0.7)),
      R1 = D * Math.tan(th),
      R2 = D * Math.tan(th2);
    K.cyl(0.05, 0.34, 'iron', [-1.0, Y, 0]).rotation.z = Math.PI / 2;
    K.cyl(0.03, 0.06, 'brass', [-0.8, Y, 0]).rotation.z = Math.PI / 2;
    K.rod([-1, 0, 0], [-1, Y - 0.05, 0], 0.012);
    K.box(0.2, 0.016, 0.2, 'iron', [-1, 0.008, 0]);
    const f = K.box(0.006, 0.16, 0.16, K.paint('#3b444a', { metalness: 0.5 }), [-0.4, Y, 0]);
    K.ring(0.1, 0.008, 'brass', [-0.4, Y, 0]).rotation.y = Math.PI / 2;
    K.rod([-0.4, 0, 0], [-0.4, Y - 0.1, 0], 0.008);
    const H = [],
      sc = 0.36,
      S = K.screen(0.8, 0.8, [xs, Y, 0], () => {}, 640),
      cv = S.material.map.image,
      g = cv.getContext('2d');
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = '#05100b';
    g.fillRect(0, 0, 640, 640);
    S.rotation.y = S.frame.rotation.y = -1.2;
    S.frame.position.set(xs + 0.008, Y, -0.003);
    const N = 46,
      d = K.dots(N, 0.008, 'cool', { glow: 2.4, seg: 8 }),
      Q = range(N, () => ({ t: -r() * 1.1 }));
    const born = (o) => {
      const u = r(),
        s = () => (r() + r() + r() - 1.5) * 0.02,
        q = u < 0.16 ? Math.abs(s()) * 1.3 : u < 0.68 ? R1 + s() : R2 + s(),
        a = r() * TAU;
      o.t = 0;
      o.y = q * Math.cos(a);
      o.z = q * Math.sin(a);
    };
    let cnt = 0;
    const put = (y, z) => {
      cnt++;
      const X = 320 + (z / 0.4) * 320,
        V = 320 - (y / 0.4) * 320;
      g.fillStyle = 'rgba(120,255,170,.55)';
      g.beginPath();
      g.arc(X, V, 2.6, 0, TAU);
      g.fill();
      S.material.map.needsUpdate = true;
    };
    return {
      free: true,
      step(dt) {
        for (const o of Q) {
          o.t += dt;
          if (o.t > 0 && o.y === undefined) born(o);
          if (o.t > 1.1) {
            put(o.y, o.z);
            for (let i = 0; i < 9; i++) {
              const w = {};
              born(w);
              put(w.y, w.z);
            }
            born(o);
          }
        }
      },
      draw() {
        let c = 0;
        for (const o of Q) {
          if (o.y === undefined || o.t < 0) continue;
          const u = o.t / 1.1,
            x = -0.77 + u * (xs + 0.77),
            k = clamp((x + 0.4) / (xs + 0.4), 0, 1);
          d.at(c++, x, Y + o.y * k, o.z * k * 0.36);
        }
        d.done(c);
      },
      out: () => [
        ['Bước sóng de Broglie', n(lam, 1), 'pm'],
        ['Bán kính vòng thứ nhất', n(R1 * 13.5, 1), 'cm'],
        ['Số electron đã đến màn', String(cnt), ''],
      ],
      calc: () => {
        const v = Math.sqrt((2 * QE * p.U * 1000) / 9.109e-31);
        return [
          ['Tốc độ electron', 'v = √[{2eU|m}]', '', n(v) + ' m/s'],
          ['Bước sóng', 'λ = {h|mv}', `{6,63·10^{−34}|9,1·10^{−31}·${n(v)}}`, n(lam, 1) + ' pm'],
          ['Góc nhiễu xạ', '2dsin θ = λ', `sin θ = {${n(lam, 1)}|2·${p.d}}`, n(th / 2 / RAD, 2) + '°'],
          ['Bán kính vòng trên màn', 'r = Ltan 2θ', `13,5·tan ${n(th / RAD, 2)}°`, n(R1 * 13.5, 1) + ' cm'],
        ];
      },
    };
  },
};

const MAT = {
  cu: ['Kim loại (đồng)', 0],
  si: ['Bán dẫn (silicon)', 1.12],
  ge: ['Bán dẫn (germanium)', 0.67],
  c: ['Điện môi (kim cương)', 5.5],
};
export const bands = {
  t: 'Vùng năng lượng của chất rắn',
  f: 'n ∼ e^{−E_g/(2kT)}',
  hint: 'Nung nóng bán dẫn. Số electron nhảy lên vùng dẫn tăng, nên điện trở giảm.',
  box: [[0, 0.52, 0], 0.85, 0.56],
  at: 3,
  p: [
    ['m', 'Vật liệu', Object.entries(MAT).map(([k, v]) => [k, v[0]]), 'si', 1],
    ['T', 'Nhiệt độ', 'K', 50, 1000, 10, 300],
  ],
  run(K, p) {
    const Eg = MAT[p.m][1],
      r = dice(23),
      g = Eg ? 0.06 + Eg * 0.055 : -0.1,
      y1 = 0.12,
      h = 0.3,
      y2 = y1 + h + g;
    const v = K.box(1.3, h, 0.42, K.glass('#5cc8f5', 0.16), [0, y1 + h / 2, 0], 0.004),
      c = K.box(1.3, h, 0.42, K.glass('#ff9a5c', 0.14), [0, y2 + h / 2, 0], 0.004);
    K.label('Vùng hóa trị', [-0.86, y1 + h / 2, 0], { color: 'cool' });
    K.label('Vùng dẫn', [-0.83, y2 + h / 2 + (Eg ? 0 : 0.1), 0], { color: 'hot' });
    if (Eg) {
      const a = K.line('brass', 2, 4);
      a.set([
        [0.74, y1 + h, 0],
        [0.74, y2, 0],
      ]);
      K.label(`${n(Eg, 2)} eV`, [0.88, y1 + h + g / 2, 0], { color: 'brass' });
    }
    const N = 132,
      d = K.dots(N, 0.017, 'cool', { glow: 1.7, seg: 10 }),
      ho = K.dots(N, 0.017, '#ff8a5c', { glow: 0.8, seg: 10 }),
      P = range(N, (i) => ({
        h: [(((i % 11) + 0.5) / 11 - 0.5) * 1.22, y1 + 0.05 + (Math.floor(i / 11) % 4) * 0.066, (Math.floor(i / 44) - 1) * 0.13],
        u: 0,
        x: 0,
        y: 0,
        z: 0,
        w: r() * TAU,
      }));
    const kT = () => 8.617e-5 * p.T,
      fr = () => (Eg ? Math.exp(-Eg / (2 * kT())) : 1),
      goal = () =>
        Eg ? clamp(Math.round(N * 2.4 * Math.exp((-Eg / (2 * kT())) * 0.32)), 0, 60) * (Math.exp(-Eg / (2 * kT())) > 1e-13 ? 1 : 0) : 44;
    let tk = 0;
    return {
      free: true,
      step(dt) {
        tk -= dt;
        if (tk < 0) {
          tk = 0.05;
          const up = P.filter((o) => o.u),
            G = goal();
          if (up.length < G) {
            const o = P[Math.floor(r() * N)];
            if (!o.u) {
              o.u = 1;
              o.x = o.h[0];
              o.z = o.h[2];
              o.y = y2 + 0.04 + r() * 0.16;
              o.k = 0;
              o.v = 0.3 + r() * 0.3;
            }
          } else if (up.length > G || r() < 0.12) {
            const o = up[Math.floor(r() * up.length)];
            if (o) o.u = 0;
          }
        }
        for (const o of P)
          if (o.u) {
            o.k = Math.min(1, o.k + dt * 3);
            o.x += o.v * dt * (o.k === 1 ? 1 : 0);
            if (o.x > 0.62) o.x -= 1.24;
          }
      },
      draw(t, now) {
        let c = 0,
          q = 0;
        for (const o of P) {
          const j = 0.0015 + p.T * 6e-6;
          if (o.u) {
            d.at(c++, o.x, o.h[1] + (o.y - o.h[1]) * o.k, o.z);
            if (Eg) ho.at(q++, ...o.h, 0.7);
          } else d.at(c++, o.h[0] + j * Math.sin(now * 20 + o.w), o.h[1] + j * Math.cos(now * 23 + o.w), o.h[2]);
        }
        d.done(c);
        ho.done(q);
      },
      out: () => [
        ['Bề rộng vùng cấm', n(Eg, 2), 'eV'],
        ['Hệ số kích thích nhiệt', Eg ? n(fr()) : 'luôn có electron tự do', ''],
        ['Khi nóng lên', Eg ? 'dẫn điện tốt hơn' : 'dẫn điện kém hơn', ''],
      ],
      calc: () => [
        ['Năng lượng nhiệt', 'kT', `8,62·10^{−5}·${p.T}`, n(kT() * 1000, 1) + ' meV'],
        ['Hệ số kích thích', 'e^{−E_g/(2kT)}', Eg ? `e^{−${n(Eg, 2)}/(2·${n(kT(), 4)})}` : '', Eg ? n(fr()) : 'vùng cấm bằng 0'],
        ['Photon tạo cặp electron và lỗ trống', 'λ ≤ {hc|E_g}', Eg ? `{1240|${n(Eg, 2)}}` : '', Eg ? n(HC / Eg, 0) + ' nm' : '–'],
        ['Số hạt trên hình', 'đã phóng to nhiều lần để nhìn thấy', '', ''],
      ],
    };
  },
};
