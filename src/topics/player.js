// Chạy một thí nghiệm theo chủ đề trên sân khấu chung: bảng thông số, cách tính, kéo thả, phát và dừng.
import * as THREE from 'three';
import { rows } from '../working.js';
import { Kit, fm, n } from './kit.js';

const H = 1 / 240;
/** Vật giả nhận mọi lệnh dựng hình mà không vẽ gì, để lấy số liệu của một bài mà không cần cảnh 3D. */
const stub = () => {
  const p = new Proxy(function () {}, {
    get: (_, k) => (k === Symbol.toPrimitive ? () => 0 : k === Symbol.iterator ? undefined : p),
    set: () => true,
    apply: () => p,
    construct: () => p,
  });
  return p;
};
export const bench = () => new Proxy({ C: {}, dark: true, c: (x) => x }, { get: (t, k) => (k in t ? t[k] : stub()) });
/** Các đại lượng đầu ra ngay lúc đầu, với bộ thông số p. */
export const probe = (T, p) => T.run(bench(), p).out(0);
/** Tiến một cảnh thêm dt giây. Trả về false khi đã chạy hết. */
const advance = (o, dt) => {
  const S = o.S;
  dt *= S.rate || 1;
  if (S.end && o.t >= S.end) return false;
  if (S.step) {
    o.acc += Math.min(dt, 0.5);
    const h = S.h || H;
    while (o.acc >= h) {
      S.step(h, o.t);
      o.t += h;
      o.acc -= h;
    }
  } else o.t += dt;
  if (S.end) o.t = Math.min(o.t, S.end);
  return true;
};
/** Canh máy quay để mọi vật của bài nằm gọn trong vùng trống. */
export function fit(st, T, K) {
  const cam = st.cam,
    [c, w, h] = T.box,
    P = [],
    G = st.reg,
    full = !cam.view?.enabled,
    v = new THREE.Vector3();
  for (const x of [-1, 1]) for (const y of [-1, 1]) P.push(new THREE.Vector3(c[0] + x * w * 0.8, c[1] + y * h * 0.85, 0));
  K.g.updateMatrixWorld(true);
  K.g.traverse((o) => {
    if (o.isSprite && o.visible) {
      const q = o.getWorldPosition(new THREE.Vector3());
      for (const k of [-0.5, 0.5]) P.push(q.clone().add(new THREE.Vector3(k * o.scale.x, k * o.scale.y, 0)));
    }
    if (!o.isMesh || !o.visible || o.isInstancedMesh || o.material.isShaderMaterial || o.material === st.m.hit) return;
    if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
    const { min: a, max: b } = o.geometry.boundingBox;
    if (!Number.isFinite(a.x)) return;
    for (let i = 0; i < 8; i++)
      P.push(new THREE.Vector3(i & 1 ? b.x : a.x, i & 2 ? b.y : a.y, i & 4 ? b.z : a.z).applyMatrix4(o.matrixWorld));
  });
  const t = new THREE.Vector3(...c),
    el = T.el ?? 0.13,
    dir = new THREE.Vector3(T.az ?? 0.17, el, 1).normalize();
  let d = 4;
  for (let k = 0; k < 14; k++) {
    cam.position.copy(t).addScaledVector(dir, d);
    cam.lookAt(t);
    cam.updateMatrixWorld();
    let x0 = 9,
      x1 = -9,
      y0 = 9,
      y1 = -9;
    for (const p of P) {
      v.copy(p).project(cam);
      if (!full) {
        v.x = ((((v.x + 1) / 2) * st.vw - G[2]) / G[0]) * 2 - 1;
        v.y = 1 - ((((1 - v.y) / 2) * st.h - G[3]) / G[1]) * 2;
      }
      x0 = Math.min(x0, v.x);
      x1 = Math.max(x1, v.x);
      y0 = Math.min(y0, v.y);
      y1 = Math.max(y1, v.y);
    }
    const s = d * Math.tan((cam.fov * Math.PI) / 360),
      e = cam.matrixWorld.elements,
      dx = ((x0 + x1) / 2) * s * cam.aspect,
      dy = ((y0 + y1) / 2) * s;
    t.x += e[0] * dx + e[4] * dy;
    t.y += e[1] * dx + e[5] * dy;
    t.z += e[2] * dx + e[6] * dy;
    d = Math.min(7.8, Math.max(1.2, d * Math.max((x1 - x0) / 2 / 0.95, (y1 - y0) / 2 / 0.95)));
  }
  cam.position.copy(t).addScaledVector(dir, d);
  st.c.target.copy(t);
  st.goal = null;
  st.c.update();
  st.box = { c: [c[0], c[1], 0], w, h };
  st.focus();
}
const num = (v) => String(+(+v).toFixed(6));

export class Player {
  constructor(stage, el, opt) {
    this.st = stage;
    this.el = el;
    this.opt = opt;
    this.on = false;
    this.open = true;
    el.addEventListener('input', (e) => this.input(e));
    el.addEventListener('change', (e) => this.input(e, true));
    el.addEventListener('click', (e) => {
      if (e.target.closest('[data-fold]')) opt.fold();
      if (e.target.closest('[data-reset]')) {
        this.p = this.def(this.T);
        this.build();
        this.panel();
      }
    });
    const cv = stage.r.domElement;
    cv.addEventListener('pointerdown', (e) => this.down(e), true);
    addEventListener('pointermove', (e) => this.move(e));
    addEventListener('pointerup', (e) => this.up(e));
    addEventListener('pointercancel', () => this.up());
  }
  def(T) {
    return Object.fromEntries(T.p.map((q) => (Array.isArray(q[2]) ? [q[0], q[3]] : [q[0], q[6]])));
  }
  start(T) {
    this.T = T;
    this.on = true;
    this.p = this.def(T);
    this.build();
    this.panel();
  }
  stop() {
    if (!this.on) return;
    this.on = false;
    this.compare(false);
    this.K?.free();
    this.K = this.S = null;
    this.st.bare(false);
    this.st.edges(true);
    this.el.innerHTML = '';
  }
  build() {
    this.K?.free();
    const s = this.st;
    this.t = 0;
    this.acc = 0;
    this.K = new Kit(s);
    this.S = this.T.run(this.K, this.p);
    s.s.add(this.K.g);
    s.edges(false);
    s.bare(!!this.T.bare);
    s.dirty = true;
    if (this.B) this.twin(this.B.p);
  }
  /** Bản giữ lại để so sánh: một cảnh thứ hai chạy cùng đồng hồ. */
  twin(p) {
    this.B?.K.free();
    const K = new Kit(this.st),
      B = { K, p: { ...p }, t: 0, acc: 0 };
    B.S = this.T.run(K, B.p);
    this.st.s.add(K.g);
    this.B = B;
    this.st.split = { a: K.g, b: this.K.g };
  }
  compare(v) {
    if (v) {
      this.build();
      this.twin(this.p);
    } else if (this.B) {
      this.B.K.free();
      this.B = null;
      this.st.split = null;
      if (this.K) this.K.g.visible = true;
    }
    this.key = this.ck = null;
    this.st.dirty = true;
  }
  /** Đặt một thông số từ bên ngoài bảng. */
  put(k, v) {
    const q = this.T.p.find((e) => e[0] === k);
    if (!q) return;
    if (Array.isArray(q[2])) {
      if (!q[2].some((o) => o[0] === v)) return;
    } else {
      if (!Number.isFinite(v)) return;
      v = Math.max(q[3], Math.min(q[4], v));
    }
    this.p[k] = v;
    this.fields();
    if (Array.isArray(q[2]) || q[7]) this.build();
    this.draw();
    this.read(true);
  }
  frame() {
    fit(this.st, this.T, this.K);
  }
  row(q) {
    const [k, l] = q,
      v = this.p[k];
    if (Array.isArray(q[2]))
      return `<label class="row g"><span>${l}</span><select data-k="${k}">${q[2].map(([a, b]) => `<option value="${a}" ${String(a) === String(v) ? 'selected' : ''}>${b}</option>`).join('')}</select></label>`;
    return `<label class="row"><span>${l}</span><span class="n"><input type="number" style="padding-right:${14 + String(q[2]).length * 8}px" data-k="${k}" min="${q[3]}" max="${q[4]}" step="any" value="${num(v)}"><i>${q[2]}</i></span><input type="range" tabindex="-1" aria-hidden="true" data-k="${k}" min="${q[3]}" max="${q[4]}" step="${q[5]}" value="${num(v)}"></label>`;
  }
  panel() {
    if (this.T.bare) {
      this.el.innerHTML = '';
      return;
    }
    this.el.innerHTML = `<div class="hd"><h2>Thông số</h2><button class="ic" data-fold title="Thu gọn" aria-label="Thu gọn"><svg viewBox="0 0 24 24"><path d="m9 6 6 6-6 6"/></svg></button></div><div id="touts"></div>${this.T.p.map((q) => this.row(q)).join('')}<button class="lnk" data-reset>Về mặc định</button><details id="tcalc" ${this.open ? 'open' : ''}><summary>Cách tính</summary><div></div></details>`;
    this.el.querySelector('details').addEventListener('toggle', (e) => {
      this.open = e.target.open;
      this.read(true);
    });
    this.key = this.ck = null;
    this.read(true);
  }
  input(e, end) {
    const k = e.target.dataset?.k;
    if (!k || !this.on) return;
    const q = this.T.p.find((x) => x[0] === k);
    let v = e.target.value;
    if (Array.isArray(q[2])) v = q[2].find((o) => String(o[0]) === v)[0];
    else {
      v = parseFloat(v);
      if (!Number.isFinite(v)) return;
      if (v < q[3] || v > q[4]) {
        if (!end) return;
        v = Math.max(q[3], Math.min(q[4], v));
        e.target.value = num(v);
      }
    }
    if (this.p[k] === v) return;
    this.p[k] = v;
    this.fields(e.target);
    if (Array.isArray(q[2]) || q[7]) this.build();
    this.st.dirty = true;
    this.read(true);
  }
  fields(skip) {
    for (const x of this.el.querySelectorAll('[data-k]'))
      if (x !== skip)
        x.value = Array.isArray(this.T.p.find((q) => q[0] === x.dataset.k)[2]) ? this.p[x.dataset.k] : num(this.p[x.dataset.k]);
  }
  read(now) {
    if (this.T.bare) return;
    const c = performance.now();
    if (!now && c - (this.rt || 0) < 90) return;
    this.rt = c;
    const O = this.S.out(this.t),
      W = this.B?.S.out(this.B.t),
      key = JSON.stringify([O, W, this.B?.p]);
    if (key !== this.key) {
      this.key = key;
      this.el.querySelector('#touts').innerHTML = O.map(
        ([l, v, u], i) =>
          `<div><span>${l}</span><b>${W && W[i]?.[1] !== v ? `<i>${fm(String(W[i]?.[1] ?? ''), true)}</i>` : ''}${fm(String(v), true)}${u ? ` <small>${u}</small>` : ''}</b></div>`,
      ).join('');
    }
    if (W && this.opt.diff)
      this.opt.diff(
        this.T.p
          .filter((q) => this.p[q[0]] !== this.B.p[q[0]])
          .map((q) =>
            Array.isArray(q[2])
              ? [q[2].find((o) => o[0] === this.B.p[q[0]])[1], q[2].find((o) => o[0] === this.p[q[0]])[1]]
              : [this.B.p[q[0]], this.p[q[0]]].map((v) => `${q[1]} ${num(v).replace('.', ',')} ${q[2]}`),
          ),
      );
    if (!this.open || !this.S.calc) return;
    const R = this.S.calc(this.t),
      ck = JSON.stringify(R);
    if (ck === this.ck) return;
    this.ck = ck;
    this.el.querySelector('#tcalc div').innerHTML = rows(R, fm);
  }
  step(dt) {
    const a = advance(this, dt),
      b = this.B && advance(this.B, dt);
    return a || b;
  }
  draw() {
    this.S.draw(this.t, performance.now() / 1000);
    this.K.tick(this.B ? this.st.vw : this.st.w, this.st.h);
    if (this.B) {
      this.B.S.draw(this.B.t, performance.now() / 1000);
      this.B.K.tick(this.st.vw, this.st.h);
    }
    this.st.dirty = true;
    this.read();
  }
  reset() {
    this.build();
    this.draw();
    this.read(true);
  }
  down(e) {
    if (this.on && this.S.click) this.tap = [e.clientX, e.clientY];
    if (!this.on || this.B || !this.K.drags.length || e.button) return;
    this.st.aim(e.clientX, e.clientY);
    this.K.g.updateMatrixWorld(true);
    const h = this.st.ray.intersectObjects(this.K.drags.map((d) => d.o))[0];
    if (!h) return;
    this.held = this.K.drags.find((d) => d.o === h.object);
    this.st.c.enabled = false;
    e.stopImmediatePropagation();
  }
  move(e) {
    if (this.on && this.S.hover && !e.buttons && e.target === this.st.r.domElement) this.S.hover(e.clientX, e.clientY);
    if (!this.held) return;
    const q = this.st.onPlane(e.clientX, e.clientY, 'wall', [0, 0, this.held.z]);
    if (!q) return;
    this.held.f(q);
    this.fields();
    this.draw();
    this.read(true);
  }
  up(e) {
    const a = this.tap;
    this.tap = null;
    if (a && e && this.on && this.S.click && Math.hypot(e.clientX - a[0], e.clientY - a[1]) < 6) this.S.click(...a);
    if (!this.held) return;
    this.held = null;
    this.st.c.enabled = true;
  }
}
/** Ảnh nhỏ của một bài cho mục lục. */
export function thumb(stage, T) {
  const K = new Kit(stage),
    p = Object.fromEntries(T.p.map((q) => (Array.isArray(q[2]) ? [q[0], q[3]] : [q[0], q[6]]))),
    S = T.run(K, p);
  let t = 0;
  const end = S.end ? S.end * 0.45 : (T.at ?? 1.3);
  if (S.step) for (const h = S.h || H; t < end; t += h) S.step(h, t);
  t = end;
  stage.s.add(K.g);
  S.draw(t, 1);
  K.tick(960, 600);
  return K;
}
export { THREE, n };
