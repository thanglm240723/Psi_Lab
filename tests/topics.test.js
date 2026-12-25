import { clean as cleanLook, resolve } from '../src/look.js';
import { describe, expect, it } from 'vitest';
import { COURSE, FLAT, TOPICS } from '../src/topics/index.js';
import { bench } from '../src/topics/player.js';
import { QUIZ, ask, parse } from '../src/extra/quiz.js';
import { flatten } from '../src/extra/film.js';
import { dice, fm, n } from '../src/topics/kit.js';
import { WORK } from '../src/working.js';
import { clean } from '../src/lab.js';
import { DT, F, Recorder } from '../src/physics.js';
import { SAMPLES } from '../src/samples.js';

const start = (id, over = {}) => {
  const T = TOPICS[id],
    p = { ...Object.fromEntries(T.p.map((q) => [q[0], Array.isArray(q[2]) ? q[3] : q[6]])), ...over },
    S = T.run(bench(), p);
  let t = 0;
  return {
    S,
    p,
    run(s, each) {
      const h = S.h || 1 / 240;
      for (const end = t + s; t < end; t += h) {
        S.step?.(h, t);
        each?.(t);
      }
      return this;
    },
    out: (i) => S.out(t)[i][1],
    num: (i) => parseFloat(String(S.out(t)[i][1]).replace('−', '-').replace(',', '.')),
  };
};

describe('mục lục', () => {
  it('mọi mục đều mở được và không bài nào bị bỏ quên', () => {
    const keys = SAMPLES.map((f) => f().key);
    for (const { id } of FLAT) if (id[0] !== '#') expect(id[0] === '@' ? keys.includes(id.slice(1)) : id in TOPICS, id).toBe(true);
    expect(new Set(FLAT.map((q) => q.id)).size).toBe(FLAT.length);
    for (const id of Object.keys(TOPICS))
      expect(
        FLAT.some((q) => q.id === id),
        id,
      ).toBe(true);
    expect(COURSE.length).toBe(3);
  });
});

describe('mọi bài chạy ở giá trị mặc định, nhỏ nhất và lớn nhất', () => {
  for (const [id, T] of Object.entries(TOPICS))
    it(T.t, () => {
      const edge = (k) => Object.fromEntries(T.p.map((q) => [q[0], Array.isArray(q[2]) ? q[2].at(k ? -1 : 0)[0] : q[k ? 4 : 3]]));
      for (const over of [{}, edge(0), edge(1)]) {
        const s = start(id, over).run(0.6);
        const txt = JSON.stringify([s.S.out(0.6), s.S.calc?.(0.6)]);
        expect(txt).not.toMatch(/NaN|undefined|Infinity/);
      }
    });
});

describe('mô phỏng khớp lí thuyết', () => {
  it('máng lượn không ma sát: cơ năng giữ nguyên', () => {
    const s = start('coaster');
    s.run(8, () => expect(s.num(0) + s.num(1)).toBeCloseTo(0.1 * 9.81 * 0.8, 2));
  });
  it('lò xo treo vật: độ dãn khi cân bằng là mg/k', () => expect(start('hooke').run(15).num(0)).toBeCloseTo(((0.3 * 9.81) / 25) * 100, 1));
  it('khối gỗ nổi: phần chìm bằng tỉ số khối lượng riêng', () => expect(start('buoy').run(30).num(2)).toBeCloseTo(60, 0));
  it('dao động cưỡng bức đạt biên độ công thức', () => {
    const s = start('resonance', { f: 1, b: 0.4 }).run(40);
    let m = 0;
    s.run(3, () => (m = Math.max(m, Math.abs(s.num(2)))));
    expect(m).toBeCloseTo(s.num(1), 0);
  });
  it('vệ tinh phóng đúng tốc độ vũ trụ cấp 1 giữ nguyên độ cao', () => {
    const s = start('kepler', { h: 6000, v: Math.sqrt(398600 / 12371) });
    s.run(12, () => expect(Math.abs(s.num(0) - 6000)).toBeLessThan(25));
  });
  it('khí: áp suất đo từ va chạm khớp nRT/V', () => {
    const s = start('gas').run(14);
    expect(s.num(1) / s.num(0)).toBeCloseTo(1, 1);
  });
  it('tụ điện nạp theo hàm mũ', () => expect(start('capacitor').run(1.5).num(0)).toBeCloseTo(12 * (1 - Math.exp(-1)), 1));
  it('dây treo trong từ trường lệch góc arctan(F/P)', () =>
    expect(start('force').run(12).num(1)).toBeCloseTo((Math.atan(0.4 / 0.981) * 180) / Math.PI, 0));
  it('sắt-56 có năng lượng liên kết riêng 8,79 MeV', () => expect(start('binding').num(2)).toBeCloseTo(8.79, 2));
  it('vạch đỏ hydrogen gần 656 nm', () => expect(start('spectrum').num(1)).toBeCloseTo(656, 0));
});

it('công thức và số hiển thị đúng dạng', () => {
  expect(fm('F = mgh')).toBe('<i>F</i> = <i>mgh</i>');
  expect(fm('BILsin θ')).toBe('<i>BIL</i> sin <i>θ</i>');
  expect(fm('k < 3')).toBe('<i>k</i> &lt; 3');
  expect(fm('{a|b}')).toContain('class="fr"');
  expect(n(1.65e-5)).toBe('1,65·10^{−5}');
  expect(n(-0.0001, 2)).toBe('0,00');
});

describe('cách tính của các mẫu trên bàn lab', () => {
  const doc = (key) => clean(SAMPLES.map((f) => f()).find((d) => d.key === key)),
    val = (s) => parseFloat(String(s).replace(',', '.').replace('−', '-')),
    sim = (d, s) => {
      const r = new Recorder(d);
      while (r.end < s) r.advance();
      return r.frames[Math.round(s / DT)];
    };
  it('không có số hỏng', () => {
    for (const k of Object.keys(WORK)) expect(JSON.stringify(WORK[k](doc(k))), k).not.toMatch(/NaN|undefined|Infinity/);
  });
  it('máng nghiêng: gia tốc khớp mô phỏng', () => {
    const d = doc('incline'),
      f = sim(d, 0.4);
    expect(Math.hypot(f[F.v], f[F.v + 1]) / 0.4).toBeCloseTo(val(WORK.incline(d)[3][3]), 1);
  });
  it('va chạm: vận tốc sau khớp mô phỏng, kể cả khi không đàn hồi hoàn toàn', () => {
    for (const e of [1, 0.5, 0]) {
      const d = doc('collision');
      d.objects[1].e = e;
      const f = sim(d, 2),
        [a, b] = WORK.collision(d)[2][3].split(' và ').map(val);
      expect(f[F.v]).toBeCloseTo(a, 1);
      expect(f[F.size + F.v]).toBeCloseTo(b, 1);
    }
  });
  it('máy Atwood: gia tốc khớp mô phỏng', () => {
    const d = doc('atwood');
    expect(Math.abs(sim(d, 0.5)[F.v + 1]) / 0.5).toBeCloseTo(val(WORK.atwood(d)[0][3]), 1);
  });
});

describe('ra đề', () => {
  for (const id of Object.keys(QUIZ))
    it(`${TOPICS[id].t}: đáp án được chấm đúng, sai 20% bị chấm sai`, () => {
      const r = dice(id.length * 97 + 5);
      for (let k = 0; k < 25; k++) {
        const q = ask(id, TOPICS[id], r);
        expect(q).toBeTruthy();
        expect(q.check(q.ans).ok).toBe(true);
        const far = q.ans * 1.2;
        if (far < q.q[4]) expect(q.check(far).ok, `${q.key} ${q.ans}`).toBe(false);
        expect(q.ans).toBeGreaterThanOrEqual(q.q[3]);
        expect(q.ans).toBeLessThanOrEqual(q.q[4]);
        expect(JSON.stringify([q.goal, q.name])).not.toMatch(/NaN|undefined/);
      }
    });
  it('đọc lại được số kiểu Việt', () => {
    expect(parse('1,65·10^{−5}')).toBeCloseTo(1.65e-5, 9);
    expect(parse('−12,5')).toBe(-12.5);
    expect(parse('bằng 0')).toBeNaN();
  });
});
it('công thức in lên phim đọc được', () => {
  const t = (s) =>
    flatten(s)
      .map((q) => q[0])
      .join('');
  expect(t('i = {λD|a}')).toBe('i = λD/a');
  expect(t('v = √[{GM|r}]')).toBe('v = √(GM/r)');
  expect(t('I = {E|R + r}')).toBe('I = E/(R + r)');
});

it('phông nền: giá trị lưu hỏng không làm hỏng ánh sáng', () => {
  for (const d of [null, 5, { id: '__proto__' }, { id: 'x', color: 'red;}', v: { exp: 'a', key: 1e9 } }]) {
    const o = cleanLook(d),
      r = resolve(o);
    expect(o.id).toBe('petrol');
    expect(r.exp).toBe(1);
    expect(r.key).toBeLessThanOrEqual(2.2);
  }
  expect(resolve(cleanLook({ id: 'own', color: '#ffee88' })).dark).toBe(false);
  expect(resolve(cleanLook({ id: 'own', color: '#301050' })).dark).toBe(true);
});
