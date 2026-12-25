// Cách tính cho các mẫu dựng trên bàn lab. Mỗi hàm nhận tài liệu thí nghiệm, trả về [tên, công thức, thay số, kết quả].
import { byId } from './edit.js';
import { RAD, n } from './topics/kit.js';

const kg = (m) => n(m, 3),
  cos = (a) => Math.cos(a * RAD),
  sin = (a) => Math.sin(a * RAD);

export const WORK = {
  incline(d) {
    const r = byId(d, 'r'),
      b = byId(d, 'b'),
      g = d.env.g,
      a = g * (sin(r.angle) - b.mu * cos(r.angle));
    return [
      ['Trọng lượng', 'P = mg', `${kg(b.m)}·${n(g, 2)}`, n(b.m * g, 2) + ' N'],
      ['Phản lực', 'N = mgcos α', `${n(b.m * g, 2)}·cos ${n(r.angle, 1)}°`, n(b.m * g * cos(r.angle), 2) + ' N'],
      ['Lực ma sát trượt', 'F_{ms} = μN', `${n(b.mu, 2)}·${n(b.m * g * cos(r.angle), 2)}`, n(b.mu * b.m * g * cos(r.angle), 2) + ' N'],
      ['Gia tốc', 'a = g(sin α − μcos α)', '', a > 0 ? n(a, 2) + ' m/s²' : 'vật đứng yên'],
      ['Điều kiện đứng yên', 'tan α ≤ μ', `${n(Math.tan(r.angle * RAD), 2)} và ${n(b.mu, 2)}`, a > 0 ? 'vật trượt' : 'vật đứng yên'],
    ];
  },
  projectile(d) {
    const b = byId(d, 'b'),
      g = d.env.g,
      vx = b.v0 * cos(b.dirv),
      vy = b.v0 * sin(b.dirv);
    return [
      ['Vận tốc ngang', 'v_x = v_0cos α', `${n(b.v0, 2)}·cos ${n(b.dirv, 0)}°`, n(vx, 2) + ' m/s'],
      ['Vận tốc đứng ban đầu', 'v_y = v_0sin α', `${n(b.v0, 2)}·sin ${n(b.dirv, 0)}°`, n(vy, 2) + ' m/s'],
      ['Thời gian bay', 't = {2v_0sin α|g}', `{2·${n(vy, 2)}|${n(g, 2)}}`, g ? n((2 * vy) / g, 2) + ' s' : '–'],
      ['Tầm cao', 'H = {v_0^2sin^2α|2g}', '', g ? n((vy * vy) / 2 / g, 2) + ' m' : '–'],
      ['Tầm xa, không có lực cản', 'L = {v_0^2sin 2α|g}', '', g ? n((2 * vx * vy) / g, 2) + ' m' : '–'],
    ];
  },
  collision(d) {
    const a = byId(d, 'a'),
      b = byId(d, 'b'),
      e = Math.min(a.e, b.e),
      p = a.m * a.v0 + b.m * b.v0,
      V = p / (a.m + b.m),
      k = (e * (a.v0 - b.v0)) / (a.m + b.m),
      v1 = V - b.m * k,
      v2 = V + a.m * k,
      W = (u, v) => (a.m * u * u + b.m * v * v) / 2;
    return [
      ['Tổng động lượng trước va chạm', 'p = m_1v_1 + m_2v_2', `${kg(a.m)}·${n(a.v0, 2)} + ${kg(b.m)}·${n(b.v0, 2)}`, n(p, 3) + ' kg·m/s'],
      ['Tốc độ khối tâm', 'V = {p|m_1 + m_2}', `{${n(p, 3)}|${kg(a.m + b.m)}}`, n(V, 3) + ' m/s'],
      ['Sau va chạm', "v' = V ∓ {e·m(v_1 − v_2)|m_1 + m_2}", `e = ${n(e, 2)}`, `${n(v1, 2)} và ${n(v2, 2)} m/s`],
      ['Động năng trước', 'W = ½m_1v_1^2 + ½m_2v_2^2', '', n(W(a.v0, b.v0) * 1000, 1) + ' mJ'],
      ['Động năng sau', '', '', `${n(W(v1, v2) * 1000, 1)} mJ, ${e === 1 ? 'bảo toàn' : 'đã giảm'}`],
    ];
  },
  spring(d) {
    const s = d.links.find((l) => l.type === 'spring'),
      b = byId(d, s.b),
      g = d.env.g,
      T = 2 * Math.PI * Math.sqrt(b.m / s.k);
    return [
      ['Độ dãn khi cân bằng', 'Δl = {mg|k}', `{${kg(b.m)}·${n(g, 2)}|${n(s.k, 1)}}`, n(((b.m * g) / s.k) * 100, 1) + ' cm'],
      ['Tần số góc', 'ω = √[{k|m}]', `√[{${n(s.k, 1)}|${kg(b.m)}}]`, n(Math.sqrt(s.k / b.m), 2) + ' rad/s'],
      ['Chu kì', 'T = 2π√[{m|k}]', '', n(T, 3) + ' s'],
      ['Tần số', 'f = {1|T}', '', n(1 / T, 2) + ' Hz'],
    ];
  },
  cradle(d) {
    const L = d.links[0].len,
      h = byId(d, d.links[0].a),
      b = byId(d, d.links[0].b),
      c = (h.p[1] - b.p[1]) / L,
      g = d.env.g,
      v = Math.sqrt(Math.max(0, 2 * g * L * (1 - c)));
    return [
      ['Tốc độ bi đầu khi chạm', 'v = √[2gl(1 − cos θ)]', `√[2·${n(g, 2)}·${n(L, 2)}·(1 − ${n(c, 3)})]`, n(v, 2) + ' m/s'],
      ['Động lượng truyền qua dãy bi', 'p = mv', `${kg(b.m)}·${n(v, 2)}`, n(b.m * v, 3) + ' kg·m/s'],
      ['Động năng', 'W_đ = ½mv^2', '', n((b.m * v * v) / 2, 3) + ' J'],
      ['Vì sao chỉ một bi bật lên', 'k·mu = mv,  k·½mu^2 = ½mv^2', '', 'chỉ có nghiệm k = 1, u = v'],
    ];
  },
  atwood(d) {
    const l = d.links.find((q) => q.via),
      a = byId(d, l.a),
      b = byId(d, l.b),
      g = d.env.g,
      A = (g * Math.abs(a.m - b.m)) / (a.m + b.m);
    return [
      ['Gia tốc', 'a = g{∣m_1 − m_2∣|m_1 + m_2}', `${n(g, 2)}·{${kg(Math.abs(a.m - b.m))}|${kg(a.m + b.m)}}`, n(A, 2) + ' m/s²'],
      ['Lực căng dây', 'T = {2m_1m_2g|m_1 + m_2}', '', n((2 * a.m * b.m * g) / (a.m + b.m), 2) + ' N'],
      ['Quãng đường sau 0,5 s', 's = ½at^2', `½·${n(A, 2)}·0,5^2`, n(A * 0.125 * 100, 1) + ' cm'],
    ];
  },
  air(d) {
    const g = d.env.g,
      rho = d.env.rho || (d.env.air ? 1.2 : 0),
      L = d.objects.filter((o) => o.type === 'ball').slice(0, 2),
      vt = (o) => Math.sqrt((2 * o.m * g) / (rho * 0.47 * Math.PI * o.r ** 2)),
      h = L[0].p[1] - L[0].r;
    return [
      ['Rơi tự do, không cản', 't = √[{2h|g}]', `√[{2·${n(h, 2)}|${n(g, 2)}}]`, n(Math.sqrt((2 * h) / g), 3) + ' s'],
      ['Lực cản không khí', 'F_c = ½ρC_dSv^2', 'C_d = 0,47', `ρ = ${n(rho, 1)} kg/m³`],
      ...L.map((o) => [
        `Tốc độ giới hạn, ${o.name.toLowerCase()}`,
        'v_{gh} = √[{2mg|ρC_dS}]',
        '',
        rho ? n(vt(o), 1) + ' m/s' : 'không có, chân không',
      ]),
    ];
  },
  domino(d) {
    const r = d.objects.find((o) => o.type === 'ramp'),
      b = d.objects.find((o) => o.type === 'ball'),
      g = d.env.g,
      h = b.p[1] - b.r / cos(r.angle),
      v = Math.sqrt((10 / 7) * g * Math.max(0, h));
    return [
      ['Độ cao của bi so với chân máng', 'h', '', n(h * 100, 1) + ' cm'],
      ['Thế năng ban đầu', 'W_t = mgh', `${kg(b.m)}·${n(g, 2)}·${n(h, 3)}`, n(b.m * g * h, 3) + ' J'],
      ['Bi lăn nên có thêm động năng quay', 'mgh = ½mv^2 + ½Iω^2', 'I = {2|5}mr^2', ''],
      ['Tốc độ ở chân máng', 'v = √[{10|7}gh]', '', n(v, 2) + ' m/s'],
    ];
  },
};
/** Khối HTML dùng chung cho mọi phần cách tính. */
export const rows = (R, fm) =>
  R.map(
    ([l, f, s, r]) =>
      `<section><h4>${l}</h4>${f ? `<p class="fm">${fm(f)}</p>` : ''}${s ? `<p class="fm sub">${s.includes('=') ? '' : '= '}${fm(s)}</p>` : ''}${r ? `<b>${s && !s.includes('=') ? '= ' : ''}${fm(String(r), true)}</b>` : ''}</section>`,
  ).join('');
