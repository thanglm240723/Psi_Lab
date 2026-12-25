// Đại lượng đo, chạy loạt không đồ hoạ, khớp đường thẳng, và chuẩn hoá tài liệu thí nghiệm.
import { DT, isBody } from './physics.js';

export const KIND = {
  ball: 'Quả nặng',
  block: 'Khối hộp',
  cart: 'Xe trượt',
  hook: 'Điểm treo',
  ramp: 'Máng nghiêng',
  pulley: 'Ròng rọc',
  wall: 'Tấm chắn',
  gate: 'Cổng quang',
  ruler: 'Thước',
  lift: 'Thang máy',
  string: 'Dây',
  rod: 'Thanh cứng',
  spring: 'Lò xo',
};
export const MATS = {
  steel: ['Thép', 7850, 0.9, 0.3],
  brass: ['Đồng thau', 8500, 0.7, 0.3],
  wood: ['Gỗ', 650, 0.4, 0.4],
  rubber: ['Cao su', 1100, 0.8, 0.8],
  foam: ['Xốp', 30, 0.5, 0.5],
};
// khoá: [nhãn, đơn vị, hệ số hiển thị, min, max, bước] theo đơn vị hiển thị
const mv = [['m', 'Khối lượng', 'g', 1e3, 1, 5000, 1]],
  pf = [
    ['F', 'Lực kéo', 'N', 1, 0, 60, 0.1],
    ['Fd', 'Hướng lực kéo', '°', 1, -180, 180, 1],
    ['F0', 'Lực lúc đầu', 'N', 1, 0, 60, 0.1],
    ['Ft', 'Thời gian đổi lực', 's', 1, 0, 10, 0.1],
  ],
  tail = [
    ['e', 'Hệ số đàn hồi', '', 1, 0, 1, 0.01],
    ['mu', 'Hệ số ma sát', '', 1, 0, 1, 0.01],
    ['v0', 'Vận tốc đầu', 'm/s', 1, 0, 8, 0.01],
    ['dirv', 'Hướng ném', '°', 1, -180, 180, 1],
  ],
  xy = [
    ['x', 'Vị trí x', 'cm', 100, -160, 160, 0.5],
    ['y', 'Độ cao', 'cm', 100, 0, 180, 0.5],
  ];
export const FIELDS = {
  ball: [...mv, ['r', 'Bán kính', 'cm', 100, 1, 8, 0.1], ...tail, ...pf, ...xy],
  block: [...mv, ['w', 'Dài', 'cm', 100, 2, 40, 0.5], ['h', 'Cao', 'cm', 100, 2, 40, 0.5], ...tail, ...pf, ...xy],
  cart: [...mv, ...tail.slice(0, 3), ...pf, ...xy.slice(0, 1)],
  hook: xy,
  ramp: [['angle', 'Góc nghiêng', '°', 1, 0, 60, 0.5], ['len', 'Chiều dài', 'cm', 100, 40, 200, 1], xy[0]],
  pulley: [['r', 'Bán kính', 'cm', 100, 2, 15, 0.5], ...xy],
  wall: [['w', 'Dày', 'cm', 100, 1, 60, 0.5], ['h', 'Cao', 'cm', 100, 2, 60, 0.5], ...xy],
  lift: [['acc', 'Gia tốc', 'm/s²', 1, 0.1, 9, 0.1], ['H', 'Quãng đường lên', 'cm', 100, 10, 90, 1], ...xy],
  ruler: [['len', 'Chiều dài', 'cm', 100, 20, 160, 10], ...xy],
  string: [['len', 'Chiều dài', 'cm', 100, 5, 250, 0.5]],
  rod: [['len', 'Chiều dài', 'cm', 100, 5, 250, 0.5]],
  spring: [
    ['len', 'Chiều dài tự nhiên', 'cm', 100, 5, 120, 0.5],
    ['k', 'Độ cứng', 'N/m', 1, 1, 400, 1],
    ['c', 'Độ tắt dần', 'N·s/m', 1, 0, 2, 0.01],
  ],
};
export const get = (o, k) => (k === 'x' ? o.p[0] : k === 'y' ? o.p[1] : k === 'w' ? o.size[0] : k === 'h' ? o.size[1] : (o[k] ?? 0));

/* ---------- que đo gắn vào một lần chạy ---------- */
export class Probe {
  constructor(w) {
    this.w = w;
    this.b = {};
    for (const b of w.bodies)
      this.b[b.id] = {
        v: 0,
        y: b.x[1],
        z: [],
        ax: w.links.some((l) => (l.kind === 'string' || l.kind === 'rod') && ((l.a === b && l.b.st) || (l.b === b && l.a.st))) ? 0 : null,
        pv: null,
        x0: b.x.slice(),
      };
    this.l = {};
  }
  tick() {
    const w = this.w;
    for (const b of w.bodies) {
      const s = this.b[b.id],
        v = w.vel(b),
        sp = Math.hypot(...v);
      if (sp > s.v) s.v = sp;
      if (b.x[1] > s.y) s.y = b.x[1];
      if (s.ax == null && w.t > 0.08) {
        const d = b.x.map((q, i) => Math.abs(q - s.x0[i]));
        if (Math.max(...d) > 1e-4) s.ax = d[0] >= d[1] ? 0 : 1;
      }
      if (s.ax != null) {
        const q = v[s.ax];
        if (s.pv != null && s.pv * q < 0 && s.z.length < 40) s.z.push(w.t - (DT * q) / (q - s.pv));
        s.pv = q;
      }
    }
    for (const l of w.links) this.l[l.id] = Math.max(this.l[l.id] || 0, Math.abs(l.T));
  }
}
const evs = (w, id, t) => (w.gates.find((g) => g.id === id)?.ev || []).filter((e) => e.b <= t);
export function reading(w, pr, key, t = 1e9) {
  // null khi chưa đo được
  const [k, id, q] = key.split(':');
  if (k === 'gate') {
    const e = evs(w, id, t);
    if (q === 'T') return e.length > 2 ? (e[2].a + e[2].b - e[0].a - e[0].b) / 2 : null;
    if (!e.length) return null;
    const d = e[0].b - e[0].a;
    if (q === 'dt') return d;
    const o = w.doc.objects.find((o) => o.id === e[0].who);
    return (o.r ? 2 * o.r : o.size[0]) / d;
  }
  if (k === 'gates') {
    const [a, b] = id.split('>'),
      x = evs(w, a, t)[0],
      y = evs(w, b, t)[0];
    return x && y ? Math.abs(y.a - x.a) : null;
  }
  if (k === 'body') {
    const s = pr.b[id],
      h = w.hits[id];
    if (!s) return null;
    if (q === 'vmax') return s.v;
    if (q === 'ymax') return s.y;
    if (q === 'T') return s.z.length > 2 ? s.z[2] - s.z[0] : s.z.length > 1 ? 2 * (s.z[1] - s.z[0]) : null;
    if (q === 'range') return h ? Math.abs(h.x[0] - s.x0[0]) : null;
    if (q === 'tland') return h ? h.t : null;
  }
  if (k === 'link') return pr.l[id] ?? null;
  return null;
}
/* ---------- mọi tài liệu từ ngoài vào đều đi qua đây ---------- */
const num = (v, d, a, b) => {
    v = Number(v);
    return Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : d;
  },
  str = (v, d) => (typeof v === 'string' ? v : d).slice(0, 80),
  idOk = (v) => /^[\w-]{1,24}$/.test(v);
export function clean(d) {
  if (!d || !Array.isArray(d.objects)) throw Error('Mã không chứa thí nghiệm nào.');
  const E = d.env || {},
    out = {
      v: 1,
      title: str(d.title, 'Thí nghiệm mới'),
      formula: str(d.formula, ''),
      hint: typeof d.hint === 'string' ? d.hint.slice(0, 220) : '',
      env: { g: num(E.g, 9.81, 0, 30), rho: num(E.rho, E.air ? 1.2 : 0, 0, 50), fr: num(E.fr, 0, 0, 0.5), noise: !!E.noise },
      objects: [],
      links: [],
    },
    ids = new Set();
  out.env.air = out.env.rho > 0;
  for (const o of d.objects.slice(0, 40)) {
    if (!FIELDS[o?.type] || ['string', 'rod', 'spring'].includes(o.type) || !idOk(o.id) || ids.has(o.id)) continue;
    ids.add(o.id);
    const P = Array.isArray(o.p) ? o.p : [],
      q = {
        id: o.id,
        type: o.type,
        name: str(o.name, KIND[o.type]),
        p: [num(P[0], 0, -1.7, 1.7), num(P[1], 0.3, -0.9, 2.2), num(P[2], 0, -0.5, 0.5)],
      };
    if (isBody(o)) {
      Object.assign(q, {
        m: num(o.m, 0.2, 0.001, 5),
        e: num(o.e, o.type === 'cart' ? 1 : 0.5, 0, 1),
        mu: num(o.mu, o.type === 'cart' ? 0 : 0.3, 0, 2),
        v0: num(o.v0, 0, 0, 10),
        dirv: num(o.dirv, 0, -180, 180),
      });
      if (o.F || o.F0)
        Object.assign(q, { F: num(o.F, 0, 0, 100), Fd: num(o.Fd, 0, -180, 180), F0: num(o.F0, 0, 0, 100), Ft: num(o.Ft, 0, 0, 20) });
      if (typeof o.tag === 'string') q.tag = o.tag.slice(0, 4);
      if (o.look === 'person') q.look = 'person';
    }
    if (o.type === 'ball') {
      q.r = num(o.r, 0.025, 0.008, 0.12);
      q.mat = MATS[o.mat] ? o.mat : 'steel';
    }
    if (o.type === 'block' || o.type === 'cart' || o.type === 'wall') {
      const s = Array.isArray(o.size) ? o.size : [],
        D = { block: [0.1, 0.06, 0.08], cart: [0.16, 0.06, 0.08], wall: [0.04, 0.2, 0.16] }[o.type];
      q.size = D.map((v, i) => num(s[i], v, 0.01, 1.2));
      q.rot = num(o.rot, 0, -180, 180);
      if (o.color != null) q.color = Math.round(num(o.color, 0, 0, 2));
      if (o.type === 'block') q.mat = MATS[o.mat] ? o.mat : 'wood';
    }
    if (o.type === 'ramp') {
      q.angle = num(o.angle, 25, 0, 60);
      q.len = num(o.len, 1.2, 0.3, 2.2);
      q.width = 0.12;
      q.dir = o.dir === -1 ? -1 : 1;
    }
    if (o.type === 'lift') {
      q.acc = num(o.acc, 1.5, 0.1, 9);
      q.H = num(o.H, 0.5, 0.05, 0.9);
      q.size = [0.26, 0.02, 0.2];
      q.p[1] = Math.max(0.02, q.p[1]);
    }
    if (o.type === 'pulley') q.r = num(o.r, 0.06, 0.015, 0.2);
    if (o.type === 'gate') q.rot = num(o.rot, 0, -90, 90);
    if (o.type === 'ruler') {
      q.len = num(o.len, 1, 0.1, 3);
      q.rot = o.rot ? 90 : 0;
    }
    out.objects.push(q);
  }
  const by = Object.fromEntries(out.objects.map((o) => [o.id, o]));
  for (const l of (Array.isArray(d.links) ? d.links : []).slice(0, 40)) {
    if (
      !['string', 'rod', 'spring'].includes(l?.type) ||
      !idOk(l.id) ||
      ids.has(l.id) ||
      !by[l.a] ||
      !by[l.b] ||
      l.a === l.b ||
      !['hook', 'ball', 'block', 'cart'].includes(by[l.a].type) ||
      !['hook', 'ball', 'block', 'cart'].includes(by[l.b].type) ||
      (!isBody(by[l.a]) && !isBody(by[l.b]))
    )
      continue;
    if (l.via && by[l.via]?.type !== 'pulley') continue;
    ids.add(l.id);
    const q = { id: l.id, type: l.via ? 'string' : l.type, name: str(l.name, KIND[l.type]), a: l.a, b: l.b, len: num(l.len, 0.5, 0.02, 6) };
    if (l.via) q.via = l.via;
    if (l.type === 'spring') {
      q.k = num(l.k, 20, 0.5, 1000);
      q.c = num(l.c, 0, 0, 5);
    }
    out.links.push(q);
  }
  const V = d.view || {},
    all = ids;
  out.view = {
    graph: all.has(V.graph) ? V.graph : out.objects.find(isBody)?.id || '',
    q: str(V.q, 'x'),
    vec: (Array.isArray(V.vec) ? V.vec : ['v']).filter((k) => 'PNfTFvKD'.includes(k) && k.length === 1),
    strobe: !!V.strobe,
    trail: !!V.trail,
  };
  // những thông số và kết quả thật sự liên quan đến thí nghiệm này
  out.focus = (Array.isArray(d.focus) ? d.focus : [])
    .slice(0, 10)
    .map((q) => ({ id: String(q?.id), k: String(q?.k), label: str(q?.label, '').slice(0, 40), ...(q?.drag ? { drag: true } : {}) }))
    .filter((q) =>
      q.id === 'env'
        ? ['g', 'air', 'rho', 'fr'].includes(q.k)
        : ids.has(q.id) &&
          (q.k === 'ang' || FIELDS[[...out.objects, ...out.links].find((o) => o.id === q.id).type].some((f) => f[0] === q.k)),
    );
  out.out = (Array.isArray(d.out) ? d.out : [])
    .slice(0, 3)
    .map((q) => ({ key: String(q?.key), label: str(q?.label, '').slice(0, 40) }))
    .filter((q) => /^((v|a|N|f|T|amp|E):[\w-]+|body:[\w-]+:(T|range|tland))$/.test(q.key) && ids.has(q.key.split(':')[1]));
  return out;
}
export const encode = (d) =>
  'PS1.' +
  btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(d, (k, v) => (typeof v === 'number' ? +v.toFixed(5) : v)))))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
export const decode = (s) => {
  s = s
    .trim()
    .replace(/^PS1\./, '')
    .replace(/-/g, '+')
    .replace(/_/g, '/');
  try {
    s = new TextDecoder().decode(Uint8Array.from(atob(s), (c) => c.charCodeAt(0)));
    s = JSON.parse(s);
  } catch {
    throw Error('Mã thí nghiệm bị thiếu hoặc sai ký tự. Hãy chép lại toàn bộ mã.');
  }
  return clean(s);
};
