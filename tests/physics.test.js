import { describe, expect, it } from 'vitest';
import { CASES, verify } from '../src/verify.js';
import { SAMPLES } from '../src/samples.js';
import { FORCES } from '../src/forces.js';
import { DT, Recorder } from '../src/physics.js';
import { clean, decode, encode } from '../src/lab.js';

const RAD = Math.PI / 180;
/** Con lắc 0,8 m thả từ góc A (độ), kèm lực cản. */
const pendulum = (A, { rho = 0, fr = 0, m = 0.2, r = 0.025 } = {}) => {
  const d = clean(SAMPLES[0]());
  Object.assign(d.objects[1], { m, r, p: [0.8 * Math.sin(A * RAD), 1.05 - 0.8 * Math.cos(A * RAD), 0] });
  Object.assign(d.env, { rho, fr });
  return d;
};
/** Các biên độ liên tiếp, radian. */
const peaks = (doc, seconds) => {
  const rec = new Recorder(doc),
    out = [];
  let last = 0;
  for (let i = 1; i < seconds / DT; i++) {
    rec.advance();
    const f = rec.frames[i];
    if (last * f[7] < 0) out.push(Math.abs(Math.atan2(f[0], 1.05 - f[1])));
    last = f[7];
  }
  return out;
};

describe('lõi mô phỏng so với nghiệm giải tích', () => {
  CASES.forEach(([name], i) => it(name, () => expect(verify(i).err).toBeLessThan(0.003)));
});

describe('con lắc có lực cản', () => {
  it('không có lực cản thì giữ nguyên biên độ', () => {
    const p = peaks(pendulum(35), 40);
    expect(p.at(-1) / RAD).toBeCloseTo(35, 1);
  });
  it('ma sát điểm treo lấy đi công M(A1 + A2) sau mỗi nhịp', () => {
    const fr = 0.02,
      p = peaks(pendulum(35, { fr }), 12),
      U = 0.2 * 9.81 * 0.8;
    expect(p.length).toBeGreaterThan(5);
    for (let i = 1; i < 6; i++) expect((U * (Math.cos(p[i]) - Math.cos(p[i - 1]))) / (fr * (p[i] + p[i - 1]))).toBeCloseTo(1, 1);
  });
  it('không khí làm quả nhẹ tắt nhanh hơn quả nặng', () => {
    const left = (m) => peaks(pendulum(35, { rho: 1.2, m }), 30).at(-1);
    expect(left(0.01)).toBeLessThan(left(0.2) * 0.7);
  });
});

describe('bảng Lực và chuyển động', () => {
  FORCES.forEach((f, k) =>
    it(`tình huống ${k + 1}: gia tốc đo được khớp ΣF = ma`, () => {
      const rec = new Recorder(clean(f.doc()));
      let bad = 0,
        n = 0;
      for (let i = 1; i <= f.dur / DT; i++) {
        rec.advance();
        const frame = rec.frames[i];
        if (f.end?.(rec.w, frame)) break;
        const got = f.read(rec.w, frame),
          want = f.calc(rec.w, frame, i * DT);
        n++;
        if (Math.abs(got - want) > 0.05 * Math.max(1, Math.abs(want))) bad++;
      }
      expect(n).toBeGreaterThan(10);
      expect(bad / n).toBeLessThan(0.05);
    }),
  );
});

it('mã chia sẻ mở lại đúng thí nghiệm', () => {
  for (const make of SAMPLES) {
    const code = encode(clean(make())); // toạ độ trong mã được làm tròn tới 5 chữ số
    expect(encode(clean(decode(code)))).toBe(code);
  }
});
