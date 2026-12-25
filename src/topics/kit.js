// Bộ đồ nghề để dựng một thí nghiệm theo chủ đề: vật, mũi tên, đường, hạt, mặt sóng, màn hình đồ thị.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { Streak } from '../studio.js';

const UP = new THREE.Vector3(0, 1, 0),
  a3 = new THREE.Vector3(),
  M4 = new THREE.Matrix4(),
  COL = new THREE.Color();
export const TAU = Math.PI * 2,
  RAD = Math.PI / 180,
  clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/** Số kiểu Việt: dấu phẩy thập phân, số rất lớn hoặc rất nhỏ viết theo lũy thừa của 10. */
export const n = (v, d) => {
  if (!Number.isFinite(v)) return '–';
  const a = Math.abs(v);
  if (a && (a >= 1e5 || a < 1e-3) && d === undefined) {
    let e = Math.floor(Math.log10(a)),
      m = (v / 10 ** e).toFixed(2);
    if (Math.abs(+m) >= 10) m = (v / 10 ** ++e).toFixed(2);
    return m.replace('.', ',') + '·10^{' + String(e).replace('-', '−') + '}';
  }
  return v
    .toFixed(d ?? (a >= 1000 ? 0 : a >= 100 ? 1 : a >= 10 ? 2 : 3))
    .replace(/^-(0\.?0*)$/, '$1')
    .replace('.', ',')
    .replace('-', '−');
};
/** Công thức gọn thành HTML: {a|b} là phân số, √[x] là căn, _x ^x là chỉ số; chữ cái đơn tự in nghiêng. */
const UNIT = /^(cos|sin|tan|ln|log|eV|keV|MeV|kg|cm|mm|nm|pm|fm|ms|kJ|kV|kPa|km|He|const)$/;
export const fm = (s, plain = false) => {
  // câu có tiếng Việt thì chỉ in nghiêng chữ cái đơn, công thức thì in nghiêng cả tích như mgh, nRT
  const word = /[\u00C0-\u0110\u0112-\u01B0\u1EA0-\u1EF9]|\s(khi|hai|ngang)\s/.test(s.replace(/[_^]\{[^}]*\}/g, ''));
  const I = (w) => `<i>${w}</i>`,
    one = (w) => {
      const m = /^(\p{L}+)(sin|cos|tan)$/u.exec(w);
      if (m) return I(m[1]) + ' ' + m[2];
      if (w === 'π' || UNIT.test(w)) return w;
      return /^Δ?\p{L}\p{M}*$/u.test(w) || /^[A-Za-z]?[α-ω]$/.test(w) || (!word && w.length < 6) ? I(w) : w;
    },
    it = (t) => (plain ? t : t.replace(/[\p{L}\p{M}]+/gu, one));
  let o = '',
    i = 0;
  const grp = (c) => {
    let d = 1,
      j = i;
    const open = c === '}' ? '{' : '[';
    while (j < s.length) {
      if (s[j] === open) d++;
      else if (s[j] === c && !--d) break;
      j++;
    }
    const r = s.slice(i, j);
    i = j + 1;
    return r;
  };
  let buf = '';
  const flush = () => {
    o += it(buf.replace(/&/g, '\uE000').replace(/</g, '\uE001'))
      .replace(/\uE000/g, '&amp;')
      .replace(/\uE001/g, '&lt;');
    buf = '';
  };
  while (i < s.length) {
    const c = s[i++];
    if (c === '{') {
      flush();
      const g = grp('}');
      let d = 0,
        k = -1;
      for (let j = 0; j < g.length; j++) {
        if (g[j] === '{') d++;
        else if (g[j] === '}') d--;
        else if (g[j] === '|' && !d) {
          k = j;
          break;
        }
      }
      o += k < 0 ? fm(g) : `<span class="fr"><span>${fm(g.slice(0, k))}</span><span>${fm(g.slice(k + 1))}</span></span>`;
    } else if (c === '√' && s[i] === '[') {
      flush();
      i++;
      o += `<span class="rt"><span>${fm(grp(']'))}</span></span>`;
    } else if (c === '_' || c === '^') {
      flush();
      let g;
      if (s[i] === '{') {
        i++;
        g = grp('}');
      } else g = s[i++];
      o += c === '_' ? `<sub>${fm(g, plain || /^\p{L}{2,}$/u.test(g))}</sub>` : `<sup>${fm(g, plain)}</sup>`;
    } else buf += c;
  }
  flush();
  return o;
};
/** Màu gần đúng của ánh sáng đơn sắc, bước sóng nm. */
export const light = (w) => {
  const s = (a, b) => clamp((w - a) / (b - a), 0, 1);
  let r = w < 440 ? 0.6 * (1 - s(380, 440)) + 0.1 : w < 510 ? 0 : s(510, 580),
    g = w < 440 ? 0 : w < 490 ? s(440, 490) : w < 580 ? 1 : 1 - s(580, 645),
    b = w < 490 ? 1 : 1 - s(490, 510);
  const k = w < 420 ? 0.35 + 0.65 * s(380, 420) : w > 700 ? 0.35 + 0.65 * (1 - s(700, 780)) : 1;
  return [r * k, g * k, b * k];
};
/** Số ngẫu nhiên có mầm, để chạy lại cho cùng kết quả. */
export const dice =
  (s = 7) =>
  () =>
    (s = (s * 16807) % 2147483647) / 2147483647;

export class Kit {
  constructor(stage) {
    this.st = stage;
    this.m = stage.m;
    this.dark = stage.dark;
    this.g = new THREE.Group();
    this.drags = [];
    this.lines = [];
    this.bin = [];
    this.C = this.dark
      ? {
          ink: '#f3ede0',
          dim: '#93a7a8',
          hot: '#ff8a5c',
          cool: '#5cc8f5',
          brass: '#e8b968',
          green: '#5fe0b8',
          red: '#ff6b57',
          blue: '#6f9bff',
          back: '#0d181c',
          grid: '#29424a',
        }
      : {
          ink: '#10242a',
          dim: '#5a6d70',
          hot: '#c9471a',
          cool: '#0b6f9e',
          brass: '#9a6a12',
          green: '#12806a',
          red: '#c2331a',
          blue: '#2d4fc0',
          back: '#f7f8f5',
          grid: '#ccd6d2',
        };
  }
  c(k) {
    return this.C[k] || k;
  }
  add(o, p) {
    if (p) o.position.set(...p);
    this.g.add(o);
    return o;
  }
  mesh(geo, mat, p, shadow = true) {
    const m = new THREE.Mesh(geo, typeof mat === 'string' ? this.m[mat] : mat);
    m.castShadow = shadow && !m.material.transparent;
    m.receiveShadow = shadow;
    return this.add(m, p);
  }
  paint(color, o = {}) {
    const m = new THREE.MeshPhysicalMaterial({ color: this.c(color), roughness: 0.35, clearcoat: 0.6, clearcoatRoughness: 0.15, ...o });
    this.bin.push(m);
    return m;
  }
  /** Chất liệu tự phát sáng; k > 1 thì có quầng sáng trong phòng tối. */
  glow(color, k = 1.6, op = 1) {
    const m = new THREE.MeshBasicMaterial({ transparent: op < 1, opacity: op, depthWrite: op >= 1 });
    m.color.set(this.c(color)).multiplyScalar(this.dark ? k : 1);
    m.tint = (c, q = k) => m.color.set(this.c(c)).multiplyScalar(this.dark ? q : 1);
    this.bin.push(m);
    return m;
  }
  glass(color = '#bfe3ea', op = 0.16) {
    const m = new THREE.MeshPhysicalMaterial({
      color,
      transparent: true,
      opacity: op,
      roughness: 0.05,
      metalness: 0,
      clearcoat: 1,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    this.bin.push(m);
    return m;
  }
  ball(r, mat, p) {
    return this.mesh(new THREE.SphereGeometry(r, 40, 28), mat, p);
  }
  box(w, h, d, mat, p, r = 0.006) {
    return this.mesh(new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.1, h / 2.1, d / 2.1)), mat, p);
  }
  cyl(r, h, mat, p, r2 = r, open = false) {
    return this.mesh(new THREE.CylinderGeometry(r2, r, h, 48, 1, open), mat, p);
  }
  ring(r, t, mat, p) {
    return this.mesh(new THREE.TorusGeometry(r, t, 12, 72), mat, p);
  }
  rod(a, b, r = 0.006, mat = 'steel') {
    const m = this.mesh(new THREE.CylinderGeometry(r, r, 1, 14), mat);
    this.span(m, a, b);
    return m;
  }
  span(m, a, b) {
    a3.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const L = a3.length() || 1e-6;
    m.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
    m.quaternion.setFromUnitVectors(UP, a3.divideScalar(L));
    m.scale.y = L;
  }
  /** Lò xo hoặc cuộn dây dọc trục y, dài 1, kéo dãn bằng scale.y. */
  coil(R, turns, r, mat = 'spring', p, caps = true) {
    const P = [];
    for (let i = 0; i <= turns * 18; i++) {
      const t = i / (turns * 18),
        k = caps ? Math.min(1, Math.min(t, 1 - t) * turns * 1.4) : 1;
      P.push(new THREE.Vector3(Math.cos(t * turns * TAU) * R * k, t - 0.5, Math.sin(t * turns * TAU) * R * k));
    }
    return this.mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P), turns * 18, r, 7), mat, p);
  }
  /** Cuộn dây thật: dài L dọc trục x, tiết diện dây không bị méo. */
  winding(R, turns, L, r, mat = 'copper', p) {
    const P = [];
    for (let i = 0; i <= turns * 24; i++) {
      const t = i / (turns * 24);
      P.push(new THREE.Vector3((t - 0.5) * L, Math.cos(t * turns * TAU) * R, Math.sin(t * turns * TAU) * R));
    }
    return this.mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P), turns * 24, r, 7),
      mat === 'copper' ? (this.cu ||= this.paint('#c8682f', { metalness: 1, roughness: 0.25 })) : mat,
      p,
    );
  }
  tube(pts, r, mat, closed = false) {
    return this.mesh(
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3(
          pts.map((p) => new THREE.Vector3(...p)),
          closed,
          'catmullrom',
          0.1,
        ),
        pts.length * 12,
        r,
        8,
        closed,
      ),
      mat,
    );
  }
  /** Mũi tên vectơ; set(gốc, vectơ) tính theo đơn vị cảnh. */
  arrow(color, text = '', w = 0.0055) {
    const g = new THREE.Group(),
      m = new THREE.MeshBasicMaterial({ color: this.c(color), depthTest: false, transparent: true });
    this.bin.push(m);
    const s = new THREE.Mesh(new THREE.CylinderGeometry(w, w, 1, 12), m),
      h = new THREE.Mesh(new THREE.ConeGeometry(w * 3, w * 7.5, 20), m);
    s.renderOrder = h.renderOrder = 6;
    g.add(s, h);
    this.g.add(g);
    const l = text && this.label(text, [0, 0, 0], { color, size: 0.05, bold: true });
    return {
      g,
      set: (p, v) => {
        const L = Math.hypot(...v);
        g.visible = L > 0.012;
        if (l) l.visible = g.visible;
        if (!g.visible) return;
        g.position.set(...p);
        g.quaternion.setFromUnitVectors(UP, a3.set(...v).divideScalar(L));
        const q = Math.max(0.001, L - w * 7);
        s.scale.y = q;
        s.position.y = q / 2;
        h.position.y = L - w * 3.75;
        if (l)
          l.position.set(
            p[0] + v[0] * (1 + 0.035 / L),
            p[1] + v[1] * (1 + 0.035 / L) + (Math.abs(v[1]) < L * 0.3 ? 0.035 : 0),
            p[2] + v[2] * (1 + 0.035 / L),
          );
      },
      hide: () => {
        g.visible = false;
        if (l) l.visible = false;
      },
    };
  }
  /** Chữ luôn quay về người xem. size là chiều cao chữ theo mét của cảnh. */
  label(text, p, { color = 'ink', size = 0.042, bold = false } = {}) {
    const c = document.createElement('canvas'),
      g = c.getContext('2d'),
      F = `${bold ? '700 italic' : '600'} 46px "Be Vietnam Pro",sans-serif`,
      t = new THREE.CanvasTexture(c),
      s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true }));
    t.colorSpace = THREE.SRGBColorSpace;
    s.renderOrder = 8;
    s.raycast = () => {};
    const put = (x, col = color) => {
      const key = x + col;
      if (s.key === key) return;
      s.key = key;
      // chỉ số dưới viết sau dấu _
      const parts = String(x).split(/_([\p{L}\d]+)/u);
      g.font = F;
      let w = 0;
      parts.forEach((q, i) => {
        g.font = i % 2 ? F.replace('46px', '30px') : F;
        w += g.measureText(q).width;
      });
      const W = Math.ceil(w) + 24;
      if (c.width !== W) {
        t.dispose();
        c.width = W;
        c.height = 72;
      } else g.clearRect(0, 0, W, 72);
      g.textBaseline = 'middle';
      g.lineJoin = 'round';
      let X = 12;
      for (const pass of [0, 1]) {
        X = 12;
        parts.forEach((q, i) => {
          g.font = i % 2 ? F.replace('46px', '30px') : F;
          const y = i % 2 ? 48 : 36;
          if (pass) {
            g.fillStyle = this.c(col);
            g.fillText(q, X, y);
          } else {
            g.lineWidth = 9;
            g.strokeStyle = this.dark ? '#0b1417d0' : '#f6f7f4d0';
            g.strokeText(q, X, y);
          }
          X += g.measureText(q).width;
        });
      }
      t.needsUpdate = true;
      const k = (size * 72) / 46;
      s.scale.set((k * W) / 72, k, 1);
    };
    put(text);
    s.say = put;
    this.bin.push(t, s.material);
    return this.add(s, p);
  }
  /** Đường mảnh phát sáng. set(điểm[]) hoặc set(điểm[], cường độ 0..1 từng điểm). */
  line(color, max = 400, w = 4, glow = 1.3) {
    const s = new Streak(max),
      u = s.m.material.uniforms;
    for (const k of ['slow', 'fast']) u[k].value.set(this.c(color)).multiplyScalar(this.dark ? glow : 1);
    s.m.material.blending = this.dark ? THREE.AdditiveBlending : THREE.NormalBlending;
    s.w = w;
    this.lines.push(s);
    this.g.add(s.m);
    s.set = (P, lv) => {
      s.m.visible = P.length > 1;
      if (P.length > 1) s.path(P, lv);
    };
    return s;
  }
  /** Nhiều quả cầu nhỏ trong một lần vẽ. */
  dots(count, r, color, { glow = 0, seg = 14 } = {}) {
    const m = new THREE.InstancedMesh(
      new THREE.SphereGeometry(r, seg, Math.ceil(seg * 0.7)),
      glow ? this.glow('#ffffff', glow) : this.paint('#ffffff', { clearcoat: 0.4 }),
      count,
    );
    m.frustumCulled = false;
    m.castShadow = !glow;
    m.raycast = () => {};
    for (let i = 0; i < count; i++) m.setColorAt(i, COL.set(this.c(color)));
    this.g.add(m);
    this.bin.push(m);
    m.at = (i, x, y, z, s = 1) => m.setMatrixAt(i, M4.makeScale(s, s, s).setPosition(x, y, z));
    m.tint = (i, c) => {
      Array.isArray(c) ? COL.setRGB(...c) : COL.set(this.c(c));
      m.setColorAt(i, COL);
      m.instanceColor.needsUpdate = true;
    };
    m.done = (k = count) => {
      m.count = k;
      m.instanceMatrix.needsUpdate = true;
    };
    return m;
  }
  /** Mặt sóng: h(x, z) trả về độ cao, màu đổi theo độ cao. */
  surface(w, d, nx, nz, p, [lo, hi] = ['#0b3b4a', '#8fe3ee'], amp = 0.05) {
    const g = new THREE.PlaneGeometry(w, d, nx, nz).rotateX(-Math.PI / 2),
      P = g.attributes.position,
      c = new THREE.BufferAttribute(new Float32Array(P.count * 3), 3),
      A = new THREE.Color(lo),
      B = new THREE.Color(hi);
    g.setAttribute('color', c);
    const m = this.mesh(g, this.paint('#ffffff', { vertexColors: true, roughness: 0.18, clearcoat: 1, side: THREE.DoubleSide }), p);
    m.castShadow = false;
    m.set = (h) => {
      for (let i = 0; i < P.count; i++) {
        const y = h(P.getX(i), P.getZ(i));
        P.setY(i, y);
        const k = clamp(0.5 + y / amp / 2, 0, 1);
        c.setXYZ(i, A.r + (B.r - A.r) * k, A.g + (B.g - A.g) * k, A.b + (B.b - A.b) * k);
      }
      P.needsUpdate = c.needsUpdate = true;
      g.computeVertexNormals();
    };
    return m;
  }
  /** Màn hình phẳng trong cảnh, vẽ bằng canvas 2D. */
  screen(w, h, p, draw, res = 760) {
    const c = document.createElement('canvas');
    c.width = res;
    c.height = Math.round((res * h) / w);
    const g = c.getContext('2d'),
      t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    const m = this.mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t }), p, false);
    this.bin.push(t, m.material);
    const f = this.box(w + 0.024, h + 0.024, 0.014, 'iron', [p[0], p[1], p[2] - 0.0085], 0.005);
    if (p[1] - h / 2 > 0.03) {
      this.rod([p[0], 0.006, p[2] - 0.012], [p[0], p[1] - h / 2, p[2] - 0.012], 0.007, 'steel');
      this.cyl(0.075, 0.012, 'iron', [p[0], 0.006, p[2] - 0.012]);
    }
    m.frame = f;
    m.draw = (...a) => {
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.fillStyle = this.C.back;
      g.fillRect(0, 0, c.width, c.height);
      draw(g, c.width, c.height, ...a);
      t.needsUpdate = true;
    };
    return m;
  }
  /** Trục đồ thị trên màn hình. Trả về hàm đổi tọa độ và hàm vẽ đường. */
  axes(g, W, H, { x, y, xl = '', yl = '', nx = 5, ny = 4, pad = [58, 26, 52, 74] }) {
    const [pt, pr, pb, pl] = pad,
      X = (v) => pl + ((v - x[0]) / (x[1] - x[0])) * (W - pl - pr),
      Y = (v) => H - pb - ((v - y[0]) / (y[1] - y[0])) * (H - pt - pb);
    g.font = '500 23px "Be Vietnam Pro",sans-serif';
    g.lineWidth = 1.5;
    const step = (a, b, k) => {
        const s = (b - a) / k,
          e = 10 ** Math.floor(Math.log10(s)),
          f = s / e;
        return (f > 5 ? 10 : f > 2 ? 5 : f > 1 ? 2 : 1) * e;
      },
      sx = step(...x, nx),
      sy = step(...y, ny),
      lab = (v, s) => n(v, Math.max(0, -Math.floor(Math.log10(s) + 1e-9)));
    for (let v = Math.ceil(x[0] / sx) * sx; v <= x[1] + sx * 1e-6; v += sx) {
      g.strokeStyle = this.C.grid;
      g.beginPath();
      g.moveTo(X(v), pt);
      g.lineTo(X(v), H - pb);
      g.stroke();
      g.fillStyle = this.C.dim;
      g.textAlign = 'center';
      g.textBaseline = 'top';
      if (Math.abs(X(v) - (W - pr)) > 40 || !xl) g.fillText(lab(v, sx), X(v), H - pb + 9);
    }
    for (let v = Math.ceil(y[0] / sy) * sy; v <= y[1] + sy * 1e-6; v += sy) {
      g.strokeStyle = Math.abs(v) < sy * 1e-6 ? this.C.dim : this.C.grid;
      g.beginPath();
      g.moveTo(pl, Y(v));
      g.lineTo(W - pr, Y(v));
      g.stroke();
      g.fillStyle = this.C.dim;
      g.textAlign = 'right';
      g.textBaseline = 'middle';
      g.fillText(lab(v, sy), pl - 10, Y(v));
    }
    g.fillStyle = this.C.ink;
    g.font = '600 25px "Be Vietnam Pro",sans-serif';
    g.textAlign = 'left';
    g.textBaseline = 'alphabetic';
    g.fillText(yl, 16, 36);
    g.textAlign = 'right';
    g.fillText(xl, W - 14, H - 14);
    return {
      X,
      Y,
      plot: (f, a, b, col, w = 4, dash = []) => {
        g.save();
        g.beginPath();
        g.rect(pl, pt - 4, W - pl - pr, H - pt - pb + 8);
        g.clip();
        g.setLineDash(dash);
        g.strokeStyle = this.c(col);
        g.lineWidth = w;
        g.lineJoin = 'round';
        g.beginPath();
        const N = 220;
        for (let i = 0; i <= N; i++) {
          const v = a + ((b - a) * i) / N,
            q = f(v);
          if (Number.isFinite(q)) g.lineTo(X(v), Y(q));
        }
        g.stroke();
        g.restore();
      },
      poly: (P, col, w = 4) => {
        g.strokeStyle = this.c(col);
        g.lineWidth = w;
        g.lineJoin = 'round';
        g.beginPath();
        for (const [a, b] of P) g.lineTo(X(a), Y(b));
        g.stroke();
      },
      dot: (a, b, col = 'brass', r = 9) => {
        g.fillStyle = this.c(col);
        g.beginPath();
        g.arc(X(a), Y(b), r, 0, TAU);
        g.fill();
      },
      text: (s, a, b, col = 'ink', al = 'left') => {
        g.fillStyle = this.c(col);
        g.textAlign = al;
        g.textBaseline = 'middle';
        g.font = '600 23px "Be Vietnam Pro",sans-serif';
        g.fillText(s, X(a), Y(b));
      },
    };
  }
  /** Giá thí nghiệm: đế, cột và tay ngang tới điểm treo p. */
  stand(p, dx = -0.16, dz = -0.12) {
    const x = p[0] + dx,
      z = p[2] + dz;
    this.box(0.24, 0.02, 0.16, 'iron', [x, 0.01, z]);
    this.rod([x, 0.01, z], [x, p[1] + 0.06, z], 0.008);
    this.rod([x, p[1], z], p, 0.0055);
    this.box(0.03, 0.03, 0.03, 'brass', [x, p[1], z]);
  }
  /** Cho phép nắm kéo một vật. f(điểm) nhận tọa độ trên mặt phẳng đứng z = z0. */
  drag(o, f, z = 0) {
    const h = this.ball(0.075, this.m.hit, null);
    h.castShadow = false;
    this.g.remove(h);
    o.add(h);
    this.drags.push({ o: h, f, z });
  }
  tick(w, h) {
    for (const s of this.lines) {
      const u = s.m.material.uniforms;
      u.asp.value = w / h;
      u.px.value = s.w / h;
    }
  }
  free() {
    this.g.removeFromParent();
    this.g.traverse((x) => {
      x.geometry?.dispose();
    });
    for (const s of this.lines) s.dispose();
    for (const x of this.bin) x.dispose();
  }
}
