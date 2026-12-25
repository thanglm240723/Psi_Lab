// Bầu trời Vật lí: mỗi bài là một ngôi sao, mỗi chương một chòm sao, đường mảnh nối những bài dùng chung một ý.
import * as THREE from 'three';
import { TAU, dice } from '../topics/kit.js';

/** Những bài soi sáng cho nhau. */
const KIN = [
  ['shm', '@pendulum'],
  ['shm', '@spring'],
  ['shm', 'circular'],
  ['hooke', '@spring'],
  ['circular', 'kepler'],
  ['coaster', '@domino'],
  ['power', 'wind'],
  ['resonance', 'rlc'],
  ['resonance', 'sound'],
  ['wave', 'emwave'],
  ['interference', 'young'],
  ['young', 'electron'],
  ['standing', 'electron'],
  ['efield', 'rutherford'],
  ['plates', 'electron'],
  ['capacitor', 'rlc'],
  ['current', 'force'],
  ['circuit', 'transformer'],
  ['current', 'bands'],
  ['emwave', 'radio'],
  ['emwave', 'xray'],
  ['thermo', 'gas'],
  ['gas', 'fusion'],
  ['buoy', 'gaslaw'],
  ['photo', 'spectrum'],
  ['photo', 'sensor'],
  ['rectifier', 'bands'],
  ['binding', 'fission'],
  ['decay', 'rays'],
  ['@collision', '@cradle'],
  ['@collision', 'gas'],
  ['#board', '@atwood'],
  ['measure', '@pendulum'],
  ['eclipse', 'kepler'],
  ['generator', 'shm'],
  ['@projectile', 'plates'],
];
// màn hình dọc: ba lớp xếp chồng lên nhau thay vì đứng cạnh nhau
const tall = () => typeof innerWidth === 'number' && innerWidth < innerHeight * 0.75;
export const sky = ({ COURSE, FLAT, nameOf, done, open }) => ({
  t: 'Bầu trời Vật lí',
  get f() {
    const D = done(),
      a = FLAT.filter((q) => D[q.id]).length,
      b = FLAT.filter((q) => D[q.id] > 1).length;
    return `${a}/${FLAT.length} ngôi sao đã sáng${b ? `, ${b} bài đã giải` : ''}`;
  },
  hint: 'Mỗi ngôi sao là một thí nghiệm. Đưa chuột lại gần để xem tên, bấm để bay vào.',
  get box() {
    return tall() ? [[0, 0.72, 0], 0.3, 0.6] : [[0, 0.62, 0], 1.3, 0.6];
  },
  bare: true,
  el: 0.05,
  p: [],
  run(K) {
    const T = tall(),
      sx = T ? 1.35 : 1,
      sy = T ? 0.95 : 1,
      sl = T ? 1.75 : 1,
      r = dice(29),
      D = done(),
      at = {},
      L = [],
      C = ['cool', 'brass', 'hot'];
    // sao nền
    const far = K.dots(420, 0.0042, '#9fc4cc', { glow: 0.9, seg: 6 });
    for (let i = 0; i < 420; i++) far.at(i, (r() - 0.5) * 7, (r() - 0.35) * 4, -1.4 - r() * 2.4, 0.4 + r());
    far.done();
    COURSE.forEach(([g, chap], gi) => {
      const cx = T ? 0 : (gi - 1) * 1.36,
        cy = T ? (1 - gi) * 1.5 : 0,
        N = chap.length;
      const big = K.label(g, [T ? -0.62 : cx, (T ? 1.6 : 1.72) + cy, 0], { size: 0.085 * (T ? 1.3 : 1), color: 'ink' });
      big.renderOrder = 3;
      chap.forEach(([c, ids], ci) => {
        // các chương xếp quanh một vòng, sao trong chương nối thành một đường gấp
        const a = (ci / N) * TAU + 0.5 + gi * 0.35,
          R = 0.43 + (ci % 2) * 0.09,
          ox = cx + R * Math.cos(a) * 1.06 * sx,
          oy = 0.82 + cy + R * Math.sin(a) * 1.25 * sy,
          oz = (r() - 0.5) * 0.5,
          P = [];
        ids.forEach((id, k) => {
          const u = k - (ids.length - 1) / 2,
            b = a + 1.35 + (r() - 0.5) * 0.7,
            p = [
              ox + u * 0.1 * Math.cos(b) + (r() - 0.5) * 0.045,
              oy + u * 0.1 * Math.sin(b) + (k % 2 ? 0.045 : -0.045),
              oz + (r() - 0.5) * 0.12,
            ];
          at[id] = p;
          P.push(p);
        });
        if (P.length > 1)
          K.line(C[gi], P.length, 2.4, 0.75).set(
            P,
            P.map(() => 0.75),
          );
        L.push([
          c.replace(/^Chuyên đề: /, ''),
          [T ? Math.max(-0.42, Math.min(0.42, ox)) : ox, oy - 0.1 - ids.length * 0.012 - (T && ci % 2 ? 0.05 : 0), oz],
        ]);
      });
    });
    K.g.scale.setScalar(0.68);
    const S = FLAT.map((q) => ({ ...q, p: at[q.id], gi: COURSE.findIndex(([g]) => g === q.g), lv: D[q.id] || 0, ph: r() * TAU })),
      st = K.dots(S.length, 0.0135, '#ffffff', { glow: 1, seg: 14 }),
      halo = K.dots(S.length, 0.03, '#ffffff', { glow: 0.55, seg: 14 }),
      kin = KIN.filter(([a, b]) => at[a] && at[b]).map(([a, b]) => {
        const l = K.line('dim', 24, 1.6, 0.5),
          m = [0, 1, 2].map((z) => (at[a][z] + at[b][z]) / 2 + (z === 2 ? -0.18 : 0)),
          P = Array.from({ length: 22 }, (_, i) => {
            const t = i / 21;
            return [0, 1, 2].map((z) => (1 - t) ** 2 * at[a][z] + 2 * t * (1 - t) * m[z] + t * t * at[b][z]);
          });
        l.set(
          P,
          P.map(() => 0.42),
        );
        return { l, a, b, P };
      });
    halo.material.transparent = true;
    halo.material.opacity = 0.28;
    halo.material.depthWrite = false;
    const col = ['#4f7f8a', '#ffd48a', '#ffffff'],
      base = S.map((s) =>
        s.lv ? new THREE.Color(col[s.lv]).multiplyScalar(s.lv > 1 ? 2.6 : 1.9) : new THREE.Color(K.c(C[s.gi])).multiplyScalar(1.0),
      );
    S.forEach((s, i) => {
      st.tint(i, base[i].toArray());
      halo.tint(i, base[i].toArray());
    });
    const tag = K.label('', [0, 0, 0], { size: 0.052 * (T ? 2 : 1), bold: false }),
      names = L.map(([c, p]) => K.label(c, p, { size: 0.034 * sl, color: 'ink' }));
    names.forEach((q) => (q.material.opacity = 0.62));
    tag.visible = false;
    let on = -1,
      fly = null;
    const v = new THREE.Vector3(),
      find = (x, y) => {
        let best = 30,
          b = -1;
        const e = K.st.r.domElement.getBoundingClientRect();
        S.forEach((s, i) => {
          v.set(...s.p)
            .applyMatrix4(K.g.matrixWorld)
            .project(K.st.cam);
          const d = Math.hypot(((v.x + 1) / 2) * e.width + e.left - x, ((1 - v.y) / 2) * e.height + e.top - y);
          if (v.z < 1 && d < best) {
            best = d;
            b = i;
          }
        });
        return b;
      },
      focus = (i) => {
        if (i === on) return;
        on = i;
        tag.visible = i >= 0;
        const id = i >= 0 && S[i].id;
        if (id) {
          tag.say(nameOf(id)[0]);
          tag.position.set(S[i].p[0], S[i].p[1] + 0.085, S[i].p[2] + 0.05);
        }
        for (const q of kin) {
          const hit = id && (q.a === id || q.b === id);
          q.l.set(
            q.P,
            q.P.map(() => (hit ? 1 : 0.42)),
          );
          q.l.w = hit ? 4 : 1.6;
          q.l.m.material.uniforms.slow.value.set(K.c(hit ? 'brass' : 'dim')).multiplyScalar(K.dark ? (hit ? 1.8 : 0.5) : 1);
        }
        K.st.r.domElement.style.cursor = id ? 'pointer' : '';
        K.st.dirty = true;
      };
    return {
      free: true,
      hover: (x, y) => !fly && focus(find(x, y)),
      click(x, y) {
        const i = find(x, y);
        if (i < 0 || fly) return;
        focus(i);
        fly = { i, t: 0 };
      },
      stars: S,
      step(dt) {
        if (fly) {
          fly.t += dt;
          const s = S[fly.i],
            c = K.st.cam,
            k = 1 - Math.pow(0.012, dt);
          v.set(...s.p).applyMatrix4(K.g.matrixWorld);
          K.st.c.target.lerp(v, k);
          v.z += 0.22;
          c.position.lerp(v, k);
          if (fly.t > 0.85) {
            const id = s.id;
            fly = null;
            K.st.r.domElement.style.cursor = '';
            setTimeout(() => open(id));
          }
        }
      },
      draw(t, now) {
        S.forEach((s, i) => {
          const tw = 1 + 0.16 * Math.sin(now * (1 + s.ph * 0.2) + s.ph * 5),
            k = (s.lv ? 1.35 : 0.85) * tw * (i === on ? 1.9 : 1);
          st.at(i, ...s.p, k);
          halo.at(i, ...s.p, k * (s.lv > 1 ? 1.5 : s.lv ? 1.1 : 0.7));
        });
        st.done();
        halo.done();
      },
      out: () => [],
    };
  },
});
