// Bảng nhiều thí nghiệm: tám cảnh 3D nhỏ dùng chung một bộ dựng hình, mỗi cảnh chạy bằng đúng lõi vật lý của bàn lab.
import * as THREE from 'three';
import { Recorder, DT } from './physics.js';
import { FORCES } from './forces.js';
import { clean, FIELDS, get } from './lab.js';
import { setProp, byId } from './edit.js';
const vn = (v, d) =>
  v
    .toFixed(d)
    .replace(/^-(0\.?0*)$/, '$1')
    .replace('.', ',');

const f1 = (f) => f.k || 0.5;
export class Board {
  constructor(stage, opt) {
    this.st = stage;
    this.opt = opt;
    this.on = false;
    this.el = document.querySelector('#board');
  }
  make() {
    // chỉ dựng ở lần mở đầu tiên
    const L = this.el;
    L.innerHTML = `<header><button id="bd-x" class="ic" aria-label="Về bàn thí nghiệm" title="Về bàn thí nghiệm (Esc)"><svg viewBox="0 0 24 24"><path d="M19 12H5M11 6l-6 6 6 6"/></svg></button><h2>Lực và chuyển động</h2><p class="fm">Σ<i>F</i> = <i>ma</i></p><button id="bd-play"></button></header><div class="grid">${FORCES.map((f, k) => `<article data-k="${k}"><div class="hd"><h3>${f.t}</h3><output></output></div><button class="pic" aria-label="Mở ${f.t} trên bàn thí nghiệm"><span>Mở trên bàn lab</span><small></small></button><p class="fm">${f.f}</p><label><span>${f.s[2]}</span><input type="range" id="bd-${k}" min="${f.s[4]}" max="${f.s[5]}" step="${f.s[6]}"><b></b></label></article>`).join('')}</div>`;
    this.cells = FORCES.map((f, k) => {
      const e = L.querySelector(`[data-k="${k}"]`),
        c = {
          f,
          e,
          pic: e.querySelector('.pic'),
          out: e.querySelector('output'),
          inp: e.querySelector('input'),
          val: e.querySelector('label b'),
          tm: e.querySelector('small'),
          doc: clean(f.doc()),
        };
      c.sub = this.sub(f);
      const o = byId(c.doc, f.s[0]);
      c.inp.value = get(o, f.s[1]);
      c.inp.oninput = () => {
        setProp(c.doc, f.s[0], f.s[1], +c.inp.value);
        this.reset(c);
      };
      c.pic.onclick = () => this.opt.open(structuredClone(c.doc));
      this.reset(c);
      return c;
    });
    L.querySelector('#bd-x').onclick = () => this.opt.close();
    L.querySelector('#bd-play').onclick = () => this.toggle();
  }
  sub(f) {
    // cảnh con thừa hưởng cách dựng vật của cảnh chính nhưng có không gian và máy quay riêng
    const S = this.st,
      s = Object.create(S),
      sc = new THREE.Scene();
    Object.assign(s, {
      s: sc,
      objs: new Map(),
      links: new Map(),
      ghost: new Map(),
      tp: new Map(),
      stands: new THREE.Group(),
      fx: new THREE.Group(),
      arrows: [],
      rings: [],
      sparkG: null,
      gl: null,
      rec: null,
      sk: null,
      mk: null,
      goal: null,
      off: f.off,
      push: f.push === 1,
    });
    s.cam = new THREE.PerspectiveCamera(24, 1.5, 0.05, 40);
    s.c = { target: new THREE.Vector3(), update() {} };
    s.box = { c: f.box[0], w: f.box[1], h: f.box[2] };
    sc.environment = S.s.environment;
    s.wall = S.wall.clone(); // phông và mặt bàn dùng chung chất liệu với cảnh chính
    s.bench = S.bench.clone();
    s.key = S.key.clone();
    s.key.shadow.mapSize.set(1024, 1024);
    s.key.shadow.radius = 4;
    const b = f.box,
      q = Math.max(b[1], b[2]) + 0.35;
    Object.assign(s.key.shadow.camera, { left: -q * 1.3, right: q * 1.3, top: q * 1.2, bottom: -q, near: 0.5, far: 9 });
    s.key.shadow.camera.updateProjectionMatrix();
    s.key.target = new THREE.Object3D();
    s.key.target.position.set(...b[0]);
    s.hemi = S.hemi.clone();
    s.rim = S.rim.clone();
    sc.add(s.rim, s.wall, s.bench, s.key, s.key.target, s.hemi, s.stands, s.fx);
    return s;
  }
  reset(c) {
    c.rec = new Recorder(c.doc);
    c.t = 0;
    c.hold = 0;
    c.end = null;
    c.sub.sync(c.doc);
    const f = c.f,
      o = byId(c.doc, f.s[0]),
      F = FIELDS[o.type].find((q) => q[0] === f.s[1]);
    c.val.textContent = vn(get(o, f.s[1]), f.s[6] < 0.1 ? 2 : f.s[6] < 1 ? 1 : 0) + (f.s[3] === '°' ? '°' : f.s[3] ? ' ' + f.s[3] : '');
    c.rate = null;
  }
  theme() {
    const d = this.opt.dark();
    for (const c of this.cells) {
      const s = c.sub;
      s.key.intensity = this.st.key.intensity;
      s.dark = this.st.dark;
      s.vm = {};
      s.lt = {};
      s.rim.intensity = this.st.rim.intensity;
      s.hemi.intensity = this.st.hemi.intensity;
      s.s.environmentIntensity = this.st.s.environmentIntensity;
      for (const a of s.arrows) a.kind = null;
    }
    this.d = d;
  }
  show() {
    this.el.hidden = false;
    if (!this.cells) this.make();
    this.on = true;
    this.play = !this.opt.slow;
    this.theme();
    this.icon();
    if (this.opt.slow)
      for (const c of this.cells) {
        c.t = c.f.dur * 0.45;
      }
    this.el.querySelector('#bd-x').focus({ preventScroll: true });
    this.dirty = true;
  }
  hide() {
    this.on = false;
    this.el.hidden = true;
    const r = this.st.r;
    r.setScissorTest(false);
    r.setViewport(0, 0, this.st.w, this.st.h);
    this.st.focus();
  }
  toggle() {
    this.play = !this.play;
    this.icon();
  }
  icon() {
    this.el.querySelector('#bd-play').innerHTML = this.play
      ? '<svg viewBox="0 0 24 24"><path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z"/></svg>Dừng'
      : '<svg viewBox="0 0 24 24"><path d="M7 4.5v15l12-7.5z"/></svg>Chạy';
  }
  step(c, dt) {
    // mỗi bài phát chậm vừa đủ để xem trong khoảng ba giây, rồi nghỉ và lặp lại
    const f = c.f,
      R = c.rec;
    if (c.rate == null) {
      let n = 0;
      const N = Math.round(f.dur / DT);
      while (n < N) {
        R.advance();
        n++;
        if (f.end?.(R.w, R.frames[n])) break;
      }
      c.end = n * DT;
      c.rate = Math.min(1, c.end / 2.8);
      c.tm.textContent = c.rate > 0.97 ? '' : `chậm ${vn(1 / c.rate, 1)}×`;
    }
    if (this.play) {
      if (c.t >= c.end) {
        c.hold += dt;
        if (c.hold > 1.1) {
          c.t = 0;
          c.hold = 0;
        }
      } else c.t = Math.min(c.end, c.t + dt * c.rate);
    }
    c.t = Math.min(c.t, c.end);
  }
  tick(dt) {
    if (this.d !== this.opt.dark()) this.theme();
    const r = this.st.r,
      H = this.st.h;
    r.setScissorTest(false);
    r.setViewport(0, 0, this.st.w, H);
    r.setClearColor(0, 0);
    r.toneMappingExposure = 1;
    const U = this.st.U;
    U.kR.value = 0;
    r.clear();
    r.setScissorTest(true);
    for (const c of this.cells) {
      this.step(c, dt);
      const b = c.pic.getBoundingClientRect();
      if (b.bottom < 0 || b.top > H || !b.width) continue;
      const s = c.sub,
        a = b.width / b.height;
      if (Math.abs(a - s.cam.aspect) > 0.001 || !c.set) {
        s.cam.aspect = a;
        s.cam.updateProjectionMatrix();
        s.view('home', true);
        const g = s.box.c,
          d = s.cam.position.distanceTo(s.c.target);
        s.cam.position.set(g[0] + d * 0.17, g[1] + d * 0.13, d * 0.977);
        s.cam.lookAt(s.c.target);
        c.set = 1;
        const hh = Math.max(s.box.h, s.box.w / a);
        s.ks = hh * f1(c.f);
        s.ls = hh * 3;
        for (const q of s.arrows) q.l.scale.set(0.13 * s.ls, 0.065 * s.ls, 1);
      }
      s.frame(c.rec, c.t, { vec: c.doc.view.vec, strobe: false, trail: false });
      s.effects(c.rec, c.t, c.doc);
      const x = b.left,
        y = H - b.bottom;
      r.setViewport(x, y, b.width, b.height);
      r.setScissor(x, y, b.width, b.height);
      U.pool.value.set(s.box.c[0], 0, 0.6 + Math.max(s.box.w, s.box.h), this.d ? 0.12 : 0.75);
      r.render(s.s, s.cam);
      const i = Math.max(1, Math.round(c.t / DT)),
        d = c.rec.frames[Math.min(i, c.rec.frames.length - 1)],
        w = c.rec.w,
        v = c.f.read(w, d),
        q = c.f.calc(w, d, Math.min(i * DT, c.t || DT)),
        h = `<i>${c.f.sym === 'fms' ? 'f</i><sub>ms</sub>' : c.f.sym + '</i>'} = ${vn(v, 2)} ${c.f.u}`;
      if (c.h !== h) c.out.innerHTML = c.h = h;
      const m = `Công thức: ${vn(q, 2)} ${c.f.u}`;
      if (c.m !== m) c.out.title = c.m = m;
      c.chk = [v, q];
    }
  }
}
