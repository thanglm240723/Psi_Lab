// Dựng hình 3D: bàn thí nghiệm trong phòng chụp, dụng cụ, vectơ, vết và ảnh hoạt nghiệm.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { Finish, Mirror, Streak, backdrop, dust, slab, softboxes } from './studio.js';
import { BENCH, RAMP_T, F, isBody, rampFrame, pulleyPath, pullAt, liftAt } from './physics.js';
import { clean, resolve } from './look.js';

export const VEC = {
  P: ['P', 'Trọng lực', '#12806a'],
  N: ['N', 'Phản lực', '#a86200'],
  f: ['Fms', 'Lực ma sát', '#a0522d'],
  T: ['T', 'Lực căng, đàn hồi', '#0b6f9e'],
  K: ['F', 'Lực kéo', '#1c8f3c'],
  F: ['ΣF', 'Hợp lực', '#c2331a'],
  D: ['Fc', 'Lực cản, vẽ phóng to', '#e0560b'],
  v: ['v', 'Vận tốc', '#3a4bc2'],
};
const NIGHT = { P: '#5fe0b8', N: '#ffb84d', f: '#f0a27a', T: '#5cc8f5', K: '#7fe08f', F: '#ff8566', D: '#ffa361', v: '#a8baff' };
/** Các nấc chất lượng: [độ nét tối đa, mẫu số cỡ ảnh phản chiếu (9 là tắt), có hậu kỳ không] */
const LEVELS = [
  [0.75, 9, false],
  [1, 9, false],
  [1, 9, true],
  [1, 2, true],
  [1.25, 2, true],
  [1.5, 1, true],
  [2, 1, true],
];
const tone = new THREE.Color();
export const vcol = (k, dark) => (dark ? NIGHT[k] : VEC[k][2]);
const GRAPHITE = 0x3a4044,
  RED = 0xd8482a,
  V = (a) => new THREE.Vector3(...a),
  UP = new THREE.Vector3(0, 1, 0),
  tmp = new THREE.Vector3(),
  tq = new THREE.Quaternion();
const canvas = (w, h, f) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  f(c.getContext('2d'), w, h);
  return c;
};
const tex = (c, rep) => {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (rep) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(...rep);
  }
  return t;
};
let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const wood = (base, dark, n = 170) =>
  canvas(1024, 256, (g, w, h) => {
    g.fillStyle = base;
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < n; i++) {
      g.strokeStyle = dark;
      g.globalAlpha = 0.04 + rnd() * 0.13;
      g.lineWidth = 0.5 + rnd() * 2.4;
      const y = rnd() * h,
        a = rnd() * 9,
        k = 1 + rnd() * 2,
        p = rnd() * 6;
      g.beginPath();
      for (let x = 0; x <= w; x += 32) g.lineTo(x, y + Math.sin((x / w) * Math.PI * 2 * Math.round(k) + p) * a);
      g.stroke();
    }
  });

export class Stage {
  constructor(el) {
    this.el = el;
    this.look = resolve(clean());
    const r = (this.r = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' }));
    r.toneMapping = THREE.NeutralToneMapping;
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFSoftShadowMap;
    r.shadowMap.autoUpdate = false;
    el.prepend(r.domElement);
    this.s = new THREE.Scene();
    this.cam = new THREE.PerspectiveCamera(26, 1, 0.05, 40);
    const c = (this.c = new OrbitControls(this.cam, r.domElement));
    c.enableDamping = true;
    c.minDistance = 0.45;
    c.maxDistance = 9;
    c.maxPolarAngle = 1.62;
    c.zoomToCursor = false;
    // người dùng chạm vào là máy quay nghe theo ngay, bỏ mọi chuyển động tự động đang chạy
    c.addEventListener('start', () => {
      this.goal = null;
      this.zoom = 0;
    });
    // lăn chuột: cộng dồn rồi trượt tới, không nhảy từng nấc
    this.zoom = 0;
    r.domElement.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        e.stopImmediatePropagation();
        if (!c.enabled) return;
        this.goal = null;
        const k = e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? 400 : 1;
        this.zoom = Math.max(-2, Math.min(2, this.zoom + Math.max(-240, Math.min(240, e.deltaY * k)) * (e.ctrlKey ? 0.009 : 0.0016)));
        this.dirty = true;
      },
      { passive: false, capture: true },
    );
    this.s.environment = softboxes(r);
    this.key = new THREE.DirectionalLight(0xfff1dc, 2.6);
    this.key.position.set(-1.9, 3.3, 3.1);
    this.key.target.position.set(0.1, 0.3, -0.2);
    Object.assign(this.key.shadow.camera, { left: -2.6, right: 2.6, top: 2.1, bottom: -1.9, near: 0.5, far: 9 });
    this.key.castShadow = true;
    this.key.shadow.mapSize.set(2048, 2048);
    this.key.shadow.bias = -0.0002;
    this.key.shadow.normalBias = 0.006;
    this.key.shadow.radius = 6;
    this.rim = new THREE.DirectionalLight(0xbfe6ff, 1.1);
    this.rim.position.set(2.6, 1.7, -2.4);
    this.s.add(this.key, this.key.target, this.rim, (this.hemi = new THREE.HemisphereLight(0xffffff, 0x9fb0b0, 0.4)));
    this.objs = new Map();
    this.links = new Map();
    this.stands = new THREE.Group();
    this.fx = new THREE.Group();
    this.s.add(this.stands, this.fx);
    this.ghost = new Map();
    this.arrows = [];
    this.ray = new THREE.Raycaster();
    this.ray.params.Line = { threshold: 0.01 };
    this.mats();
    this.room();
    this.mirror = new Mirror();
    this.post = new Finish(r, this.s, this.cam);
    this.level = LEVELS.length - 1; // chất lượng hình, tự hạ khi máy không theo kịp
    this.pace = [];
    this.lamp = 1;
    this.view('home', true);
    new ResizeObserver(() => this.size()).observe(el);
    this.size();
  }
  size() {
    const w = this.el.clientWidth || 1,
      h = this.el.clientHeight || 1;
    this.w = w;
    this.h = h;
    const pr = this.dpr(this.level);
    this.r.setPixelRatio(pr);
    this.r.setSize(w, h);
    this.post?.size(w, h, pr);
    this.mirror?.size((w * pr) / LEVELS[this.level][1], (h * pr) / LEVELS[this.level][1]);
    const I = this.inset || [0, 0, 0, 0],
      rw = Math.max(120, w - I[3] - I[1]),
      rh = Math.max(120, h - I[0] - I[2]);
    // khi so sánh, vùng trống chia đôi và mỗi nửa có khung nhìn riêng
    const hw = this.half ? Math.max(100, rw / 2) : rw;
    this.vw = this.half ? I[3] + hw : w;
    this.reg = [hw, rh, I[3], I[0]];
    this.cam.aspect = hw / rh;
    this.cam.setViewOffset(hw, rh, -I[3], -I[0], this.vw, h);
    this.cam.updateProjectionMatrix();
    this.dirty = true;
  }
  view(k, now) {
    const B = this.box || { c: [0, 0.45, 0], w: 0.8, h: 0.6 },
      d = Math.min(6, Math.max(B.w / this.cam.aspect, B.h) / Math.tan((this.cam.fov * Math.PI) / 360) + 0.12),
      c = B.c;
    const P = {
      home: [[c[0] + d * 0.2, c[1] + d * 0.115, d * 0.973], c],
      front: [[c[0], c[1], d], c],
      top: [
        [c[0], d * 1.05, d * 0.16],
        [c[0], 0, 0],
      ],
    }[k];
    this.goal = { p: V(P[0]), t: V(P[1]) };
    if (now) {
      this.cam.position.copy(this.goal.p);
      this.c.target.copy(this.goal.t);
      this.goal = null;
      this.c.update();
    }
  }
  glide() {
    this.view('home', true);
    this.goal = { p: this.cam.position.clone(), t: this.c.target.clone() };
    const d = this.cam.position.clone().sub(this.c.target);
    d.applyAxisAngle(UP, 0.7).multiplyScalar(1.28);
    this.lamp = this.dark ? 0 : 0.45; // đèn bật dần lên
    this.cam.position.copy(this.c.target).add(d);
    this.dirty = true;
  }
  compose(doc) {
    // chọn khung nhìn vừa với thí nghiệm
    let a = 1e9,
      b = -1e9,
      t = 0.45;
    const add = (x, y, r = 0.06) => {
      a = Math.min(a, x - r);
      b = Math.max(b, x + r);
      t = Math.max(t, y + r);
    };
    for (const o of doc.objects) {
      add(o.p[0], o.p[1] + (o.size && o.type !== 'lift' ? o.size[1] / 2 - 0.03 : 0), o.r || 0.06);
      if (o.type === 'lift') add(o.p[0], o.p[1] + o.H + 0.42, 0.16);
      if (o.type === 'ramp') {
        const f = rampFrame(o);
        add(o.p[0] + f.u[0] * o.len, f.u[1] * o.len);
      }
      if (o.type === 'ruler' && o.rot) add(o.p[0], o.p[1] + o.len, 0);
      if (o.v0 > 1) {
        const q = ((o.dirv || 0) * Math.PI) / 180,
          g = Math.max(3, doc.env.g);
        if (q > 0.05) {
          add(o.p[0] + (Math.sin(2 * q) * o.v0 ** 2) / g, 0.1, 0.2);
          add(o.p[0], o.p[1] + (o.v0 * Math.sin(q)) ** 2 / 2 / g);
        }
      }
      if (doc.links.length && isBody(o)) add(-o.p[0] * 0.8 + (a + b) * 0.4, o.p[1]);
    }
    if (a > b) {
      a = -0.7;
      b = 0.7;
      t = 1.15;
    }
    a = Math.max(-1.6, a);
    b = Math.min(1.6, b);
    t = Math.min(2.35, t);
    const lo = -0.11;
    this.box = { c: [(a + b) / 2, (t * 1.1 + lo) / 2, 0], w: Math.max(0.5, ((b - a) / 2) * 1.16), h: (t * 1.1 - lo) / 2 };
    this.view('home', true);
    this.focus();
  }
  focus() {
    // rọi đèn vào chỗ có thí nghiệm
    const B = this.box,
      w = Math.max(B.w, B.h);
    this.U.pool.value.set(B.c[0], 0, 0.55 + w * 0.95, this.dark ? 0.16 : 0.72);
    this.wall.material.uniforms.d.value.set(B.c[0] * 0.06, 0.05, -1);
  }
  mats() {
    const M = (o) => new THREE.MeshPhysicalMaterial(o);
    const w1 = tex(wood('#a9713f', '#3a1d0c', 240), [1, 1]);
    this.m = {
      steel: M({ color: 0xe4e7ea, metalness: 1, roughness: 0.09 }),
      brass: M({ color: 0xd8a04a, metalness: 1, roughness: 0.2 }),
      rubber: M({ color: RED, roughness: 0.55, clearcoat: 0.25 }),
      wood: M({ map: w1, roughness: 0.5, clearcoat: 0.45, clearcoatRoughness: 0.25 }),
      foam: M({ color: 0xffffff, roughness: 0.95 }),
      iron: M({ color: GRAPHITE, roughness: 0.36, metalness: 0.75, clearcoat: 0.35, clearcoatRoughness: 0.3 }),
      dark: M({ color: 0x15181a, roughness: 0.5 }),
      rope: M({ color: 0x2b3438, roughness: 0.8 }),
      spring: M({ color: 0xc9ced6, metalness: 1, roughness: 0.25 }),
      alu: M({ color: 0xc9ccd4, metalness: 0.9, roughness: 0.38 }),
      c0: M({ color: 0x0f5f78, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.06 }),
      c1: M({ color: 0xc43a1c, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.06 }),
      c2: M({ color: 0xe9e1cf, roughness: 0.4, clearcoat: 0.7, clearcoatRoughness: 0.12 }),
      hit: new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }),
      ghost: new THREE.MeshBasicMaterial({ color: 0x2f8fa3, transparent: true, opacity: 0.26, depthWrite: false }),
    };
  }
  room() {
    this.wall = backdrop();
    // sàn tan dần vào phông nền
    const fade = tex(
      canvas(256, 256, (g) => {
        const q = g.createRadialGradient(128, 128, 10, 128, 128, 126);
        q.addColorStop(0, '#fff');
        q.addColorStop(1, '#000');
        g.fillStyle = q;
        g.fillRect(0, 0, 256, 256);
      }),
    );
    this.floorM = new THREE.MeshStandardMaterial({
      roughness: 0.9,
      transparent: true,
      alphaMap: fade,
      envMapIntensity: 0.2,
      depthWrite: false,
    });
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(11, 8), this.floorM);
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, BENCH.floor, 0);
    floor.receiveShadow = true;
    floor.renderOrder = -5;
    this.slabM = slab();
    this.U = this.slabM.userData.U;
    const top = new THREE.Mesh(new RoundedBoxGeometry(BENCH.x * 2, BENCH.t, BENCH.z * 2, 4, 0.006), this.slabM);
    top.position.y = -BENCH.t / 2;
    top.castShadow = top.receiveShadow = true;
    // thước chia cm in trên cạnh bàn
    const W = 4096,
      px = W / 320,
      edge = tex(
        canvas(W, 64, (g, w, h) => {
          g.clearRect(0, 0, w, h);
          g.fillStyle = '#fff';
          g.font = '500 23px "Archivo Variable",Archivo,"Be Vietnam Pro",sans-serif';
          g.textAlign = 'center';
          for (let i = 1; i < 320; i++) {
            const big = i % 10 === 0;
            g.fillRect(i * px - 1, 0, 2, big ? 26 : i % 5 ? 9 : 16);
            if (big) g.fillText(String(i - 160), i * px, 54);
          }
        }),
      );
    const strip = new THREE.Mesh(
      new THREE.PlaneGeometry(BENCH.x * 2, BENCH.t),
      (this.edgeM = new THREE.MeshBasicMaterial({ map: edge, transparent: true })),
    );
    strip.position.set(0, -BENCH.t / 2, BENCH.z + 0.0012);
    this.strip = strip;
    this.bench = top;
    this.under = [top, strip, floor];
    this.s.add(this.wall, floor, top, strip);
    for (const x of [-1.42, 1.42])
      for (const z of [-0.46, 0.46]) {
        const l = new THREE.Mesh(new RoundedBoxGeometry(0.034, 0.87, 0.034, 3, 0.004), this.m.iron);
        l.position.set(x, -0.485, z);
        l.castShadow = true;
        this.under.push(l);
        this.s.add(l);
      }
    const rail = new THREE.Mesh(new THREE.BoxGeometry(2.84, 0.03, 0.02), this.m.iron);
    rail.position.set(0, -0.1, 0.46);
    this.under.push(rail);
    this.s.add(rail, (this.dust = dust()));
  }
  theme(dark) {
    const q = this.look;
    this.dark = dark;
    this.vm = {};
    this.lt = {};
    for (const a of this.arrows) a.kind = null;
    this.hang();
    this.slabM.color.copy(q.s);
    this.slabM.roughness = 0.56;
    this.slabM.specularIntensity = dark ? 0.45 : 0.7;
    this.slabM.envMapIntensity = dark ? 0.3 : 0.5;
    this.floorM.color.copy(q.f).multiplyScalar(Math.min(1.2, 0.3 + 0.7 * q.wall));
    this.edgeM.color.set(dark ? '#c9a262' : '#4a5a5c');
    this.key.intensity = (dark ? 4.2 : 2.4) * q.key;
    this.key.color.set(0xfff1dc).lerp(tone.set(q.tone > 0 ? 0xffb060 : 0x9cc8ff), Math.abs(q.tone) / 100);
    this.key.position.set(-1.9, 3.3, 3.1).applyAxisAngle(UP, (q.ang * Math.PI) / 180);
    this.rim.intensity = (dark ? 3 : 0.6) * Math.min(1.5, q.amb);
    this.hemi.intensity = (dark ? 0.35 : 0.8) * q.amb;
    this.s.environmentIntensity = (dark ? 1.05 : 0.9) * q.amb;
    this.dust.visible = dark && !this.isBare;
    this.refl = (dark ? 0.62 : 0.3) * q.refl;
    if (this.post) this.post.bloom.strength = (dark ? 0.32 : 0.05) * q.glow;
    this.m.rope.color.set(dark ? 0xe9e2d2 : 0x2b3438);
    this.m.ghost.color.set(dark ? 0x6fd0dd : 0x1f7f94);
    this.m.ghost.opacity = dark ? 0.2 : 0.24;
    for (const e of this.ghost.values()) e.line.theme(dark);
    if (this.box) this.focus();
    this.dirty = true;
  }
  /* ---------- dựng vật ---------- */
  mesh(g, m, shadow = true) {
    const x = new THREE.Mesh(g, m);
    x.castShadow = shadow;
    x.receiveShadow = shadow;
    return x;
  }
  rod(a, b, r, m) {
    const x = this.mesh(new THREE.CylinderGeometry(r, r, 1, 16), m);
    this.span(x, a, b);
    return x;
  }
  span(x, a, b) {
    const d = tmp.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]),
      L = d.length() || 1e-6;
    x.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
    x.quaternion.setFromUnitVectors(UP, d.divideScalar(L));
    x.scale.y = L;
  }
  build(o) {
    const g = new THREE.Group(),
      m = this.m;
    if (o.type === 'ball') {
      g.add(this.mesh(new THREE.SphereGeometry(o.r, 48, 32), m[o.mat] || m.steel));
      const s = this.mesh(new THREE.TorusGeometry(o.r * 1.002, Math.max(0.0007, o.r * 0.03), 8, 48), m.dark, false);
      s.rotation.x = Math.PI / 2;
      g.add(s);
    } else if (o.look === 'person') this.person(g, o.size);
    else if (o.type === 'block')
      g.add(
        this.mesh(
          new RoundedBoxGeometry(...o.size, 4, Math.min(...o.size) * 0.07),
          o.color != null ? m['c' + o.color] : m[o.mat] || m.wood,
        ),
      );
    else if (o.type === 'cart') {
      const [w, h, d] = o.size,
        b = this.mesh(new RoundedBoxGeometry(w * 0.97, h * 0.5, d * 0.9, 4, h * 0.1), m['c' + (o.color || 0)]);
      b.position.y = h * 0.05;
      g.add(b);
      const t = this.mesh(new RoundedBoxGeometry(w * 0.5, h * 0.22, d * 0.6, 3, h * 0.05), m.alu);
      t.position.y = h * 0.39;
      g.add(t);
      for (const x of [-0.32, 0.32])
        for (const z of [-0.42, 0.42]) {
          const k = this.mesh(new THREE.CylinderGeometry(h * 0.24, h * 0.24, d * 0.1, 24), m.dark);
          k.rotation.x = Math.PI / 2;
          k.position.set(w * x, -h * 0.26, d * z);
          g.add(k);
        }
      for (const s of [-1, 1]) {
        const k = this.mesh(new THREE.CylinderGeometry(h * 0.14, h * 0.14, w * 0.03, 20), m.steel);
        k.rotation.z = Math.PI / 2;
        k.position.set(s * w * 0.485, h * 0.05, 0);
        g.add(k);
      }
    } else if (o.type === 'hook') {
      const t = this.mesh(new THREE.TorusGeometry(0.011, 0.003, 10, 24), m.brass);
      t.position.y = -0.002;
      g.add(t);
      const h = this.mesh(new THREE.SphereGeometry(0.045, 8, 8), m.hit, false);
      g.add(h);
    } else if (o.type === 'pulley') {
      const w = new THREE.Group(),
        pts = [
          [0.35, -0.009],
          [0.96, -0.009],
          [1.06, -0.012],
          [1.06, -0.008],
          [0.97, 0],
          [1.06, 0.008],
          [1.06, 0.012],
          [0.96, 0.009],
          [0.35, 0.009],
        ].map(([r, y]) => new THREE.Vector2(r * o.r, y));
      const d = this.mesh(new THREE.LatheGeometry(pts, 64), m.alu);
      d.rotation.x = Math.PI / 2;
      w.add(d);
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2,
          s = this.rod([0, 0, 0], [Math.cos(a) * o.r * 0.8, Math.sin(a) * o.r * 0.8, 0], 0.005, m.brass);
        w.add(s);
      }
      const c = this.mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.05, 24), m.brass);
      c.rotation.x = Math.PI / 2;
      g.add(w, c);
      g.userData.wheel = w;
    } else if (o.type === 'ramp') {
      const L = o.len,
        b = this.mesh(new RoundedBoxGeometry(L, RAMP_T, o.width, 3, 0.004), m.wood);
      g.add(b);
      for (const z of [-1, 1]) {
        const r = this.mesh(new THREE.BoxGeometry(L, 0.006, 0.005), m.alu);
        r.position.set(0, RAMP_T / 2 + 0.001, z * (o.width / 2 - 0.004));
        g.add(r);
      }
    } else if (o.type === 'wall') g.add(this.mesh(new RoundedBoxGeometry(...o.size, 3, 0.006), m.iron));
    else if (o.type === 'gate') {
      for (const z of [-1, 1]) {
        const a = this.mesh(new RoundedBoxGeometry(0.026, 0.125, 0.018, 3, 0.004), m.dark);
        a.position.set(0, -0.012, z * 0.087);
        const e = this.mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.004, 16), m.rubber, false);
        e.rotation.x = Math.PI / 2;
        e.position.set(0, 0, z * 0.077);
        g.add(a, e);
      }
      const b = this.mesh(new RoundedBoxGeometry(0.026, 0.018, 0.19, 3, 0.004), m.dark);
      b.position.y = -0.07;
      g.add(b);
      const beam = this.mesh(new THREE.CylinderGeometry(0.0014, 0.0014, 0.152, 8), new THREE.MeshBasicMaterial({ color: 0xff2448 }), false);
      beam.rotation.x = Math.PI / 2;
      g.add(beam);
      g.userData.beam = beam;
      const h = this.mesh(new THREE.BoxGeometry(0.05, 0.16, 0.2), m.hit, false);
      h.position.y = -0.01;
      g.add(h);
    } else if (o.type === 'ruler') {
      const n = Math.round(o.len * 100),
        t = tex(
          canvas(Math.min(4096, n * 24), 72, (c, w, h) => {
            const k = w / n;
            c.fillStyle = '#ffd95e';
            c.fillRect(0, 0, w, h);
            c.fillStyle = '#2a1d63';
            c.font = `600 ${Math.min(34, k * 1.45)}px "Be Vietnam Pro",sans-serif`;
            for (let i = 0; i <= n; i++) {
              const b = i % 10 === 0;
              c.fillRect(i * k - 1.6, 0, 3.2, b ? 36 : i % 5 ? 14 : 24);
              if (b && i && i < n) {
                c.textAlign = 'center';
                c.fillText(i, i * k, 60);
              }
            }
          }),
        );
      const face = new THREE.MeshStandardMaterial({ map: t, roughness: 0.5 }),
        sd = new THREE.MeshStandardMaterial({ color: 0xe0b52e, roughness: 0.5 }),
        flat = !(o.rot || 0);
      const b = this.mesh(
        new THREE.BoxGeometry(o.len, flat ? 0.004 : 0.035, flat ? 0.035 : 0.004),
        flat ? [sd, sd, face, sd, sd, sd] : [sd, sd, sd, sd, face, sd],
      );
      b.position.x = 0;
      g.add(b);
    }
    if (o.type === 'lift') {
      const [w, , d] = o.size,
        h = 0.34,
        P = this.mesh(new RoundedBoxGeometry(w, 0.02, d, 3, 0.004), m.iron);
      P.position.y = -0.01;
      g.add(P);
      const T = P.clone();
      T.position.y = h;
      g.add(T);
      for (const x of [-1, 1]) {
        g.add(
          this.rod([x * (w / 2 - 0.008), 0, -d / 2 + 0.01], [x * (w / 2 - 0.008), h, -d / 2 + 0.01], 0.005, m.brass),
          this.rod([x * (w / 2 - 0.008), 0, d / 2 - 0.01], [x * (w / 2 - 0.008), h, d / 2 - 0.01], 0.005, m.brass),
        );
      }
      const gl = this.mesh(
        new THREE.PlaneGeometry(w - 0.02, h),
        new THREE.MeshBasicMaterial({ color: 0x8f7af0, transparent: true, opacity: 0.16, depthWrite: false }),
        false,
      );
      gl.position.set(0, h / 2, -d / 2 + 0.01);
      g.add(gl);
    }
    if (o.tag && o.size) {
      const s = Math.min(o.size[0], o.size[1]) * 0.62,
        t = new THREE.Mesh(
          new THREE.PlaneGeometry(s * 1.6, s * 0.8),
          new THREE.MeshBasicMaterial({
            transparent: true,
            toneMapped: false,
            map: tex(
              canvas(256, 128, (c) => {
                c.font = '600 92px "Be Vietnam Pro",sans-serif';
                c.textAlign = 'center';
                c.textBaseline = 'middle';
                c.fillStyle = o.color === 2 || o.color == null ? '#241858' : '#fff';
                c.fillText(o.tag, 128, 68);
              }),
            ),
          }),
        );
      t.position.set(-o.size[0] * 0.22, o.size[1] * 0.2, o.size[2] / 2 + 0.001);
      t.scale.setScalar(0.8);
      g.add(t);
    }
    g.userData.id = o.id;
    g.traverse((x) => (x.userData.id = o.id));
    return g;
  }
  person(g, [w, h, d]) {
    // hình nhân gỗ khớp, kiểu tượng tập vẽ
    const m = this.m,
      r = h * 0.115,
      A = (geo, x, y, mt = m.wood) => {
        const q = this.mesh(geo, mt);
        q.position.set(x, y, 0);
        g.add(q);
        return q;
      },
      cap = (r, l) => new THREE.CapsuleGeometry(r, l, 8, 20);
    A(new THREE.SphereGeometry(r, 32, 24), 0, h / 2 - r);
    A(cap(h * 0.1, h * 0.2), 0, h * 0.1, m.c0).scale.z = 0.75;
    for (const s of [-1, 1]) {
      A(cap(h * 0.042, h * 0.27), s * h * 0.06, -h * 0.285);
      A(cap(h * 0.032, h * 0.24), s * h * 0.155, h * 0.06).rotation.z = s * 0.12;
      const f = A(new RoundedBoxGeometry(h * 0.09, h * 0.035, h * 0.15, 3, h * 0.012), s * h * 0.06, -h / 2 + h * 0.018, m.dark);
      f.position.z = h * 0.025;
    }
    const b = this.mesh(new THREE.BoxGeometry(w, h, d), m.hit, false);
    g.add(b);
  }
  sig(o) {
    return JSON.stringify([o.type, o.tag, o.look, o.r, o.size, o.mat, o.color, o.len, o.width, o.type === 'ruler' && !!o.rot]);
  }
  free(g) {
    this.s.remove(g);
    g.traverse((x) => {
      x.geometry?.dispose();
    });
  }
  sync(doc) {
    // khớp cảnh 3D với tài liệu
    const seen = new Set();
    for (const o of doc.objects) {
      seen.add(o.id);
      let e = this.objs.get(o.id);
      const s = this.sig(o);
      if (!e || e.s !== s) {
        if (e) this.free(e.g);
        e = { g: this.build(o), s };
        this.objs.set(o.id, e);
        this.s.add(e.g);
      }
      e.o = o;
      this.pose(e, o);
    }
    for (const [k, e] of this.objs)
      if (!seen.has(k)) {
        this.free(e.g);
        this.objs.delete(k);
      }
    seen.clear();
    for (const l of doc.links) {
      seen.add(l.id);
      let e = this.links.get(l.id);
      const s = l.type + (l.via || '') + (l.type === 'spring' ? Math.round(l.len * 50) : '');
      if (!e || e.s !== s) {
        if (e) this.free(e.g);
        e = { g: this.linkMesh(l), s };
        this.links.set(l.id, e);
        this.s.add(e.g);
      }
      e.l = l;
    }
    for (const [k, e] of this.links)
      if (!seen.has(k)) {
        this.free(e.g);
        this.links.delete(k);
      }
    this.stand(doc);
    this.doc = doc;
    this.place((id) => this.objs.get(id)?.g.position.toArray());
    this.dirty = true;
  }
  pose(e, o) {
    const g = e.g;
    if (o.type === 'ramp') {
      const f = rampFrame(o);
      g.position.set(...f.c);
      g.rotation.set(0, 0, f.rotZ);
    } else if (o.type === 'ruler') {
      const a = ((o.rot || 0) * Math.PI) / 180;
      g.position.set(o.p[0] + (o.rot ? (Math.cos(a) * o.len) / 2 : 0), o.p[1] + (Math.sin(a) * o.len) / 2, o.p[2]);
      g.rotation.set(0, 0, a);
    } else {
      g.position.set(...o.p);
      g.rotation.set(0, 0, ((o.rot || 0) * Math.PI) / 180);
    }
  }
  linkMesh(l) {
    const g = new THREE.Group(),
      m = this.m;
    const cyl = (r, mt, sh = true) => {
      const x = this.mesh(new THREE.CylinderGeometry(r, r, 1, 10), mt, sh);
      g.add(x);
      return x;
    };
    if (l.type === 'spring') {
      const n = Math.max(8, Math.round(l.len * 45)),
        pts = [];
      for (let i = 0; i <= n * 16; i++) {
        const t = i / (n * 16),
          a = t * n * 2 * Math.PI,
          e = Math.min(1, Math.min(t, 1 - t) * 14);
        pts.push(new THREE.Vector3(Math.cos(a) * 0.017 * e, t - 0.5, Math.sin(a) * 0.017 * e));
      }
      const x = this.mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), n * 16, 0.0021, 6), m.spring);
      g.add(x);
      g.userData.seg = [x];
      g.userData.hit = [cyl(0.03, m.hit, false)];
    } else {
      const r = l.type === 'rod' ? 0.004 : 0.0019,
        mt = l.type === 'rod' ? m.brass : m.rope;
      g.userData.seg = [cyl(r, mt)];
      g.userData.hit = [cyl(0.018, m.hit, false)];
      if (l.via) {
        g.userData.seg.push(cyl(r, mt));
        g.userData.hit.push(cyl(0.018, m.hit, false));
        const n = 24;
        g.userData.arc = Array.from({ length: n }, () => cyl(r, mt, false));
      }
    }
    g.traverse((x) => (x.userData.id = l.id));
    return g;
  }
  stand(doc) {
    // gom các điểm treo gần nhau vào chung một giá
    const key = JSON.stringify(
      doc.objects
        .filter((o) => ['hook', 'pulley', 'gate', 'ramp', 'ruler', 'lift'].includes(o.type))
        .map((o) => [o.type, o.H, o.p, o.r, o.angle, o.len, o.dir, o.rot]),
    );
    if (key === this.sk) return;
    this.sk = key;
    this.stands.traverse((x) => x.geometry?.dispose());
    this.stands.clear();
    const m = this.m,
      S = this.stands,
      add = (...x) => S.add(...x);
    const pole = (x, z, y0, y1, r = 0.008) => add(this.rod([x, y0, z], [x, y1, z], r, m.steel));
    const base = (x, z, w = 0.26, d = 0.17) => {
      const b = this.mesh(new RoundedBoxGeometry(w, 0.022, d, 3, 0.008), m.iron);
      b.position.set(x, 0.011, z);
      add(b);
    };
    const clamp = (x, y, z) => {
      const b = this.mesh(new RoundedBoxGeometry(0.032, 0.032, 0.032, 3, 0.005), m.brass);
      b.position.set(x, y, z);
      add(b);
    };
    const hs = doc.objects
        .filter((o) => o.type === 'hook' || o.type === 'pulley')
        .slice()
        .sort((a, b) => a.p[2] - b.p[2] || a.p[1] - b.p[1] || a.p[0] - b.p[0]),
      G = [];
    for (const h of hs) {
      const g = G.at(-1),
        q = g?.at(-1);
      if (q && Math.abs(q.p[1] - h.p[1]) < 0.004 && Math.abs(q.p[2] - h.p[2]) < 0.004 && Math.abs(q.p[0] - h.p[0]) < 0.3) g.push(h);
      else G.push([h]);
    }
    const at = {};
    for (const g of G) {
      const y = g[0].p[1],
        z = g[0].p[2],
        x0 = g[0].p[0],
        x1 = g.at(-1).p[0];
      let x = Math.max(-1.45, Math.min(1.45, (x0 + x1) / 2));
      const zb = Math.min(z - 0.1, Math.max(-0.42, z - 0.36)),
        k = Math.round(x * 20) + ':' + Math.round(zb * 20);
      if (y > 0.06) {
        if (!at[k]) {
          base(x, zb);
          at[k] = 1;
        }
        pole(x, zb, 0.01, y + 0.07);
        clamp(x, y + (g[0].type === 'hook' ? 0.013 : 0), zb);
      }
      const yb = y + (g[0].type === 'hook' ? 0.013 : 0);
      add(this.rod([x, yb, zb - 0.03], [x, yb, z + (g[0].type === 'hook' ? 0.015 : -0.02)], 0.0055, m.steel));
      if (x1 - x0 > 0.01 || Math.abs(x - x0) > 0.01)
        add(this.rod([Math.min(x0, x) - 0.02, yb, z], [Math.max(x1, x) + 0.02, yb, z], 0.005, m.steel));
    }
    for (const o of doc.objects) {
      if (o.type === 'gate') {
        const a = ((o.rot || 0) * Math.PI) / 180,
          x = o.p[0] + Math.sin(a) * 0.07,
          y = o.p[1] - Math.cos(a) * 0.07;
        if (y > 0.03) {
          pole(x, o.p[2] - 0.1, 0.005, y + 0.02, 0.005);
          const b = this.mesh(new THREE.CylinderGeometry(0.035, 0.038, 0.014, 32), m.iron);
          b.position.set(x, 0.007, o.p[2] - 0.1);
          add(b);
          add(this.rod([x, y, o.p[2] - 0.1], [x, y, o.p[2] - 0.06], 0.005, m.steel));
        }
      }
      if (o.type === 'ramp') {
        const f = rampFrame(o),
          s = o.len * 0.88,
          x = o.p[0] + f.u[0] * s - f.n[0] * RAMP_T,
          y = o.p[1] + f.u[1] * s - f.n[1] * RAMP_T;
        if (y > 0.03) {
          for (const z of [-1, 1]) pole(x, o.p[2] + z * (o.width / 2 + 0.02), 0.01, y + 0.05, 0.007);
          add(this.rod([x, y - 0.004, o.p[2] - o.width / 2 - 0.045], [x, y - 0.004, o.p[2] + o.width / 2 + 0.045], 0.006, m.brass));
          base(x, o.p[2], 0.15, o.width + 0.11);
        }
      }
      if (o.type === 'lift') {
        const y = o.p[1] + o.H + 0.42,
          w = o.size[0] / 2 + 0.014,
          z = o.p[2] - 0.05;
        for (const s of [-1, 1]) add(this.rod([o.p[0] + s * w, 0, z], [o.p[0] + s * w, y, z], 0.007, m.steel));
        add(this.rod([o.p[0] - w - 0.02, y, z], [o.p[0] + w + 0.02, y, z], 0.011, m.iron));
        base(o.p[0], z, 0.36, 0.2);
      }
      if (o.type === 'ruler' && o.rot) {
        const b = this.mesh(new RoundedBoxGeometry(0.1, 0.02, 0.08, 3, 0.006), m.iron);
        b.position.set(o.p[0], 0.01, o.p[2] - 0.02);
        if (o.p[1] < 0.05) add(b);
        else {
          pole(o.p[0], o.p[2] - 0.012, 0, o.p[1] + 0.05, 0.005);
          add(b);
        }
      }
    }
  }
  place(pos) {
    // cập nhật dây, thanh, lò xo theo vị trí hiện tại
    for (const { g, l } of this.links.values()) {
      const a = pos(l.a),
        b = pos(l.b),
        u = g.userData;
      if (!a || !b) {
        g.visible = false;
        continue;
      }
      g.visible = true;
      if (l.via) {
        const v = this.objs.get(l.via)?.o;
        if (!v) {
          g.visible = false;
          continue;
        }
        const fl = a[0] > b[0],
          P = fl ? pulleyPath(v, b, a) : pulleyPath(v, a, b),
          A = fl ? b : a,
          B = fl ? a : b;
        this.span(u.seg[0], A, P.A.T);
        this.span(u.seg[1], B, P.B.T);
        this.span(u.hit[0], A, P.A.T);
        this.span(u.hit[1], B, P.B.T);
        u.arc.forEach((s, i) => {
          const p = (k) => {
            const t = P.A.t - (P.arc * k) / u.arc.length;
            return [v.p[0] + v.r * Math.cos(t), v.p[1] + v.r * Math.sin(t), v.p[2]];
          };
          this.span(s, p(i), p(i + 1));
        });
        const wh = this.objs.get(l.via).g.userData.wheel;
        if (wh) wh.rotation.z = ((-(fl ? P.B.L : P.A.L) * (fl ? -1 : 1)) / v.r) * (fl ? 1 : -1) * -1;
      } else if (l.type === 'string') {
        // dây chùng thì võng xuống
        const d = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
        if (d < l.len * 0.985) {
          if (!u.sag) {
            u.sag = Array.from({ length: 14 }, () => {
              const x = this.mesh(new THREE.CylinderGeometry(0.0019, 0.0019, 1, 8), this.m.rope);
              g.add(x);
              return x;
            });
          }
          u.seg[0].visible = false;
          const s = Math.sqrt(Math.max(0, (l.len * l.len - d * d) * 0.375)) * 0.9,
            q = (k) => {
              const t = k / 14;
              return [a[0] + (b[0] - a[0]) * t, Math.max(0.002, a[1] + (b[1] - a[1]) * t - 4 * s * t * (1 - t)), a[2] + (b[2] - a[2]) * t];
            };
          u.sag.forEach((x, i) => {
            x.visible = true;
            this.span(x, q(i), q(i + 1));
          });
        } else {
          u.seg[0].visible = true;
          u.sag?.forEach((x) => (x.visible = false));
          this.span(u.seg[0], a, b);
        }
        this.span(u.hit[0], a, b);
      } else {
        this.span(u.seg[0], a, b);
        this.span(u.hit[0], a, b);
      }
    }
  }
  /* ---------- khung hình mô phỏng ---------- */
  frame(rec, t, opt) {
    const bs = rec.w.bodies,
      fr = rec.frames,
      u = Math.min(t * 120, fr.length - 1),
      i = Math.floor(u),
      k = u - i,
      A = fr[i],
      B = fr[Math.min(i + 1, fr.length - 1)],
      P = {};
    bs.forEach((b, n) => {
      const o = n * F.size,
        g = this.objs.get(b.id)?.g;
      if (!g) return;
      const L = (j) => A[o + j] + (B[o + j] - A[o + j]) * k;
      g.position.set(L(0), L(1), L(2));
      g.quaternion.set(A[o + 3], A[o + 4], A[o + 5], A[o + 6]).slerp(tq.set(B[o + 3], B[o + 4], B[o + 5], B[o + 6]), k);
      P[b.id] = [L(0), L(1), L(2)];
    });
    for (const e of this.objs.values())
      if (e.o.type === 'lift') {
        e.g.position.y = liftAt(e.o, t).y;
        this.rope(e);
      }
    this.now = t;
    this.place((id) => P[id] || this.objs.get(id)?.o.p);
    this.vectors(rec, A, B, k, opt.vec, P);
    this.traces(rec, i, opt);
    this.dirty = true;
    return P;
  }
  rope(e) {
    const o = e.o,
      g = e.g;
    if (!g.userData.cable) {
      g.userData.cable = this.mesh(new THREE.CylinderGeometry(0.003, 0.003, 1, 8), this.m.dark);
      g.add(g.userData.cable);
    }
    this.span(g.userData.cable, [0, 0.34, -0.05], [0, o.p[1] + o.H + 0.42 - g.position.y, -0.05]);
  }
  vectors(rec, A, B, k, on, P) {
    let n = 0;
    const mg = Math.max(
        0.05,
        ...rec.w.bodies.map((b) => Math.max(b.m * Math.max(rec.w.g, 1), b.o ? Math.max(b.o.F || 0, b.o.Ft ? b.o.F0 || 0 : 0) : 0)),
      ),
      kf = (this.ks || 0.2) / mg;
    const show = (p, d, kind, L) => {
      if (L < 0.012) return;
      L = Math.min(L, 0.65);
      let a = this.arrows[n++];
      if (!a) {
        a = new THREE.Group();
        a.s = new THREE.Mesh(new THREE.CylinderGeometry(0.0042, 0.0042, 1, 12));
        a.h = new THREE.Mesh(new THREE.ConeGeometry(0.0125, 0.034, 20));
        a.add(a.s, a.h);
        a.s.renderOrder = a.h.renderOrder = 6;
        a.l = new THREE.Sprite(new THREE.SpriteMaterial({ depthTest: false, toneMapped: false }));
        a.l.renderOrder = 7;
        a.l.scale.set(0.13 * (this.ls || 1), 0.065 * (this.ls || 1), 1);
        a.add(a.l);
        this.fx.add(a);
        this.arrows.push(a);
        a.renderOrder = 5;
      }
      if (a.kind !== kind) {
        a.kind = kind;
        const m = ((this.vm ||= {})[kind] ||= new THREE.MeshBasicMaterial({
          color: vcol(kind, this.dark),
          toneMapped: false,
          depthTest: false,
          depthWrite: false,
          transparent: true,
        }));
        a.s.material = a.h.material = m;
        a.l.material.map = (this.lt ||= {})[kind] ||= tex(
          canvas(128, 64, (g) => {
            g.font = 'italic 700 42px "Be Vietnam Pro",serif';
            g.textAlign = 'center';
            g.textBaseline = 'middle';
            g.lineWidth = 9;
            g.strokeStyle = this.dark ? '#0b1417' : '#f6f7f4';
            g.strokeText(VEC[kind][0], 64, 34);
            g.fillStyle = vcol(kind, this.dark);
            g.fillText(VEC[kind][0], 64, 34);
          }),
        );
        a.l.material.needsUpdate = true;
      }
      a.visible = true;
      a.position.set(...p);
      a.quaternion.setFromUnitVectors(UP, tmp.set(...d));
      const s = Math.max(0.001, L - 0.03);
      a.s.scale.y = s;
      a.s.position.y = s / 2;
      a.h.position.y = L - 0.017;
      a.l.position.set(0, L + 0.03 * (this.ls || 1), 0);
      if (this.ks && Math.abs(d[1]) < 0.3)
        a.l.position.set(0, L * 0.55, 0).add(new THREE.Vector3(0, 0.034 * this.ls, 0).applyQuaternion(tq.copy(a.quaternion).invert()));
    };
    if (on.length)
      rec.w.bodies.forEach((b, j) => {
        const o = j * F.size,
          p = P[b.id];
        if (!p) return;
        const g = (i) => [0, 1, 2].map((z) => A[o + i + z] + (B[o + i + z] - A[o + i + z]) * k),
          half = b.r || b.he[1];
        const put = (v, kind, sc, at = p) => {
          const L = Math.hypot(...v);
          if (L > 1e-6)
            show(
              at,
              v.map((x) => x / L),
              kind,
              L * sc,
            );
        };
        const front = [p[0] + (this.off?.[b.id] || 0), p[1], p[2] + (b.r || b.he[2]) + 0.004],
          edge = (v) => {
            const L = Math.hypot(...v),
              q =
                this.ks && b.he && L > 1e-6
                  ? Math.min(b.he[0] / Math.max(1e-6, Math.abs(v[0] / L)), b.he[1] / Math.max(1e-6, Math.abs(v[1] / L)))
                  : 0;
            return q ? [front[0] + (v[0] / L) * q, front[1] + (v[1] / L) * q, front[2] - b.he[2]] : front;
          };
        if (on.includes('P')) put([0, -b.m * rec.w.g, 0], 'P', kf, front);
        if (on.includes('N')) put(g(F.N), 'N', kf, front);
        if (on.includes('f')) put(g(F.f), 'f', kf, [front[0], front[1] - half * 0.6, front[2]]);
        if (on.includes('K') && b.o) {
          const q = pullAt(b.o, this.now),
            d = ((b.o.Fd || 0) * Math.PI) / 180,
            K = [q * Math.cos(d), q * Math.sin(d), 0];
          put(K, 'K', kf, this.push ? [front[0] - b.he[0] - q * kf, front[1] + b.he[1] * 0.55, front[2] - b.he[2]] : edge(K));
        }
        if (on.includes('T')) put(g(F.T), 'T', kf, edge(g(F.T)));
        if (on.includes('D')) {
          const d = g(F.D),
            L = Math.hypot(...d);
          if (rec.dmax === undefined || rec.dn !== rec.frames.length) {
            let m = rec.dmax || 0;
            for (let q = rec.dn || 0; q < rec.frames.length; q++)
              for (let z = 0; z < rec.w.bodies.length; z++) {
                const k = z * F.size + F.D,
                  f = rec.frames[q];
                m = Math.max(m, Math.hypot(f[k], f[k + 1], f[k + 2]));
              }
            rec.dmax = m;
            rec.dn = rec.frames.length;
          }
          if (L > 1e-9) put(d, 'D', 0.16 / rec.dmax, front);
        }
        if (on.includes('F'))
          put(
            g(F.a).map((x) => x * b.m),
            'F',
            kf,
            front,
          );
        if (on.includes('v')) put(g(F.v), 'v', 0.14, front);
      });
    for (; n < this.arrows.length; n++) this.arrows[n].visible = false;
  }
  traces(rec, i, { strobe, trail, comet, every = 12 }) {
    if (this.rec !== rec) {
      this.rec = rec;
      for (const e of this.ghost.values()) {
        this.fx.remove(e.inst, e.line.m);
        e.inst.dispose();
        e.line.dispose();
      }
      this.ghost.clear();
    }
    rec.w.bodies.forEach((b, j) => {
      const src = this.objs.get(b.id);
      if (!src) return;
      let e = this.ghost.get(b.id);
      const o = j * F.size;
      if (!e) {
        const geo = b.r ? new THREE.SphereGeometry(b.r * 0.98, 24, 16) : new THREE.BoxGeometry(...b.he.map((v) => v * 1.94));
        e = {
          inst: new THREE.InstancedMesh(geo, this.m.ghost, 90),
          line: new Streak(),
          n: -1,
        };
        e.line.theme(this.dark);
        e.inst.frustumCulled = false;
        this.ghost.set(b.id, e);
        this.fx.add(e.inst, e.line.m);
      }
      e.inst.visible = !!strobe;
      if (strobe) {
        const last = Math.floor(i / every),
          from = Math.max(0, last - 89),
          M = new THREE.Matrix4();
        let n = 0,
          pv = null;
        for (let f = from; f <= last; f++) {
          const d = rec.frames[f * every];
          if (!d) break;
          const p = [d[o], d[o + 1], d[o + 2]];
          if (pv && Math.hypot(p[0] - pv[0], p[1] - pv[1], p[2] - pv[2]) < 0.004) continue;
          pv = p;
          M.makeRotationFromQuaternion(tq.set(d[o + 3], d[o + 4], d[o + 5], d[o + 6])).setPosition(...p);
          e.inst.setMatrixAt(n++, M);
        }
        e.inst.count = n;
        e.inst.instanceMatrix.needsUpdate = true;
      }
      // vệt sáng ngắn luôn chạy theo vật, bật Vết chuyển động thì giữ cả quỹ đạo
      const on = (trail || comet) && i > 1;
      e.line.m.visible = on;
      if (on) {
        const top = this.top(rec);
        e.line.draw(
          Math.max(0, trail ? i - 2399 : i - 95),
          i,
          (f, v) => {
            const d = rec.frames[f];
            v[0] = d[o];
            v[1] = d[o + 1];
            v[2] = d[o + 2];
          },
          (f) => {
            const d = rec.frames[f],
              k = o + F.v;
            return Math.hypot(d[k], d[k + 1], d[k + 2]) / top;
          },
          !trail,
        );
        const u = e.line.m.material.uniforms;
        u.asp.value = this.w / this.h;
        u.px.value = (trail ? 5 : 8) / this.h;
        u.op.value = trail ? 1 : 0.85;
      }
    });
  }
  top(rec) {
    // tốc độ lớn nhất đã ghi, để tô màu vệt sáng
    const n = rec.w.bodies.length;
    for (let q = rec.vn || 0; q < rec.frames.length; q++)
      for (let z = 0; z < n; z++) {
        const k = z * F.size + F.v,
          f = rec.frames[q];
        rec.vm = Math.max(rec.vm || 0.05, Math.hypot(f[k], f[k + 1], f[k + 2]));
      }
    rec.vn = rec.frames.length;
    return rec.vm || 1;
  }
  effects(rec, t, doc) {
    // vòng sóng, tia lửa, biến dạng: đều là hàm của thời gian nên tua được
    this.rings ||= [];
    this.sparkG ||= (() => {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(3 * 360), 3));
      const p = new THREE.Points(
        g,
        new THREE.PointsMaterial({ color: 0xffa63d, size: 0.011, transparent: true, depthWrite: false, toneMapped: false }),
      );
      p.frustumCulled = false;
      this.fx.add(p);
      return p;
    })();
    let n = 0,
      k = 0;
    const pos = this.sparkG.geometry.attributes.position,
      mat = (id) => {
        const o = this.objs.get(id)?.o;
        return o ? o.mat || (o.type === 'cart' ? 'cart' : o.type) : id;
      };
    const L = rec.w.log;
    for (const e of this.objs.values())
      if (e.sq) {
        e.sq = 0;
        e.g.matrixAutoUpdate = true;
      }
    for (let i = L.length - 1; i >= 0; i--) {
      const e = L[i],
        u = t - e.t;
      if (u < 0) continue;
      if (u > 0.45) break;
      if (e.v > 0.12 && n < 24) {
        let r = this.rings[n];
        if (!r) {
          r = new THREE.Mesh(
            new THREE.RingGeometry(0.86, 1, 48),
            new THREE.MeshBasicMaterial({ transparent: true, side: THREE.DoubleSide, depthWrite: false, toneMapped: false }),
          );
          r.raycast = () => {};
          this.fx.add(r);
          this.rings.push(r);
        }
        n++;
        r.visible = true;
        r.position.set(e.p[0] + e.n[0] * 0.002, e.p[1] + e.n[1] * 0.002, e.p[2] + e.n[2] * 0.002);
        r.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), tmp.set(...e.n));
        const q = u / 0.45;
        r.scale.setScalar(0.012 + Math.min(0.11, 0.03 + e.v * 0.022) * (1 - (1 - q) ** 3));
        r.material.opacity = (1 - q) * Math.min(0.8, 0.25 + e.v * 0.2);
        r.material.color.set(this.dark ? 0xffc27a : RED);
      }
      const A = mat(e.a),
        B = mat(e.b),
        metal = (m) => m === 'steel' || m === 'brass' || m === 'cart';
      if (metal(A) && metal(B) && e.v > 0.5)
        for (let j = 0; j < 14 && k < 360; j++) {
          const h = Math.sin((i * 31 + j) * 12.9898) * 43758.5453,
            a = (h - Math.floor(h)) * 6.283,
            s = 0.25 + 0.6 * Math.abs(Math.sin(i + j * 7.7)),
            w = u;
          if (w > 0.3) break;
          const N = tmp.set(...e.n),
            X = new THREE.Vector3(-N.y, N.x, 0).normalize(),
            Y = new THREE.Vector3().crossVectors(N, X),
            c = Math.cos(a) * s,
            d = Math.sin(a) * s;
          pos.setXYZ(
            k++,
            e.p[0] + (X.x * c + Y.x * d) * w,
            e.p[1] + (X.y * c + Y.y * d) * w - 4.9 * w * w,
            e.p[2] + (X.z * c + Y.z * d) * w,
          );
        }
      if (u < 0.16)
        for (const id of [e.a, e.b]) {
          const g = this.objs.get(id);
          if (!g || g.sq || g.o.type !== 'ball') continue;
          const S = { rubber: 0.3, foam: 0.22 }[g.o.mat];
          if (!S) continue;
          g.sq = 1;
          const f = Math.min(S, e.v * 0.09) * Math.sin(Math.PI * Math.min(1, u / 0.16)) * Math.cos(u * 22),
            N = new THREE.Vector3(...e.n),
            s = 1 - f,
            w = 1 + f * 0.45,
            x = N.x,
            y = N.y,
            z = N.z,
            q = s - w;
          const M = new THREE.Matrix4().set(
              w + q * x * x,
              q * x * y,
              q * x * z,
              0,
              q * x * y,
              w + q * y * y,
              q * y * z,
              0,
              q * x * z,
              q * y * z,
              w + q * z * z,
              0,
              0,
              0,
              0,
              1,
            ),
            p = g.g.position;
          g.g.matrixAutoUpdate = false;
          g.g.matrix
            .makeRotationFromQuaternion(g.g.quaternion)
            .premultiply(M)
            .setPosition(p.x, p.y - (y > 0.7 ? g.o.r * f : 0), p.z);
          g.g.matrixWorldNeedsUpdate = true;
        }
    }
    for (; n < this.rings.length; n++) this.rings[n].visible = false;
    this.sparkG.geometry.setDrawRange(0, k);
    pos.needsUpdate = true;
  }
  grab(a, b) {
    if (!this.gl) {
      this.gl = this.mesh(
        new THREE.CylinderGeometry(0.0028, 0.0028, 1, 8),
        new THREE.MeshBasicMaterial({ color: RED, toneMapped: false }),
        false,
      );
      this.gl.raycast = () => {};
      this.fx.add(this.gl);
    }
    this.gl.visible = !!a;
    if (a) this.span(this.gl, a, b);
    this.dirty = true;
  }
  tapes(list, pos) {
    this.tp ||= new Map();
    const seen = new Set();
    for (const t of list) {
      const a = pos(t.a),
        b = pos(t.b);
      if (!a || !b) continue;
      seen.add(t.id);
      let m = this.tp.get(t.id);
      if (!m) {
        m = this.mesh(
          new THREE.CylinderGeometry(0.0016, 0.0016, 1, 6),
          new THREE.MeshBasicMaterial({ color: 0xe0a100, toneMapped: false, depthTest: false }),
          false,
        );
        m.renderOrder = 4;
        m.raycast = () => {};
        this.fx.add(m);
        this.tp.set(t.id, m);
      }
      this.span(m, a, b);
    }
    for (const [k, m] of this.tp)
      if (!seen.has(k)) {
        this.fx.remove(m);
        m.geometry.dispose();
        this.tp.delete(k);
      }
  }
  icon(type) {
    // ảnh 3D thật của từng dụng cụ cho khay bên trái
    const W = 168,
      H = 128,
      s = new THREE.Scene(),
      g = new THREE.Group(),
      add = (o, p = [0, 0, 0], r = 0) => {
        const m = this.build({ id: '_', p, ...o });
        m.position.set(...p);
        m.rotation.z = r;
        g.add(m);
        return m;
      };
    s.environment = this.s.environment;
    s.environmentIntensity = 0.9;
    const l = new THREE.DirectionalLight(0xffffff, 2.4);
    l.position.set(-2, 4, 4);
    s.add(l, g);
    const ln = (t, a, b) => {
      const k = this.linkMesh({ id: '_', type: t, len: 0.32 });
      this.span(k.userData.seg[0], a, b);
      for (const q of k.userData.hit) q.removeFromParent();
      if (t !== 'spring') k.userData.seg[0].scale.x = k.userData.seg[0].scale.z = t === 'rod' ? 2 : 2.4;
      g.add(k);
    };
    const B = { type: 'ball', r: 0.035, mat: 'steel' };
    ({
      ball: () => add({ ...B, r: 0.05 }),
      block: () => add({ type: 'block', size: [0.12, 0.08, 0.09], mat: 'wood' }),
      cart: () => add({ type: 'cart', size: [0.16, 0.07, 0.085], color: 0 }),
      hook: () => {
        g.add(
          this.rod([-0.03, -0.1, -0.03], [-0.03, 0.1, -0.03], 0.005, this.m.steel),
          this.rod([-0.04, 0.07, -0.03], [0.04, 0.07, 0], 0.004, this.m.steel),
        );
        add({ type: 'hook' }, [0.045, 0.058, 0]);
        const b = this.mesh(new RoundedBoxGeometry(0.11, 0.014, 0.07, 3, 0.005), this.m.iron);
        b.position.set(-0.03, -0.1, -0.03);
        g.add(b);
      },
      ramp: () => {
        add({ type: 'ramp', len: 0.26, width: 0.09, angle: 25 }, [0, 0, 0], 0.42);
        g.add(this.rod([0.07, -0.07, 0], [0.07, 0.05, 0], 0.005, this.m.steel));
      },
      pulley: () => add({ type: 'pulley', r: 0.06 }),
      wall: () => add({ type: 'wall', size: [0.035, 0.16, 0.12] }),
      lift: () => {
        add({ type: 'lift', size: [0.26, 0.02, 0.2], H: 0.3 });
        const q = new THREE.Group();
        this.person(q, [0.1, 0.24, 0.08]);
        q.position.y = 0.12;
        g.add(q);
      },
      string: () => {
        add({ ...B, r: 0.028 }, [0.05, -0.055, 0]);
        add({ type: 'hook' }, [-0.055, 0.075, 0]);
        ln('string', [-0.055, 0.07, 0], [0.05, -0.055, 0]);
      },
      rod: () => {
        add({ ...B, r: 0.024 }, [0.06, -0.045, 0]);
        add({ ...B, r: 0.024 }, [-0.06, 0.045, 0]);
        ln('rod', [-0.06, 0.045, 0], [0.06, -0.045, 0]);
      },
      spring: () => {
        ln('spring', [0, 0.085, 0], [0, -0.05, 0]);
        add({ ...B, r: 0.028, mat: 'brass' }, [0, -0.07, 0]);
      },
      gate: () => add({ type: 'gate' }, [0, 0.02, 0]),
      ruler: () => add({ type: 'ruler', len: 0.2, rot: 90 }, [0, 0, 0], 0.5),
      tape: () => {
        add({ ...B, r: 0.026 }, [-0.065, -0.03, 0]);
        add({ ...B, r: 0.026, mat: 'rubber' }, [0.065, 0.03, 0]);
        const m = this.mesh(new THREE.CylinderGeometry(0.0035, 0.0035, 1, 6), new THREE.MeshBasicMaterial({ color: 0xe0a100 }));
        this.span(m, [-0.065, -0.03, 0.03], [0.065, 0.03, 0.03]);
        g.add(m);
      },
    })[type]();
    const box = new THREE.Box3().setFromObject(g),
      c = box.getCenter(new THREE.Vector3()),
      z = box.getSize(new THREE.Vector3()),
      cam = new THREE.PerspectiveCamera(24, W / H, 0.01, 5),
      d = Math.max(z.y, z.x / 1.3) * 2.6 + z.z * 1.1;
    cam.position.set(c.x + d * 0.42, c.y + d * 0.34, c.z + d * 0.85);
    cam.lookAt(c);
    this.r.setPixelRatio(1);
    this.r.setSize(W, H, false);
    this.r.setClearColor(0, 0);
    this.r.render(s, cam);
    const u = this.r.domElement.toDataURL('image/png');
    g.traverse((x) => x.geometry?.dispose());
    return u;
  }
  beams(state) {
    for (const [id, e] of this.objs) if (e.g.userData.beam) e.g.userData.beam.visible = !state[id];
  }
  mark(sel, hov) {
    // viền sáng quanh vật đang chọn
    const k = sel + '|' + hov;
    if (k !== this.mk) {
      this.mk = k;
      for (const x of this.hl || []) x.parent?.remove(x);
      this.hl = [];
      for (const [id, op] of [
        [sel, 0.95],
        [hov === sel ? null : hov, 0.5],
      ]) {
        const g = (this.objs.get(id) || this.links.get(id))?.g;
        if (!g) continue;
        const list = [];
        g.traverse((x) => {
          if (x.isMesh && x.material !== this.m.hit) list.push(x);
        });
        for (const x of list) {
          const m = new THREE.Mesh(x.geometry, this.outline(op));
          m.raycast = () => {};
          x.add(m);
          this.hl.push(m);
        }
      }
      this.dirty = true;
    }
  }
  outline(op) {
    return ((this.om ||= {})[op] ||= new THREE.ShaderMaterial({
      side: THREE.BackSide,
      transparent: op < 0.9,
      uniforms: { c: { value: new THREE.Color(RED) }, o: { value: op } },
      vertexShader:
        'void main(){vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.);vec3 n=normalize(normalMatrix*normal);p.xy+=normalize(n.xy+1e-5)*.0032*p.w*vec2(projectionMatrix[0][0]/projectionMatrix[1][1],1.);gl_Position=p;}',
      fragmentShader: 'uniform vec3 c;uniform float o;void main(){gl_FragColor=vec4(c,o);}',
    }));
  }
  /* ---------- chuột ---------- */
  aim(x, y) {
    const b = this.r.domElement.getBoundingClientRect();
    this.ray.setFromCamera(new THREE.Vector2(((x - b.left) / b.width) * 2 - 1, 1 - ((y - b.top) / b.height) * 2), this.cam);
  }
  pick(x, y, filter) {
    this.aim(x, y);
    const L = [...this.objs.values(), ...this.links.values()]
        .map((e) => e.g)
        .filter((g) => g.visible && (!filter || filter(g.userData.id || g.children[0]?.userData.id))),
      h = this.ray.intersectObjects(L, true).filter((q) => q.object.userData.id);
    if (!h.length) return null;
    const near = h.find((q) => q.distance < h[0].distance + 0.12 && !this.links.has(q.object.userData.id)) || h[0];
    return near.object.userData.id;
  }
  onPlane(x, y, mode, at) {
    this.aim(x, y);
    const n = mode === 'floor' ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(0, 0, 1),
      p = new THREE.Plane().setFromNormalAndCoplanarPoint(n, V(at)),
      r = this.ray.ray.intersectPlane(p, new THREE.Vector3());
    return r && r.toArray();
  }
  screen(p) {
    const v = tmp.set(...p).project(this.cam);
    return [((v.x + 1) / 2) * this.w, ((1 - v.y) / 2) * this.h, v.z < 1];
  }
  render() {
    // mọi chuyển động tính theo thời gian thật nên mượt như nhau ở 30, 60 hay 144 khung hình mỗi giây
    const now = performance.now(),
      dt = Math.min(0.05, (now - (this.at || now)) / 1000) || 0.016,
      still = !this.dirty;
    this.at = now;
    this.c.dampingFactor = 1 - Math.exp(-dt * 9);
    if (Math.abs(this.zoom) > 1e-3) {
      const k = this.zoom * (1 - Math.exp(-dt * 13)),
        v = tmp.copy(this.cam.position).sub(this.c.target),
        d = v.length();
      this.zoom -= k;
      const q = Math.max(this.c.minDistance, Math.min(this.c.maxDistance, d * Math.exp(k)));
      this.cam.position.copy(this.c.target).addScaledVector(v, q / d);
      this.dirty = true;
    } else this.zoom = 0;
    if (this.goal) {
      const k = 1 - Math.exp(-dt * 8);
      this.cam.position.lerp(this.goal.p, k);
      this.c.target.lerp(this.goal.t, k);
      if (this.cam.position.distanceTo(this.goal.p) < 0.004) this.goal = null;
      this.dirty = true;
    }
    if (this.c.update()) this.dirty = true;
    if (this.lamp < 1) {
      this.lamp = Math.min(1, this.lamp + dt * 1.4);
      this.dirty = true;
    }
    if (!this.dirty) {
      this.last = 0;
      return false;
    }
    this.dirty = false;
    this.adapt();
    // chỉ xoay máy quay thì bóng đổ không đổi, khỏi vẽ lại
    this.r.shadowMap.needsUpdate = !still || this.lamp < 1;
    this.shoot();
    this.after?.();
    return true;
  }
  edges(on) {
    // thước ở cạnh bàn chỉ có nghĩa với bàn lab, vì bài theo chủ đề dùng tỉ lệ riêng
    this.strip.visible = on;
    this.fx.visible = on;
  }
  bare(v) {
    // bầu trời: cất bàn, sàn và bụi
    for (const x of this.under) x.visible = !v && (x !== this.strip || this.fx.visible);
    this.dust.visible = !v && this.dark;
    this.isBare = v;
    this.hang();
  }
  hang() {
    // treo phông: bầu trời luôn là đêm, còn lại theo lựa chọn của người dùng
    const { a, b } = this.wall.material.uniforms,
      q = this.look;
    if (this.isBare) {
      a.value.set('#17313b');
      b.value.set('#04080b');
    } else {
      a.value.copy(q.a).multiplyScalar(q.wall);
      b.value.copy(q.b).multiplyScalar(q.wall);
    }
  }
  halves() {
    // hai cảnh cạnh nhau, chung một máy quay
    const r = this.r,
      { a, b } = this.split,
      [hw, rh, l, t] = this.reg,
      x = this.vw,
      w = this.w,
      h = this.h;
    r.setScissorTest(true);
    r.shadowMap.needsUpdate = true; // hai cảnh dùng chung một bản đồ bóng nên vẽ lại cho từng nửa
    a.visible = true;
    b.visible = false;
    r.setViewport(0, 0, x, h);
    r.setScissor(0, 0, x, h);
    r.render(this.s, this.cam);
    a.visible = false;
    b.visible = true;
    r.shadowMap.needsUpdate = true;
    this.cam.setViewOffset(hw, rh, 0, -t, w - x, h);
    r.setViewport(x, 0, w - x, h);
    r.setScissor(x, 0, w - x, h);
    r.render(this.s, this.cam);
    this.cam.setViewOffset(hw, rh, -l, -t, x, h);
    r.setScissorTest(false);
    r.setViewport(0, 0, w, h);
  }
  shoot() {
    const L = this.level,
      e = this.lamp;
    this.r.toneMappingExposure = (0.12 + 0.88 * e * e * (3 - 2 * e)) * (this.isBare ? 1 : this.look.exp);
    this.dust.material.uniforms.t.value = performance.now() / 1000;
    this.dust.material.uniforms.s.value = this.h * this.r.getPixelRatio() * 0.012;
    this.wall.material.uniforms.yaw.value = Math.atan2(this.cam.position.x - this.c.target.x, this.cam.position.z - this.c.target.z);
    this.U.kR.value = 0;
    if (this.split) return this.halves();
    if (LEVELS[L][1] < 9 && !this.isBare) {
      this.cam.updateMatrixWorld();
      this.mirror.shoot(this.r, this.s, this.cam, [...this.under, this.dust, ...this.arrows], this.U);
      this.U.kR.value = this.refl;
    }
    if (LEVELS[L][2]) this.post.render();
    else this.r.render(this.s, this.cam);
  }
  dpr(l) {
    return Math.min(devicePixelRatio, LEVELS[l][0]);
  }
  quality(q, best) {
    // 'fine' và 'fast' giữ cứng một nấc, 'auto' bắt đầu từ nấc đã hợp với máy rồi tự hạ khi cần
    if (q === this.lock || (q === 'auto' && this.lock === null)) return;
    const top = LEVELS.length - 1;
    this.lock = q === 'auto' ? null : q;
    this.level = q === 'fine' ? top : q === 'fast' ? 1 : best >= 0 ? Math.min(top, best + 1) : top;
    this.pace = [];
    this.last = 0;
    this.size();
  }
  adapt() {
    // đo nhịp khung hình thật; dưới khoảng 50 khung mỗi giây thì hạ một nấc, quá chậm thì hạ hai nấc
    const now = performance.now(),
      d = now - (this.last || 0);
    if (this.last && d < 400 && !document.hidden) this.pace.push(d);
    this.last = now;
    if (this.pace.length < 24 || this.fixed || this.lock) return;
    const mid = this.pace.sort((a, b) => a - b)[12],
      was = this.level;
    this.pace = [];
    if (mid < 20 || !was) return;
    const sig = (l) => [this.dpr(l), ...LEVELS[l].slice(1)].join();
    let l = was;
    for (let k = mid > 34 ? 2 : 1; k > 0 && l > 0; k--) {
      const q = sig(l);
      while (l > 0 && sig(l) === q) l--; // bỏ qua nấc không khác gì trên màn hình này
    }
    this.level = l;
    this.size();
    this.last = 0;
    this.onlevel?.(l);
  }
}
