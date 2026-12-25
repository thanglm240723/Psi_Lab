// Lõi vật lý của Physics Sandbox.
// Tích phân leapfrog (bậc 2, symplectic) bước cố định 1/2400 s. Dây, thanh, ròng rọc giải bằng
// ràng buộc vị trí SHAKE; va chạm dùng định luật Newton với hệ số đàn hồi e; ma sát Coulomb.
// Đơn vị SI. Mặt bàn thí nghiệm ở y = 0. Lõi không phụ thuộc đồ hoạ nên chạy được trong Node để kiểm thử.
export const H = 1 / 2400,
  REC = 20,
  DT = H * REC;
export const BENCH = { x: 1.6, z: 0.6, t: 0.05, floor: -0.92, wall: -0.78 };
export const STATIC = new Set(['hook', 'ramp', 'pulley', 'wall', 'gate', 'ruler', 'lift']);
export const isBody = (o) => !STATIC.has(o.type);
const RAD = Math.PI / 180;
export const AIR = 1.2; // khối lượng riêng không khí, kg/m³

// lực kéo không đổi, hoặc đổi đều từ F0 đến F trong Ft giây
export const pullAt = (o, t) => (o.Ft ? (o.F0 || 0) + ((o.F || 0) - (o.F0 || 0)) * Math.min(1, t / o.Ft) : o.F || 0);
export function liftAt(o, t) {
  // thang máy: nhanh dần, đều, chậm dần, nghỉ rồi đi xuống theo cùng quy luật
  const a = Math.max(0.05, o.acc),
    T = Math.sqrt(o.H / (1.6 * a)),
    c = 0.6 * T,
    R = 0.6,
    M = 2 * T + c,
    P = 2 * (M + R);
  let s = t - R / 2;
  if (s < 0) return { y: o.p[1], v: 0, a: 0 };
  s %= P;
  const dn = s >= M + R;
  if (dn) s -= M + R;
  let y, v, A;
  if (s < T) {
    y = (a * s * s) / 2;
    v = a * s;
    A = a;
  } else if (s < T + c) {
    y = (a * T * T) / 2 + a * T * (s - T);
    v = a * T;
    A = 0;
  } else if (s < M) {
    const q = M - s;
    y = o.H - (a * q * q) / 2;
    v = a * q;
    A = -a;
  } else {
    y = o.H;
    v = A = 0;
  }
  return dn ? { y: o.p[1] + o.H - y, v: -v, a: -A } : { y: o.p[1] + y, v, a: A };
}

/* ---------- đại số ---------- */
const quatZ = (a) => [0, 0, Math.sin(a / 2), Math.cos(a / 2)];
function rot(q, R) {
  const [x, y, z, w] = q;
  R[0] = 1 - 2 * (y * y + z * z);
  R[1] = 2 * (x * y - z * w);
  R[2] = 2 * (x * z + y * w);
  R[3] = 2 * (x * y + z * w);
  R[4] = 1 - 2 * (x * x + z * z);
  R[5] = 2 * (y * z - x * w);
  R[6] = 2 * (x * z - y * w);
  R[7] = 2 * (y * z + x * w);
  R[8] = 1 - 2 * (x * x + y * y);
  return R;
}
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const col = (R, i) => [R[i], R[3 + i], R[6 + i]];
const local = (b, p) => {
  const d = sub(p, b.x),
    R = b.R;
  return [R[0] * d[0] + R[3] * d[1] + R[6] * d[2], R[1] * d[0] + R[4] * d[1] + R[7] * d[2], R[2] * d[0] + R[5] * d[1] + R[8] * d[2]];
};
const world = (b, l) => {
  const R = b.R,
    x = b.x;
  return [
    x[0] + R[0] * l[0] + R[1] * l[1] + R[2] * l[2],
    x[1] + R[3] * l[0] + R[4] * l[1] + R[5] * l[2],
    x[2] + R[6] * l[0] + R[7] * l[1] + R[8] * l[2],
  ];
};
const dirW = (R, l) => [
  R[0] * l[0] + R[1] * l[1] + R[2] * l[2],
  R[3] * l[0] + R[4] * l[1] + R[5] * l[2],
  R[6] * l[0] + R[7] * l[1] + R[8] * l[2],
];
function invI(b, v) {
  // I^-1 (hệ thế giới) nhân v
  const R = b.R,
    I = b.ii;
  const a = (R[0] * v[0] + R[3] * v[1] + R[6] * v[2]) * I[0],
    c = (R[1] * v[0] + R[4] * v[1] + R[7] * v[2]) * I[1],
    d = (R[2] * v[0] + R[5] * v[1] + R[8] * v[2]) * I[2];
  return [R[0] * a + R[1] * c + R[2] * d, R[3] * a + R[4] * c + R[5] * d, R[6] * a + R[7] * c + R[8] * d];
}

/* ---------- hình học dùng chung với giao diện ---------- */
export const RAMP_T = 0.024;
export function rampFrame(o) {
  // p: mép dưới của mặt máng; máng dốc lên theo hướng dir
  const a = o.angle * RAD,
    d = o.dir || 1;
  const u = [Math.cos(a) * d, Math.sin(a), 0],
    n = [-Math.sin(a) * d, Math.cos(a), 0];
  const c = [0, 1, 2].map((i) => o.p[i] + (u[i] * o.len) / 2 - (n[i] * RAMP_T) / 2);
  return { u, n, c, rotZ: a * d };
}
export function pulleyPath(o, a, b) {
  // dây vắt qua đỉnh ròng rọc, a bên trái, b bên phải
  const r = o.r,
    c = o.p,
    f = (p, s) => {
      const x = p[0] - c[0],
        y = p[1] - c[1],
        z = p[2] - c[2],
        d = Math.max(Math.hypot(x, y), r * 1.0001);
      const t = Math.atan2(y, x) + s * Math.acos(r / d),
        T = [c[0] + r * Math.cos(t), c[1] + r * Math.sin(t), c[2]];
      const L = Math.hypot(p[0] - T[0], p[1] - T[1], z);
      return { t, T, L, g: L > 1e-9 ? [(p[0] - T[0]) / L, (p[1] - T[1]) / L, z / L] : [0, -1, 0] };
    };
  const A = f(a, -1),
    B = f(b, 1);
  let arc = (A.t - B.t) % (2 * Math.PI);
  if (arc < 0) arc += 2 * Math.PI;
  if (arc > 1.75 * Math.PI) arc -= 2 * Math.PI;
  return { A, B, arc, len: A.L + B.L + arc * r };
}

/* ---------- va chạm ---------- */
const MARGIN = 1e-3;
function sphereSphere(a, b, out) {
  const d = sub(b.x, a.x),
    L = Math.hypot(...d),
    g = L - a.r - b.r;
  if (g > MARGIN) return;
  const n = L > 1e-9 ? d.map((v) => v / L) : [0, 1, 0];
  out(
    a,
    b,
    n,
    [0, 1, 2].map((i) => a.x[i] + n[i] * a.r),
    g,
    0,
  );
}
function sphereBox(s, b, out) {
  const l = local(b, s.x),
    h = b.he,
    c = l.map((v, i) => Math.max(-h[i], Math.min(h[i], v)));
  let d = sub(l, c),
    L = Math.hypot(...d),
    n,
    g,
    p;
  if (L > 1e-9) {
    g = L - s.r;
    if (g > MARGIN) return;
    n = d.map((v) => v / L);
    p = c;
  } else {
    let k = 0,
      m = 1e9;
    for (let i = 0; i < 3; i++)
      if (h[i] - Math.abs(l[i]) < m) {
        m = h[i] - Math.abs(l[i]);
        k = i;
      }
    n = [0, 0, 0];
    n[k] = Math.sign(l[k]) || 1;
    g = -m - s.r;
    p = l.slice();
    p[k] = n[k] * h[k];
  }
  out(b, s, dirW(b.R, n), world(b, p), g, 0);
}
function plane(b, n, off, out) {
  // n·x >= off
  if (b.r) {
    const g = dot(n, b.x) - off - b.r;
    if (g < MARGIN)
      out(
        null,
        b,
        n,
        [0, 1, 2].map((i) => b.x[i] - n[i] * (b.r + g)),
        g,
        0,
      );
    return;
  }
  if (dot(n, b.x) - off > b.br) return;
  for (let i = 0; i < 8; i++) {
    const p = world(b, [i & 1 ? b.he[0] : -b.he[0], i & 2 ? b.he[1] : -b.he[1], i & 4 ? b.he[2] : -b.he[2]]),
      g = dot(n, p) - off;
    if (g < MARGIN) out(null, b, n, p, g, i);
  }
}
function boxBox(a, b, out) {
  const d = sub(b.x, a.x),
    Ax = [0, 1, 2].map((i) => col(a.R, i)),
    Bx = [0, 1, 2].map((i) => col(b.R, i));
  let best = -1e9,
    axis = null,
    kind = 0,
    id = 0;
  const reach = (X, h, n) => Math.abs(dot(X[0], n)) * h[0] + Math.abs(dot(X[1], n)) * h[1] + Math.abs(dot(X[2], n)) * h[2];
  for (let k = 0; k < 6; k++) {
    const n = k < 3 ? Ax[k] : Bx[k - 3],
      t = dot(d, n),
      s = Math.abs(t) - reach(Ax, a.he, n) - reach(Bx, b.he, n);
    if (s > MARGIN) return;
    if (s > best + (k ? 1e-6 : 0)) {
      best = s;
      axis = t < 0 ? n.map((v) => -v) : n;
      kind = k < 3 ? 0 : 1;
      id = k % 3;
    }
  }
  let eb = -1e9,
    ea = null,
    ei = 0,
    ej = 0;
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 3; j++) {
      let n = cross(Ax[i], Bx[j]);
      const L = Math.hypot(...n);
      if (L < 1e-3) continue;
      n = n.map((v) => v / L);
      const t = dot(d, n),
        s = Math.abs(t) - reach(Ax, a.he, n) - reach(Bx, b.he, n);
      if (s > MARGIN) return;
      if (s > eb) {
        eb = s;
        ea = t < 0 ? n.map((v) => -v) : n;
        ei = i;
        ej = j;
      }
    }
  if (ea && eb > best + 5e-4 && eb > best * 0.9) {
    // cạnh chạm cạnh
    const n = ea,
      pa = a.x.slice(),
      pb = b.x.slice();
    for (let k = 0; k < 3; k++) {
      if (k !== ei) {
        const s = dot(Ax[k], n) > 0 ? 1 : -1;
        for (let q = 0; q < 3; q++) pa[q] += s * a.he[k] * Ax[k][q];
      }
      if (k !== ej) {
        const s = dot(Bx[k], n) > 0 ? -1 : 1;
        for (let q = 0; q < 3; q++) pb[q] += s * b.he[k] * Bx[k][q];
      }
    }
    const u = Ax[ei],
      v = Bx[ej],
      w = sub(pb, pa),
      uv = dot(u, v),
      den = 1 - uv * uv,
      s = (dot(u, w) - uv * dot(v, w)) / den;
    out(
      a,
      b,
      n,
      [0, 1, 2].map((q) => pa[q] + u[q] * s + (n[q] * eb) / 2),
      eb,
      20 + ei * 3 + ej,
    );
    return;
  }
  const flip = kind === 1,
    P = flip ? b : a,
    Q = flip ? a : b,
    PX = flip ? Bx : Ax,
    QX = flip ? Ax : Bx,
    n = flip ? axis.map((v) => -v) : axis;
  let m = -1,
    k = 0;
  for (let i = 0; i < 3; i++) {
    const t = Math.abs(dot(QX[i], n));
    if (t > m) {
      m = t;
      k = i;
    }
  }
  const sg = dot(QX[k], n) > 0 ? -1 : 1,
    k1 = (k + 1) % 3,
    k2 = (k + 2) % 3;
  let poly = [
    [1, 1],
    [-1, 1],
    [-1, -1],
    [1, -1],
  ].map(([s, t]) => [0, 1, 2].map((q) => Q.x[q] + sg * Q.he[k] * QX[k][q] + s * Q.he[k1] * QX[k1][q] + t * Q.he[k2] * QX[k2][q]));
  for (const i of [(id + 1) % 3, (id + 2) % 3])
    for (const s of [1, -1]) {
      const nn = PX[i],
        lim = P.he[i] + s * dot(nn, P.x),
        f = (p) => s * dot(nn, p) - lim,
        r = [];
      for (let q = 0; q < poly.length; q++) {
        const A = poly[q],
          B = poly[(q + 1) % poly.length],
          fa = f(A),
          fb = f(B);
        if (fa <= 1e-9) r.push(A);
        if (fa > 1e-9 !== fb > 1e-9) {
          const t = fa / (fa - fb);
          r.push([0, 1, 2].map((z) => A[z] + t * (B[z] - A[z])));
        }
      }
      poly = r;
      if (!poly.length) return;
    }
  const top = dot(n, P.x) + P.he[id];
  if (poly.length > 4) {
    // giữ 4 điểm trải rộng nhất
    const c = [0, 1, 2].map((z) => poly.reduce((s, p) => s + p[z], 0) / poly.length),
      t1 = PX[(id + 1) % 3],
      t2 = PX[(id + 2) % 3];
    poly = [
      [1, 1],
      [-1, 1],
      [-1, -1],
      [1, -1],
    ].map(
      ([s, t]) =>
        poly.reduce(
          (o, p) => {
            const w = sub(p, c),
              v = s * dot(w, t1) + t * dot(w, t2);
            return v > o[0] ? [v, p] : o;
          },
          [-1e9],
        )[1],
    );
    poly = [...new Set(poly)];
  }
  poly.forEach((p, i) => {
    const g = dot(n, p) - top;
    if (g < MARGIN) out(a, b, axis, p, g, i);
  });
}

/* ---------- thế giới ---------- */
export class World {
  constructor(doc) {
    this.doc = doc;
    const env = doc.env || {};
    this.g = env.g ?? 9.81;
    this.rho = env.rho ?? (env.air ? AIR : 0);
    this.fr = env.fr || 0;
    this.n = 0;
    this.t = 0;
    this.bodies = [];
    this.map = {};
    this.statics = [];
    this.links = [];
    this.gates = [];
    this.cache = new Map();
    this.hits = {};
    this.log = [];
    this.last = {};
    this.hand = null;
    this.fresh = true;
    const st = (x, he, q) => {
      const b = {
        x,
        he,
        q,
        R: rot(q, []),
        im: 0,
        ii: [0, 0, 0],
        v: [0, 0, 0],
        w: [0, 0, 0],
        e: 1,
        mu: 1e9,
        br: Math.hypot(...he),
        st: true,
      };
      this.statics.push(b);
      return b;
    };
    st([0, -BENCH.t / 2, 0], [BENCH.x, BENCH.t / 2, BENCH.z], quatZ(0)).bench = true;
    for (const o of doc.objects) {
      if (isBody(o)) {
        const s = o.size,
          m = o.m,
          b = {
            id: o.id,
            x: o.p.slice(),
            q: quatZ((o.rot || 0) * RAD),
            v: [0, 0, 0],
            w: [0, 0, 0],
            m,
            im: 1 / m,
            e: o.e ?? 1,
            mu: o.mu ?? 0,
            a: [0, 0, 0],
            F: {},
          };
        if (o.F || o.F0) b.o = o;
        const sp = o.v0 || 0,
          an = (o.dirv || 0) * RAD;
        b.v = [sp * Math.cos(an), sp * Math.sin(an), 0];
        if (o.type === 'ball') {
          b.r = o.r;
          b.br = o.r;
          const I = 0.4 * m * o.r * o.r;
          b.ii = [1 / I, 1 / I, 1 / I];
          b.cda = 0.47 * Math.PI * o.r * o.r;
        } else {
          b.he = s.map((v) => v / 2);
          b.br = Math.hypot(...b.he);
          b.ii = [12 / (m * (s[1] ** 2 + s[2] ** 2)), 12 / (m * (s[0] ** 2 + s[2] ** 2)), 12 / (m * (s[0] ** 2 + s[1] ** 2))];
          b.cda = 1.05 * s[1] * s[2];
        }
        b.R = rot(b.q, []);
        b.x0 = b.x.slice();
        b.N = [0, 0, 0];
        b.f = [0, 0, 0];
        b.T = [0, 0, 0];
        b.i = this.bodies.length;
        this.bodies.push(b);
        this.map[o.id] = b;
      } else if (o.type === 'ramp') {
        const f = rampFrame(o);
        st(f.c, [o.len / 2, RAMP_T / 2, o.width / 2], quatZ(f.rotZ)).id = o.id;
      } else if (o.type === 'wall')
        st(
          o.p.slice(),
          o.size.map((v) => v / 2),
          quatZ((o.rot || 0) * RAD),
        ).id = o.id;
      else if (o.type === 'lift') {
        const q = st([o.p[0], o.p[1] - 0.01, o.p[2]], [o.size[0] / 2, 0.01, o.size[2] / 2], quatZ(0));
        q.id = o.id;
        q.lift = o;
      } else if (o.type === 'gate') this.gates.push({ id: o.id, o, on: null, ev: [], prev: new Map() });
    }
    const objs = Object.fromEntries(doc.objects.map((o) => [o.id, o]));
    const end = (id) => this.map[id] || (objs[id] && { x: objs[id].p, v: [0, 0, 0], im: 0, st: true });
    for (const l of doc.links) {
      const a = end(l.a),
        b = end(l.b);
      if (!a || !b || a.im + b.im === 0) continue;
      const via = l.via && objs[l.via];
      if (l.via && !via) continue;
      this.links.push({
        id: l.id,
        k: l.k,
        c: l.c || 0,
        kind: via ? 'pulley' : l.type,
        a,
        b,
        via,
        L: l.len,
        lam: 0,
        T: 0,
        uni: l.type === 'string',
        flip: via && a.x[0] > b.x[0],
      });
    }
    this.vth = Math.max(0.012, 5 * this.g * H);
    // không cho va chạm giữa hai vật nối nhau bằng thanh hay dây quá ngắn
    this.measure(true);
    this.E0 = this.energy().E;
  }
  contacts() {
    const cs = [],
      B = this.bodies;
    let pair = 0;
    const out = (a, b, n, p, g, f) => {
      const mu = Math.min(a ? a.mu : 1e9, b.mu),
        e = Math.min(a ? a.e : 1, b.e);
      cs.push({
        a: a && !a.st ? a : null,
        b: b.st ? null : b,
        n,
        p,
        g,
        mu,
        e,
        key: pair * 64 + f,
        pair,
        sa: a,
        sb: b,
        sv: a && a.lift ? a.v : null,
      });
    };
    for (let i = 0; i < B.length; i++) {
      const b = B[i];
      for (let j = 0; j < i; j++) {
        const a = B[j];
        pair = i * 512 + j;
        const d = sub(a.x, b.x),
          s = a.br + b.br + MARGIN;
        if (dot(d, d) > s * s) continue;
        if (a.r && b.r) sphereSphere(a, b, out);
        else if (a.r) sphereBox(a, b, out);
        else if (b.r) sphereBox(b, a, out);
        else boxBox(a, b, out);
      }
      for (let j = 0; j < this.statics.length; j++) {
        const s = this.statics[j];
        pair = i * 512 + 256 + j;
        if (b.r) sphereBox(b, s, out);
        else boxBox(s, b, out);
      }
      pair = i * 512 + 500;
      plane(b, [0, 1, 0], BENCH.floor, out);
      pair = i * 512 + 501;
      plane(b, [0, 0, 1], BENCH.wall, out);
    }
    const row = (c, n) => {
      const r = { n },
        A = c.a,
        Bb = c.b;
      let K = 0;
      if (A) {
        const j = cross(c.ra, n);
        r.ja = j;
        r.ia = invI(A, j);
        K += A.im + dot(j, r.ia);
      }
      if (Bb) {
        const j = cross(c.rb, n);
        r.jb = j;
        r.ib = invI(Bb, j);
        K += Bb.im + dot(j, r.ib);
      }
      r.k = 1 / K;
      return r;
    };
    for (const c of cs) {
      if (c.a) c.ra = sub(c.p, c.a.x);
      if (c.b) c.rb = sub(c.p, c.b.x);
      const n = c.n,
        t = Math.abs(n[2]) < 0.9 ? [n[1], -n[0], 0] : [0, n[2], -n[1]],
        L = Math.hypot(...t) || 1,
        t1 = t.map((v) => v / L);
      c.rn = row(c, n);
      if (c.mu > 0) {
        c.r1 = row(c, t1);
        c.r2 = row(c, cross(n, t1));
      }
      c.jn = c.j1 = c.j2 = 0;
      c.vn = rel(c, c.rn);
      if (c.g <= 0)
        for (const q of [c.sa, c.sb])
          if (q && !q.st && this.n * H > 0.02 && !(q.id in this.hits) && (!c.a || !c.b)) this.hits[q.id] = { t: this.t, x: q.x.slice() };
    }
    return cs;
  }
  impacts(cs) {
    const groups = new Map();
    for (const c of cs) if (c.g <= 0) (groups.get(c.pair) || groups.set(c.pair, []).get(c.pair)).push(c);
    let any = false;
    for (let pass = 0; pass < 80; pass++) {
      let hit = false;
      for (const G of groups.values()) {
        let m = 0;
        for (const c of G) {
          c.vn = rel(c, c.rn);
          if (c.vn < m) m = c.vn;
        }
        if (m > -this.vth) continue;
        hit = any = true;
        for (const c of G) {
          c.tg = -c.e * Math.min(c.vn, 0);
          c.p0 = c.p1 = c.p2 = 0;
        }
        for (let it = 0; it < (G.length > 1 ? 40 : 6); it++)
          for (const c of G) {
            let d = (c.tg - rel(c, c.rn)) * c.rn.k,
              o = c.p0;
            c.p0 = Math.max(0, o + d);
            push(c, c.rn, c.p0 - o);
            if (c.r1) fric(c, 'p0', 'p1', 'p2');
          }
        this.note(G, -m);
      }
      if (!hit) break;
    }
    return any;
  }
  note(G, v) {
    // nhật ký va chạm cho âm thanh, hiệu ứng và vạch trên thanh thời gian
    if (v < 0.05 || this.log.length > 4000) return;
    const c = G[0],
      k = c.pair,
      n = G.length;
    if (this.t - (this.last[k] ?? -1) < 0.012) return;
    this.last[k] = this.t;
    const nm = (b) => (!b ? 'floor' : b.id || 'bench');
    this.log.push({
      t: this.t,
      v,
      J: G.reduce((s, c) => s + c.p0, 0),
      p: [0, 1, 2].map((i) => G.reduce((s, c) => s + c.p[i], 0) / n),
      n: c.n.slice(),
      a: nm(c.sa),
      b: nm(c.sb),
    });
  }
  restore(d, t) {
    // quay lại một khung đã ghi để chạy tiếp theo hướng khác
    this.bodies.forEach((b, j) => {
      const o = j * F.size,
        g = (k, n) => Array.from(d.subarray(o + k, o + k + n));
      b.x = g(0, 3);
      b.q = g(3, 4);
      b.v = g(7, 3);
      b.a = g(10, 3);
      b.w = g(22, 3);
      rot(b.q, b.R);
    });
    this.n = Math.round(t / H);
    this.t = this.n * H;
    this.fresh = true;
    this.cache.clear();
    this.last = {};
    for (const l of this.links) l.lam = 0;
    this.log = this.log.filter((e) => e.t <= t);
    for (const k in this.hits) if (this.hits[k].t > t) delete this.hits[k];
    const on = this.gates.map((G) => {
      G.ev = G.ev.filter((e) => e.b <= t);
      return G.ev.length;
    });
    this.measure(true);
    this.gates.forEach((G) => {
      if (G.on != null) G.on = t;
    });
    return on;
  }
  step() {
    const h = H,
      kick = this.fresh ? 0.5 : 1,
      B = this.bodies,
      g = this.g;
    for (const b of B) {
      const f = (b.F0 = [0, -b.m * g, 0]);
      b.va = b.v.slice();
      b.imp = [0, 0, 0];
      b.D = [0, 0, 0]; // tổng lực cản, để vẽ và đo
      if (this.rho) {
        const s = Math.hypot(...b.v),
          k = -0.5 * this.rho * b.cda * s;
        for (let i = 0; i < 3; i++) {
          b.D[i] = k * b.v[i];
          f[i] += b.D[i];
        }
      } // ½ρC·S·v²
      const q = this.hand;
      if (q && q.id === b.id) {
        const w = 16,
          M = b.m * 90;
        let G = [0, 1, 2].map((i) => b.m * (w * w * (q.p[i] - b.x[i]) - 1.5 * w * b.v[i]) + (i === 1 ? b.m * g : 0));
        const L = Math.hypot(...G);
        if (L > M) G = G.map((v) => (v * M) / L);
        q.F = G;
        for (let i = 0; i < 3; i++) f[i] += G[i];
      }
      if (b.o) {
        const q = pullAt(b.o, this.t),
          d = (b.o.Fd || 0) * RAD;
        f[0] += q * Math.cos(d);
        f[1] += q * Math.sin(d);
      }
      b.Ts = [0, 0, 0];
    }
    for (const s of this.statics)
      if (s.lift) {
        s.x[1] = liftAt(s.lift, this.t).y - 0.01;
        s.v[1] = (liftAt(s.lift, this.t + h).y - 0.01 - s.x[1]) / h;
      }
    for (const l of this.links) {
      const a = l.a,
        b = l.b;
      if (l.kind === 'spring') {
        const d = sub(b.x, a.x),
          L = Math.hypot(...d) || 1e-9,
          n = d.map((v) => v / L),
          vr = dot(sub(b.v, a.v), n),
          F = l.k * (L - l.L) + l.c * vr;
        l.T = F;
        if (!a.st)
          for (let i = 0; i < 3; i++) {
            a.F0[i] += F * n[i];
            a.Ts[i] += F * n[i];
          }
        if (!b.st)
          for (let i = 0; i < 3; i++) {
            b.F0[i] -= F * n[i];
            b.Ts[i] -= F * n[i];
          }
      } else if (l.kind === 'pulley') {
        const P = l.flip ? pulleyPath(l.via, b.x, a.x) : pulleyPath(l.via, a.x, b.x);
        l.ga = l.flip ? P.B.g : P.A.g;
        l.gb = l.flip ? P.A.g : P.B.g;
        l.C = P.len - l.L;
        l.w = a.im + b.im;
      } else {
        const d = sub(b.x, a.x),
          L = Math.hypot(...d) || 1e-9;
        l.gb = d.map((v) => v / L);
        l.ga = l.gb.map((v) => -v);
        l.w = a.im + b.im;
      }
    }
    for (const b of B) for (let i = 0; i < 3; i++) b.v[i] += b.F0[i] * b.im * h * kick;
    if (this.fr)
      for (const l of this.links) {
        // ma sát tại điểm treo: mô men không đổi, giữ yên được vật khi đủ lớn
        if ((l.kind !== 'string' && l.kind !== 'rod') || l.a.st === l.b.st || (l.uni && !this.fresh && l.lam <= 0)) continue;
        const b = l.a.st ? l.b : l.a,
          d = l.gb,
          r = dot(b.v, d),
          t = [0, 1, 2].map((i) => b.v[i] - r * d[i]),
          s = Math.hypot(...t);
        if (s < 1e-12) continue;
        const j = Math.min(b.m * s, (this.fr / l.L) * h * kick) / s;
        for (let i = 0; i < 3; i++) {
          const p = -j * t[i];
          b.v[i] += p * b.im;
          const F = p / (h * kick);
          b.F0[i] += F;
          b.D[i] += F;
        }
      }
    const cs = this.contacts(),
      bounced = this.impacts(cs);
    const act = [];
    for (const c of cs) {
      c.vn = rel(c, c.rn);
      if (c.g > 0 && c.vn < -this.vth) continue;
      if (c.vn > this.vth) continue;
      const w = this.cache.get(c.key);
      act.push(c);
      if (w) {
        c.jn = w[0];
        c.j1 = w[1];
        c.j2 = w[2];
        push(c, c.rn, c.jn);
        if (c.r1) {
          push(c, c.r1, c.j1);
          push(c, c.r2, c.j2);
        }
      }
    }
    const J = this.links.filter((l) => l.kind !== 'spring');
    for (const l of J) {
      this.pull(l, l.lam);
    }
    const iters = act.length > 14 ? 12 : act.length + J.length > 1 ? 50 : 12;
    for (let it = 0; it < iters; it++) {
      let ch = 0;
      for (const l of J) {
        const a = l.a,
          b = l.b;
        let C, s;
        if (l.kind === 'pulley') {
          C = l.C;
          for (let i = 0; i < 3; i++) C += h * (l.ga[i] * a.v[i] + l.gb[i] * b.v[i]);
          s = 1;
        } else {
          const x = b.x[0] + h * b.v[0] - a.x[0] - h * a.v[0],
            y = b.x[1] + h * b.v[1] - a.x[1] - h * a.v[1],
            z = b.x[2] + h * b.v[2] - a.x[2] - h * a.v[2],
            L = Math.sqrt(x * x + y * y + z * z);
          C = L - l.L;
          s = (x * l.gb[0] + y * l.gb[1] + z * l.gb[2]) / L;
          if (s < 0.2) s = 0.2;
        }
        let d = C / (h * l.w * s);
        const o = l.lam;
        l.lam = l.uni ? Math.max(0, o + d) : o + d;
        d = l.lam - o;
        this.pull(l, d);
        ch = Math.max(ch, Math.abs(d) * l.w);
      }
      for (const c of act) {
        const o = c.jn,
          d = (-Math.max(c.g, 0) / h - rel(c, c.rn)) * c.rn.k;
        c.jn = Math.max(0, o + d);
        push(c, c.rn, c.jn - o);
        ch = Math.max(ch, Math.abs(c.jn - o) / c.rn.k);
        if (c.r1) ch = Math.max(ch, fric(c, 'jn', 'j1', 'j2'));
      }
      if (ch < 1e-10) break;
    }
    this.cache.clear();
    for (const c of act) {
      this.cache.set(c.key, [c.jn, c.j1, c.j2]);
      for (let i = 0; i < 3; i++) {
        const N = (c.jn * c.n[i]) / (h * kick),
          f = c.r1 ? (c.j1 * c.r1.n[i] + c.j2 * c.r2.n[i]) / (h * kick) : 0;
        if (c.b) {
          if (c.n[1] > -0.5) c.b.N[i] += N;
          c.b.f[i] += f;
          c.b.imp[i] += N + f;
        }
        if (c.a) {
          if (c.n[1] < 0.5) c.a.N[i] -= N;
          c.a.f[i] -= f;
          c.a.imp[i] -= N + f;
        }
      }
    }
    for (const l of J) {
      l.T = l.lam / (h * kick);
      if (kick < 1) l.lam *= 2;
      for (let i = 0; i < 3; i++) {
        if (!l.a.st) l.a.Ts[i] -= l.T * l.ga[i];
        if (!l.b.st) l.b.Ts[i] -= l.T * l.gb[i];
      }
    }
    if (kick < 1)
      for (const w of this.cache.values()) {
        w[0] *= 2;
        w[1] *= 2;
        w[2] *= 2;
      }
    for (const b of B) {
      const spr = b.F0;
      for (let i = 0; i < 3; i++) {
        b.x[i] += h * b.v[i];
      }
      // gia tốc từ tổng lực (không tính xung va chạm)
      let T = [0, 0, 0];
      for (const l of J)
        for (let i = 0; i < 3; i++) {
          if (l.a === b) T[i] -= l.T * l.ga[i];
          if (l.b === b) T[i] -= l.T * l.gb[i];
        }
      for (let i = 0; i < 3; i++) b.a[i] = (spr[i] + T[i] + b.imp[i]) * b.im;
      if (b.w[0] || b.w[1] || b.w[2]) {
        const w = b.w,
          q = b.q;
        let L;
        if (b.he) {
          const l = [0, 1, 2].map((i) => dot(col(b.R, i), w) / b.ii[i]);
          L = dirW(b.R, l);
        }
        const [x, y, z, s] = q,
          k = h / 2;
        q[0] += k * (w[0] * s + w[1] * z - w[2] * y);
        q[1] += k * (w[1] * s + w[2] * x - w[0] * z);
        q[2] += k * (w[2] * s + w[0] * y - w[1] * x);
        q[3] -= k * (w[0] * x + w[1] * y + w[2] * z);
        const m = 1 / Math.hypot(...q);
        for (let i = 0; i < 4; i++) q[i] *= m;
        rot(q, b.R);
        if (b.he) b.w = invI(b, L);
      }
    }
    // kéo nhẹ các vật đang tựa nhau ra khỏi vùng lún
    for (const c of act) {
      const d = -c.g - 2e-5;
      if (d <= 0) continue;
      const s = 0.08 * d * c.rn.k;
      if (c.b) {
        for (let i = 0; i < 3; i++) c.b.x[i] += c.n[i] * s * c.b.im;
        if (c.b.he) nudge(c.b, c.rn.ib, s);
      }
      if (c.a) {
        for (let i = 0; i < 3; i++) c.a.x[i] -= c.n[i] * s * c.a.im;
        if (c.a.he) nudge(c.a, c.rn.ia, -s);
      }
    }
    this.fresh = false;
    this.n++;
    this.t = this.n * h;
    this.bounced = bounced;
    this.measure();
  }
  pull(l, d) {
    const a = l.a,
      b = l.b;
    if (!a.st) for (let i = 0; i < 3; i++) a.v[i] -= d * l.ga[i] * a.im;
    if (!b.st) for (let i = 0; i < 3; i++) b.v[i] -= d * l.gb[i] * b.im;
  }
  measure(init) {
    // cổng quang: nội suy thời điểm tia bị che
    for (const G of this.gates) {
      const [x, y, z] = G.o.p;
      let f = 1e9,
        who = null;
      for (const b of this.bodies) {
        let d;
        if (b.r) d = Math.hypot(b.x[0] - x, b.x[1] - y, Math.max(0, Math.abs(b.x[2] - z) - 0.07)) - b.r;
        else {
          if (Math.abs(b.x[2] - z) > 0.07 + b.he[2]) continue;
          const l = local(b, [x, y, b.x[2]]);
          d = Math.max(Math.abs(l[0]) - b.he[0], Math.abs(l[1]) - b.he[1]);
        }
        if (d < f) {
          f = d;
          who = b.id;
        }
      }
      if (init) {
        G.f = f;
        G.on = f < 0 ? 0 : null;
        G.who = who;
        continue;
      }
      const t = this.t - H + H * (G.f / (G.f - f) || 0);
      if (f < 0 && G.f >= 0) {
        G.on = t;
        G.who = who;
      } else if (f >= 0 && G.f < 0) {
        G.ev.push({ a: G.on, b: t, who: G.who });
        G.on = null;
      }
      G.f = f;
    }
  }
  vel(b) {
    return !this.fresh ? [0, 1, 2].map((i) => b.v[i] + (b.a[i] * H) / 2) : b.v;
  }
  energy() {
    let K = 0,
      P = 0,
      S = 0,
      p = [0, 0, 0];
    for (const b of this.bodies) {
      const v = this.vel(b);
      K += 0.5 * b.m * dot(v, v);
      P += b.m * this.g * b.x[1];
      const l = [0, 1, 2].map((i) => dot(col(b.R, i), b.w));
      K += 0.5 * (l[0] ** 2 / b.ii[0] + l[1] ** 2 / b.ii[1] + l[2] ** 2 / b.ii[2]);
      for (let i = 0; i < 3; i++) p[i] += b.m * v[i];
    }
    for (const l of this.links)
      if (l.kind === 'spring') {
        const L = Math.hypot(...sub(l.b.x, l.a.x));
        S += 0.5 * l.k * (L - l.L) ** 2;
      }
    return { K, P, S, E: K + P + S, p };
  }
}
function rel(c, r) {
  const n = r.n,
    a = c.a,
    b = c.b;
  let s = 0;
  if (c.sv) s -= n[1] * c.sv[1];
  if (b) {
    const v = b.v,
      w = b.w,
      j = r.jb;
    s += n[0] * v[0] + n[1] * v[1] + n[2] * v[2] + j[0] * w[0] + j[1] * w[1] + j[2] * w[2];
  }
  if (a) {
    const v = a.v,
      w = a.w,
      j = r.ja;
    s -= n[0] * v[0] + n[1] * v[1] + n[2] * v[2] + j[0] * w[0] + j[1] * w[1] + j[2] * w[2];
  }
  return s;
}
function push(c, r, d) {
  if (!d) return;
  const n = r.n,
    a = c.a,
    b = c.b;
  if (b) {
    const k = d * b.im,
      i = r.ib;
    b.v[0] += n[0] * k;
    b.v[1] += n[1] * k;
    b.v[2] += n[2] * k;
    b.w[0] += i[0] * d;
    b.w[1] += i[1] * d;
    b.w[2] += i[2] * d;
  }
  if (a) {
    const k = d * a.im,
      i = r.ia;
    a.v[0] -= n[0] * k;
    a.v[1] -= n[1] * k;
    a.v[2] -= n[2] * k;
    a.w[0] -= i[0] * d;
    a.w[1] -= i[1] * d;
    a.w[2] -= i[2] * d;
  }
}
function fric(c, n, k1, k2) {
  const o1 = c[k1],
    o2 = c[k2];
  let a = o1 - rel(c, c.r1) * c.r1.k,
    b = o2 - rel(c, c.r2) * c.r2.k;
  const m = c.mu * c[n],
    L = Math.hypot(a, b);
  if (L > m) {
    a *= m / L;
    b *= m / L;
  }
  c[k1] = a;
  c[k2] = b;
  push(c, c.r1, a - o1);
  push(c, c.r2, b - o2);
  return Math.max(Math.abs(a - o1) / c.r1.k, Math.abs(b - o2) / c.r2.k);
}
function nudge(b, w, s) {
  const q = b.q,
    [x, y, z, m] = q,
    k = s / 2;
  q[0] += k * (w[0] * m + w[1] * z - w[2] * y);
  q[1] += k * (w[1] * m + w[2] * x - w[0] * z);
  q[2] += k * (w[2] * m + w[0] * y - w[1] * x);
  q[3] -= k * (w[0] * x + w[1] * y + w[2] * z);
  const L = 1 / Math.hypot(...q);
  for (let i = 0; i < 4; i++) q[i] *= L;
  rot(q, b.R);
}

/* ---------- bản ghi: mỗi khung cách nhau 1/120 s ---------- */
export const F = { x: 0, q: 3, v: 7, a: 10, N: 13, f: 16, T: 19, w: 22, D: 25, size: 28 };
export class Recorder {
  constructor(doc, max = 120) {
    this.w = new World(doc);
    if (this.w.bodies.length < 3) max = 600;
    this.frames = [];
    this.max = Math.round(max / DT);
    this.snap();
  }
  snap() {
    const w = this.w,
      n = w.bodies.length,
      d = new Float64Array(n * F.size + w.links.length + 7);
    let k = 0;
    const s = w.n ? 1 / REC : 1;
    for (const b of w.bodies) {
      const v = w.vel(b);
      d.set(b.x, k);
      d.set(b.q, k + 3);
      d.set(v, k + 7);
      d.set(b.a, k + 10);
      for (let i = 0; i < 3; i++) {
        d[k + 13 + i] = b.N[i] * s;
        d[k + 16 + i] = b.f[i] * s;
        d[k + 19 + i] = b.Ts ? b.Ts[i] : 0;
        b.N[i] = b.f[i] = 0;
      }
      d.set(b.w, k + 22);
      if (b.D) d.set(b.D, k + 25);
      k += F.size;
    }
    for (const l of w.links) d[k++] = l.T;
    const e = w.energy();
    d.set([e.K, e.P, e.S, e.E, ...e.p], k);
    this.frames.push(d);
  }
  advance() {
    if (this.frames.length > this.max) return false;
    for (let i = 0; i < REC; i++) this.w.step();
    this.snap();
    if (this.frames.length === 2) {
      const a = this.frames[0],
        b = this.frames[1];
      for (let i = 0; i < this.w.bodies.length; i++) for (let j = 10; j < 22; j++) a[i * F.size + j] = b[i * F.size + j];
      const o = this.w.bodies.length * F.size;
      for (let j = 0; j < this.w.links.length; j++) a[o + j] = b[o + j];
    }
    return true;
  }
  cut(t) {
    const i = Math.max(0, Math.round(t / DT));
    if (i >= this.frames.length - 1) return;
    this.frames.length = i + 1;
    this.dn = Math.min(this.dn || 0, i + 1);
    this.w.restore(this.frames[i], i * DT);
  }
  get end() {
    return (this.frames.length - 1) * DT;
  }
}
