// Các phép sửa tài liệu giữ cho thí nghiệm luôn hợp lệ: vật trên máng đi theo máng, dây luôn căng, vật tự đặt lên mặt tựa.
import { BENCH, rampFrame, pulleyPath, isBody } from './physics.js';
import { MATS } from './lab.js';
const RAD = Math.PI / 180,
  dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
export const byId = (doc, id) => doc.objects.find((o) => o.id === id) || doc.links.find((l) => l.id === id);
export const half = (o) => (o.type === 'ball' ? o.r : o.size ? o.size[1] / 2 : 0);
const flat = (o) => o.type === 'ball' || !((o.rot || 0) % 90);
const coord = (f, p, q) => {
  const d = [q[0] - p[0], q[1] - p[1]];
  return [d[0] * f.u[0] + d[1] * f.u[1], d[0] * f.n[0] + d[1] * f.n[1]];
};
export function riders(doc, r) {
  const f = rampFrame(r),
    L = [];
  for (const o of doc.objects)
    if (o !== r && (isBody(o) || o.type === 'gate')) {
      const [s, h] = coord(f, r.p, o.p);
      if (s < -0.02 || s > r.len + 0.02 || Math.abs(o.p[2] - r.p[2]) > 0.06) continue;
      if (o.type === 'gate' ? h > 0 && h < 0.1 : Math.abs(h - half(o)) < 0.012) L.push([o, s, h]);
    }
  return L;
}
export function reride(r, L) {
  const f = rampFrame(r);
  for (const [o, s, h] of L) {
    for (let i = 0; i < 2; i++) o.p[i] = r.p[i] + f.u[i] * s + f.n[i] * h;
    if (o.type !== 'ball') o.rot = f.rotZ / RAD;
  }
}
const nb = (doc, id) =>
  doc.links.filter((l) => l.type !== 'spring' && !l.via && (l.a === id || l.b === id)).map((l) => [l, l.a === id ? l.b : l.a]);
export function parent(doc, id) {
  // cha: đầu dây dẫn về điểm treo gần nhất
  const q = [[id, null]],
    seen = new Set([id]);
  while (q.length) {
    const [k, first] = q.shift();
    for (const [l, n] of nb(doc, k)) {
      if (seen.has(n)) continue;
      seen.add(n);
      const f = first || { l, id: n },
        o = byId(doc, n);
      if (!isBody(o)) return f;
      q.push([n, f]);
    }
  }
  return null;
}
export function below(doc, id, stop) {
  const out = [],
    seen = new Set([id, stop]),
    q = [id];
  while (q.length)
    for (const [, n] of nb(doc, q.shift()))
      if (!seen.has(n)) {
        seen.add(n);
        const o = byId(doc, n);
        if (isBody(o)) {
          out.push(o);
          q.push(n);
        }
      }
  return out;
}
const shift = (L, d) => {
  for (const o of L) for (let i = 0; i < 3; i++) o.p[i] += d[i];
};
export function fixPulley(doc, id) {
  for (const l of doc.links)
    if (l.via && (l.via === id || l.a === id || l.b === id)) {
      const v = byId(doc, l.via),
        a = byId(doc, l.a).p,
        b = byId(doc, l.b).p;
      l.len = (a[0] > b[0] ? pulleyPath(v, b, a) : pulleyPath(v, a, b)).len;
    }
}
export function volume(o) {
  return o.type === 'ball' ? (4 / 3) * Math.PI * o.r ** 3 : o.size[0] * o.size[1] * o.size[2];
}

export function setProp(doc, id, k, v) {
  // v theo đơn vị SI
  if (id === 'env') {
    doc.env[k] = v;
    return;
  }
  const o = byId(doc, id);
  if (!o) return;
  if (k === 'len' && o.a) {
    // đổi chiều dài dây: vật treo trượt dọc theo dây
    if (o.type !== 'spring') {
      const A = byId(doc, o.a),
        B = byId(doc, o.b),
        pa = parent(doc, o.a),
        up = !isBody(A) || (isBody(B) && pa?.l !== o),
        top = up ? A : B,
        bob = up ? B : A,
        d = dist(top.p, bob.p) || 1,
        t = [0, 1, 2].map((i) => top.p[i] + ((bob.p[i] - top.p[i]) / d) * v - bob.p[i]);
      if (!isBody(top))
        for (const q of doc.objects)
          if (q.type === 'gate' && Math.abs(q.p[0] - top.p[0]) < 0.04 && Math.abs(q.p[1] - top.p[1] + o.len) < 0.04)
            q.p[1] = Math.max(0.02, q.p[1] + o.len - v);
      shift([bob, ...below(doc, bob.id, top.id)], t);
    }
    o.len = v;
    return;
  }
  if (o.type === 'ramp' || (k === 'x' && o.type === 'ramp')) {
    const L = riders(doc, o);
    if (k === 'x') o.p[0] = v;
    else o[k] = v;
    for (const r of L) r[1] = Math.min(r[1], o.len - 0.03);
    reride(o, L);
    return;
  }
  if (k === 'x' || k === 'y') {
    const p = o.p.slice();
    p[k === 'x' ? 0 : 1] = v;
    place(doc, o, p);
    return;
  }
  const h0 = half(o),
    sit = isBody(o) && seat(doc, o),
    ramp = isBody(o) && doc.objects.find((r) => r.type === 'ramp' && riders(doc, r).some((q) => q[0] === o));
  if (k === 'w') o.size[0] = v;
  else if (k === 'h') o.size[1] = v;
  else if (k === 'mat') {
    o.mat = v;
    const m = MATS[v];
    o.m = Math.max(0.001, +(volume(o) * m[1]).toFixed(4));
    o.e = m[2];
    o.mu = m[3];
  } else o[k] = v;
  if (['r', 'h'].includes(k) && o.type !== 'pulley') {
    const d = half(o) - h0;
    if (ramp) {
      const f = rampFrame(ramp);
      o.p[0] += f.n[0] * d;
      o.p[1] += f.n[1] * d;
    } else if (sit || o.type === 'wall') o.p[1] += d;
  }
  if (o.type === 'pulley') {
    for (const l of doc.links)
      if (l.via === o.id) {
        for (const q of [l.a, l.b]) {
          const b = byId(doc, q);
          if (b.p[1] < o.p[1] - 0.02 && Math.abs(Math.abs(b.p[0] - o.p[0]) - v) < 0.06) b.p[0] = o.p[0] + Math.sign(b.p[0] - o.p[0]) * v;
        }
      }
    fixPulley(doc, o.id);
  }
}
const tops = (doc, o) => [
  ...doc.objects
    .filter((q) => q.type === 'lift' && q !== o)
    .map((q) => ({ y: q.p[1], x0: q.p[0] - q.size[0] / 2, x1: q.p[0] + q.size[0] / 2, z: q.p[2], d: q.size[2] / 2 })),
  { y: 0, x0: -BENCH.x, x1: BENCH.x, z: 0, d: BENCH.z },
  ...doc.objects
    .filter((q) => q !== o && (q.type === 'wall' || q.type === 'block' || q.type === 'cart') && flat(q))
    .map((q) => ({ y: q.p[1] + q.size[1] / 2, x0: q.p[0] - q.size[0] / 2, x1: q.p[0] + q.size[0] / 2, z: q.p[2], d: q.size[2] / 2 })),
];
export const seat = (doc, o, p = o.p, tol = 0.003) =>
  tops(doc, o).find((t) => p[0] > t.x0 - 0.01 && p[0] < t.x1 + 0.01 && Math.abs(p[2] - t.z) < t.d && Math.abs(p[1] - half(o) - t.y) < tol);

export function place(doc, o, p, { free = false } = {}) {
  // trả về ghi chú ngắn để hiện cạnh con trỏ
  p = p.slice();
  p[0] = Math.max(-1.7, Math.min(1.7, p[0]));
  p[1] = Math.max(-0.9, Math.min(1.8, p[1]));
  p[2] = Math.max(-0.5, Math.min(0.5, Math.abs(p[2]) < 0.025 ? 0 : p[2]));
  let say = '';
  if (o.type === 'ramp') {
    const L = riders(doc, o);
    p[1] = 0;
    o.p = p;
    reride(o, L);
    return '';
  }
  if (o.type === 'lift') {
    p[1] = Math.max(0.02, p[1]);
    const L = doc.objects.filter(
      (q) => isBody(q) && Math.abs(q.p[0] - o.p[0]) < o.size[0] / 2 && Math.abs(q.p[1] - half(q) - o.p[1]) < 0.004,
    );
    shift(
      L,
      p.map((v, i) => v - o.p[i]),
    );
    o.p = p;
    return '';
  }
  if (o.type === 'ruler') {
    if (Math.abs(p[1]) < 0.03) p[1] = o.rot ? 0 : 0.002;
    o.p = p;
    return '';
  }
  if (o.type === 'gate') {
    o.rot = 0;
    for (const r of doc.objects)
      if (r.type === 'ramp') {
        const f = rampFrame(r),
          [s, h] = coord(f, r.p, p);
        if (s > 0 && s < r.len && h > -0.05 && h < 0.11) {
          o.rot = f.rotZ / RAD;
          for (let i = 0; i < 2; i++) p[i] = r.p[i] + f.u[i] * s + f.n[i] * 0.03;
          p[2] = r.p[2];
          say = `s = ${(s * 100).toFixed(0)} cm`;
        }
      }
    p[1] = Math.max(0.02, p[1]);
    o.p = p;
    return say;
  }
  if (o.type === 'hook' || o.type === 'pulley') {
    p[1] = Math.max(0.12, p[1]);
    const d = p.map((v, i) => v - o.p[i]),
      hang = new Set();
    for (const [, n] of nb(doc, o.id)) {
      const b = byId(doc, n);
      if (isBody(b)) {
        hang.add(b);
        below(doc, n, o.id).forEach((x) => hang.add(x));
      }
    }
    for (const l of doc.links) {
      if (l.type === 'spring' && (l.a === o.id || l.b === o.id)) hang.add(byId(doc, l.a === o.id ? l.b : l.a));
      if (l.via === o.id) {
        hang.add(byId(doc, l.a));
        hang.add(byId(doc, l.b));
      }
    }
    shift([...hang].filter(isBody), d);
    o.p = p;
    fixPulley(doc, o.id);
    return '';
  }
  const par = isBody(o) && parent(doc, o.id);
  if (par && !free) {
    // con lắc: giữ chiều dài, chỉ đổi góc
    const t = byId(doc, par.id).p;
    p[2] = t[2];
    let a = Math.atan2(p[0] - t[0], t[1] - p[1]);
    a = Math.round(a / RAD) * RAD;
    p = [t[0] + par.l.len * Math.sin(a), t[1] - par.l.len * Math.cos(a), t[2]];
    say = `α = ${Math.round(a / RAD)}°`;
    if (p[0] ** 2 < BENCH.x ** 2 && p[1] < half(o)) return say;
    const d = p.map((v, i) => v - o.p[i]);
    shift([o, ...below(doc, o.id, par.id)], d);
    return say;
  }
  if (par) {
    const t = byId(doc, par.id).p;
    p[2] = t[2];
    par.l.len = Math.max(0.03, dist(p, t));
    say = `l = ${(par.l.len * 100).toFixed(1)} cm`;
  }
  let on = null;
  if (isBody(o))
    for (const r of doc.objects)
      if (r.type === 'ramp') {
        const f = rampFrame(r),
          [s, h] = coord(f, r.p, p);
        if (s > 0 && s < r.len && h > -0.04 && h < half(o) + 0.05) {
          on = f;
          for (let i = 0; i < 2; i++) p[i] = r.p[i] + f.u[i] * s + f.n[i] * half(o);
          p[2] = r.p[2];
          if (o.type !== 'ball') o.rot = f.rotZ / RAD;
          say = `s = ${(s * 100).toFixed(0)} cm`;
        }
      }
  if (!on) {
    if (o.type !== 'ball' && (o.rot || 0) % 90) o.rot = 0;
    const t = seat(doc, o, p, 0.035);
    if (t) {
      p[1] = t.y + half(o);
      if (t.z && Math.abs(p[2] - t.z) < 0.03) p[2] = t.z;
    } else {
      const lo = tops(doc, o).find((t) => t.x0 === -BENCH.x);
      if (Math.abs(p[0]) < BENCH.x && p[1] < half(o)) p[1] = lo.y + half(o);
      if (!par) say = `h = ${((p[1] - half(o)) * 100).toFixed(1)} cm`;
    }
  }
  o.p = p;
  for (const l of doc.links) {
    if (l.via && (l.a === o.id || l.b === o.id)) {
      const v = byId(doc, l.via);
      if (Math.abs(Math.abs(p[0] - v.p[0]) - v.r) < 0.04 && p[1] < v.p[1]) p[0] = v.p[0] + Math.sign(p[0] - v.p[0]) * v.r;
      p[2] = v.p[2];
    }
    if (l.type === 'spring' && (l.a === o.id || l.b === o.id)) {
      const q = byId(doc, l.a === o.id ? l.b : l.a);
      if (Math.abs(p[0] - q.p[0]) < 0.02) p[0] = q.p[0];
      if (!isBody(q)) p[2] = q.p[2];
      const x = dist(p, q.p) - l.len;
      say = `Δl = ${(x * 100).toFixed(1)} cm`;
    }
  }
  fixPulley(doc, o.id);
  return say;
}
