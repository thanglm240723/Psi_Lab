// Ra đề tính toán không giới hạn: chọn thông số ngẫu nhiên, giấu một đại lượng, chấm bằng chính mô phỏng.
import { probe } from '../topics/player.js';
import { n } from '../topics/kit.js';

/** Bài nào ra đề được: [thông số cần tìm, thứ tự đại lượng cho trước]. Chỉ gồm những đại lượng không đổi theo thời gian. */
export const QUIZ = {
  boat: [
    ['v', 1],
    ['W', 1],
  ],
  resultant: [
    ['b', 0],
    ['al', 0],
  ],
  moment: [
    ['m1', 0],
    ['d1', 0],
    ['d2', 1],
  ],
  power: [
    ['P', 0],
    ['m', 1],
    ['H', 0],
  ],
  circular: [
    ['f', 1],
    ['m', 2],
  ],
  wind: [
    ['v', 0],
    ['R', 0],
  ],
  resonance: [
    ['k', 0],
    ['m', 0],
  ],
  wave: [
    ['f', 0],
    ['v', 0],
  ],
  interference: [
    ['f', 0],
    ['v', 0],
  ],
  young: [
    ['l', 0],
    ['a', 0],
    ['D', 0],
  ],
  standing: [
    ['f', 0],
    ['v', 0],
  ],
  sound: [['f', 0]],
  efield: [
    ['r', 0],
    ['a', 0],
  ],
  plates: [
    ['U', 0],
    ['d', 1],
  ],
  current: [
    ['I', 0],
    ['S', 1],
  ],
  circuit: [
    ['E', 0],
    ['E', 1],
  ],
  radio: [['c', 0]],
  thermo: [
    ['Q', 0],
    ['A', 0],
    ['nm', 1],
  ],
  gas: [
    ['T', 2],
    ['V', 0],
    ['nm', 0],
  ],
  gaslaw: [['V', 0]],
  bfield: [
    ['I', 0],
    ['N', 0],
  ],
  force: [
    ['I', 0],
    ['L', 0],
    ['B', 0],
  ],
  generator: [
    ['N', 0],
    ['B', 1],
    ['S', 0],
  ],
  transformer: [
    ['b', 0],
    ['R', 1],
  ],
  rutherford: [['E', 0]],
  rlc: [
    ['R', 1],
    ['C', 3],
    ['U', 0],
  ],
  photo: [
    ['l', 0],
    ['l', 1],
  ],
  electron: [['U', 0]],
};
/** Đọc lại số đã viết kiểu Việt, kể cả dạng 1,65·10^{−5}. */
export const parse = (s) => {
  const m = /^([−-]?[\d]+(?:,\d+)?)(?:·10\^\{([−-]?\d+)\})?$/.exec(String(s).trim());
  return m ? parseFloat(m[1].replace(',', '.').replace('−', '-')) * 10 ** (m[2] ? +m[2].replace('−', '-') : 0) : NaN;
};
const near = (a, b) => Math.abs(a - b) <= Math.max(Math.abs(b) * 0.02, 1e-12);

export function ask(id, T, rnd = Math.random) {
  const base = Object.fromEntries(T.p.map((q) => (Array.isArray(q[2]) ? [q[0], q[3]] : [q[0], q[6]])));
  const pick = (q) => {
    // một số tròn quanh giá trị quen thuộc
    const [, , , lo, hi, st, d] = q,
      v = (d || (lo + hi) / 2) * (0.55 + rnd() * 1.25),
      c = Math.max(lo + (hi - lo) * 0.04, Math.min(hi - (hi - lo) * 0.04, v)),
      g = Math.max(st, 10 ** Math.floor(Math.log10(Math.max(Math.abs(c), st))) / 10);
    return +(Math.round(c / g) * g).toFixed(6);
  };
  const want = probe(T, base);
  for (let k = 0; k < 60; k++) {
    const L = QUIZ[id],
      [key, i] = L[Math.floor(rnd() * L.length)],
      p = { ...base };
    for (const q of T.p) if (!Array.isArray(q[2])) p[q[0]] = pick(q);
    const o = probe(T, p)[i],
      v = parse(o?.[1]),
      q = T.p.find((e) => e[0] === key),
      up = parse(probe(T, { ...p, [key]: Math.min(q[4], p[key] * 1.08) })[i]?.[1]);
    if (!o || o[0] !== want[i][0] || !Number.isFinite(v) || !v || !Number.isFinite(up) || near(up, v)) continue;
    return {
      key,
      i,
      p,
      q,
      ans: p[key],
      name: o[0],
      goal: o[1],
      unit: o[2],
      /** Trả về giá trị mô phỏng cho ra với đáp số x, và đúng hay sai (lệch không quá 2%). */
      check(x) {
        const r = probe(T, { ...p, [key]: x })[i];
        return { ok: r[0] === o[0] && near(parse(r[1]), v), got: r[1], label: r[0] };
      },
    };
  }
  return null;
}
export { n };
