import { Recorder, DT, F, H, isBody, AIR } from './physics.js';
import { Stage, VEC, vcol } from './scene.js';
import { SAMPLES } from './samples.js';
import { CASES, verify } from './verify.js';
import { KIND, MATS, FIELDS, Probe, reading, get, clean, encode, decode } from './lab.js';
import { Sound } from './sound.js';
import { Flat } from './flat.js';
import { Board } from './board.js';
import { Player, fit, thumb } from './topics/player.js';
import { fm } from './topics/kit.js';
import { COURSE, FLAT, TOPICS } from './topics/index.js';
import { WORK, rows } from './working.js';
import { Extras } from './extra/index.js';
import { library } from './library.js';
import { byId, setProp, place, half, below, parent } from './edit.js';
import { Look, LOOKS } from './look.js';

const $ = (s) => document.querySelector(s),
  esc = (s) => String(s).replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
const vn = (v, d = 3) =>
    v == null || !Number.isFinite(v)
      ? '–'
      : v
          .toFixed(d)
          .replace(/^-(0\.?0*)$/, '$1')
          .replace('.', ','),
  sig = (v) => vn(v, Math.abs(v) >= 100 ? 1 : Math.abs(v) >= 10 ? 2 : 3);
const store = {
  get(k) {
    try {
      return localStorage.getItem(k);
    } catch {
      return null;
    }
  },
  set(k, v) {
    try {
      localStorage.setItem(k, v);
    } catch {}
  },
};
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

/* ---------- trạng thái ---------- */
let doc,
  rec,
  probe,
  tp = 0,
  playing = false,
  speed = 1,
  sel = null,
  hov = null,
  tool = null,
  first = null,
  past = [],
  future = [];
const stage = new Stage($('#stage')),
  snd = new Sound();
let hand = null,
  prev = 0;
const dark = () => {
  return document.documentElement.dataset.room !== 'light';
};
const caption = () => {
  const T = player.on && player.T;
  $('#title').value = T ? T.t : doc.title;
  $('#title').readOnly = !!T;
  if (T) $('#formula').innerHTML = fm(T.f);
  else $('#formula').innerHTML = fm(doc.formula || '');
  const i = FLAT.findIndex((q) => q.id === cur);
  $('#crumb').hidden = i < 0;
  if (i >= 0) $('#c-at').textContent = `${FLAT[i].g}, ${FLAT[i].c.replace(/^Chuyên đề: /, 'chuyên đề ')}`;
};
let cur = null; // bài đang mở trong mục lục
const player = new Player(stage, $('#tins'), {
    fold: () => panel(false),
    diff(L) {
      // hai nhãn ở hai nửa màn hình khi so sánh
      const t = (i) => L.map((q) => esc(q[i])).join('<br>');
      $('#split .a').innerHTML = `<b>Giữ lại</b>${t(0)}`;
      $('#split .b').innerHTML = `<b>Đang chỉnh</b>${t(1) || 'Chưa đổi gì'}`;
    },
  }),
  EMPTY = { objects: [], links: [], env: { g: 9.81 }, view: {} };
function enter(id, T = TOPICS[id]) {
  // mở một bài theo chủ đề trên sân khấu
  EX.clear();
  setPlay(false);
  if (flat.on) setFlat(false);
  setTool(null);
  tray(false);
  sel = null;
  cur = id;
  document.body.classList.add('topic');
  document.body.classList.toggle('sky', !!T.bare);
  $('#dim').hidden = true;
  stage.sync(EMPTY);
  light(!!T.bare);
  player.start(T);
  caption();
  hint(player.T.hint);
  layout();
  player.draw();
  player.frame();
  if (!calm && !T.bare) stage.glide();
  player.draw();
  store.set('ps:item', T.bare ? '' : id);
  if (!T.bare) EX.mark(id);
  setPlay(!calm || !!T.bare);
}
function leave() {
  if (!player.on) return;
  EX.clear();
  setPlay(false);
  player.stop();
  light();
  document.body.classList.remove('topic', 'sky');
  store.set('ps:item', '');
}
function openItem(id) {
  if (id[0] !== '@') EX.mark(id);
  if (id[0] === '#') {
    leave();
    load(SAMPLES[0](), { keep: false });
    return showBoard(true);
  }
  if (id[0] === '@') {
    EX.mark(id);
    cur = id;
    return load(
      SAMPLES.map((f) => f()).find((d) => d.key === id.slice(1)),
      { run: true, item: true },
    );
  }
  enter(id);
}
const go = (k) => openItem(FLAT[(FLAT.findIndex((q) => q.id === cur) + k + FLAT.length) % FLAT.length].id);
/** Áp phông nền và ánh sáng đang chọn. Bầu trời luôn dùng giao diện tối. */
function light(sky = player.on && !!player.T.bare) {
  const r = LK.r,
    d = r.dark || sky;
  document.documentElement.dataset.room = d ? 'dark' : 'light';
  stage.look = r;
  stage.quality(LK.o.q, parseInt(store.get('ps:level'), 10));
  stage.theme(d);
}
function savedLook() {
  try {
    const s = store.get('ps:look');
    return s ? JSON.parse(s) : { id: store.get('ps:room') === 'light' ? 'paper' : 'petrol' };
  } catch {
    return null;
  }
}
const theme = () => {
  light();
  if (player.on) {
    player.build();
    player.draw();
    return;
  }
  if (rec) show();
};

function rebuild() {
  hand = null;
  stage.grab(null);
  prev = 0;
  rec = new Recorder(doc);
  probe = new Probe(rec.w);
  tp = 0;
  stage.sync(doc);
  show();
}
function setPlay(v) {
  playing = v;
  $('#play').innerHTML = v
    ? '<svg viewBox="0 0 24 24"><path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z"/></svg>'
    : '<svg viewBox="0 0 24 24"><path d="M7 4.5v15l12-7.5z"/></svg>';
  $('#play').setAttribute('aria-label', v ? 'Dừng' : 'Chạy');
}
function rewind() {
  setPlay(false);
  if (player.on) return player.reset();
  prev = tp = 0;
  if (rec.touched) return rebuild();
  stage.sync(doc);
  show();
}
let mark0 = null;
const lists = () => {
  dims();
  if (!byId(doc, doc.view.graph)) doc.view.graph = doc.objects.find(isBody)?.id || '';
};
const begin = () => {
  mark0 ??= JSON.stringify(doc);
};
function commit() {
  if (mark0 && mark0 !== JSON.stringify(doc)) {
    past.push(mark0);
    if (past.length > 200) past.shift();
    future = [];
    save();
  }
  mark0 = null;
  hist();
}
function edit(f) {
  begin();
  f();
  setPlay(false);
  rebuild();
}
const once = (f) => {
  edit(f);
  commit();
  inspect();
  lists();
};
const save = () => store.set('ps:doc', JSON.stringify(doc));
function hist() {
  $('#undo').disabled = !past.length;
  $('#redo').disabled = !future.length;
}
function travel(a, b) {
  if (!a.length) return;
  b.push(JSON.stringify(doc));
  doc = JSON.parse(a.pop());
  if (sel && !byId(doc, sel)) sel = null;
  setPlay(false);
  rebuild();
  inspect();
  dims();
  save();
  hist();
  $('#title').value = doc.title;
  caption();
}
function load(d, { run = false, keep = true, item = false } = {}) {
  EX.clear();
  leave();
  if (!item) cur = null;
  if (keep && doc) {
    past.push(JSON.stringify(doc));
    future = [];
  }
  doc = clean(adopt(d));
  sel = null;
  setTool(null);
  setPlay(false);
  rebuild();
  hint(doc.hint);
  tray(!doc.objects.length);
  inspect();
  layout();
  stage.compose(doc);
  caption();
  lists();
  save();
  hist();
  if (run && !calm) {
    stage.glide();
    setPlay(true);
  }
}
function adopt(d) {
  // bản đang làm dở của một bài mẫu luôn dùng danh sách thông số mới nhất của bài đó
  if (!d || !Array.isArray(d.objects)) return d;
  const L = [...d.objects, ...(d.links || [])],
    m = SAMPLES.map((f) => f()).find((q) => q.title === d.title && q.focus.every((f) => f.id === 'env' || L.some((o) => o.id === f.id)));
  if (!m) return d;
  const view = d.focus
    ? {
        ...d.view,
        vec: m.view.vec.includes('D') && !d.focus.some((f) => f.drag) ? [...new Set([...(d.view?.vec || []), 'D'])] : d.view?.vec,
      }
    : m.view;
  return { ...d, focus: m.focus, out: m.out, view, objects: d.objects.filter((o) => o.type !== 'ruler') };
}
function tray(v) {
  document.body.classList.toggle('tray', v);
  const b = $('#b-tray');
  b.setAttribute('aria-expanded', v);
  b.querySelector('span').textContent = v ? 'Ẩn dụng cụ' : 'Thêm dụng cụ';
  if (!v) setTool(null);
  layout();
}
function hint(t) {
  $('#hint').hidden = !t;
  $('#hint span').textContent = t || '';
}
let toastT;
function toast(m) {
  const e = $('#toast');
  e.textContent = m;
  e.classList.add('on');
  clearTimeout(toastT);
  toastT = setTimeout(() => e.classList.remove('on'), 2800);
}

/* ---------- vòng lặp ---------- */
let lastT = 0;
function loop(now) {
  requestAnimationFrame(loop);
  if (board.on) {
    board.tick(Math.min(0.05, (now - lastT) / 1000 || 0));
    lastT = now;
    return;
  }
  const dt = Math.min(0.05, (now - lastT) / 1000 || 0);
  lastT = now;
  EX.tick(dt, playing && !document.hidden);
  if (player.on) {
    const run = playing && !document.hidden;
    if (run && !player.step(dt * speed * EX.warp)) setPlay(false);
    if (run || stage.dirty) {
      player.draw();
      $('#clock').textContent = vn(player.t, player.t >= 1000 ? 0 : player.t >= 100 ? 1 : 2);
    }
    stage.render();
    return;
  }
  if (playing && !document.hidden) {
    if (hand) {
      const o = rec.w.map[hand.id],
        q = hand.q;
      if (o && q) rec.w.hand = { id: hand.id, p: q };
    }
    prev = tp;
    tp += dt * speed * EX.warp;
    const t0 = performance.now();
    while (rec.end < tp) {
      if (!rec.advance()) {
        setPlay(false);
        toast('Đã ghi đến giới hạn thời gian. Bấm Về đầu để chạy lại.');
        break;
      }
      probe.tick();
      if (performance.now() - t0 > 14) break;
    }
    if (tp > rec.end) tp = rec.end;
    noise();
    show();
  } else snd.roll(0);
  if (!flat.on && stage.render()) labels();
}
function show() {
  // đồng bộ mọi thứ với thời điểm tp
  stage.frame(rec, tp, { vec: doc.view.vec, strobe: doc.view.strobe, trail: doc.view.trail, comet: true });
  stage.effects(rec, tp, doc);
  if (hand && playing) {
    const p = where(hand.id);
    if (p && hand.q) stage.grab(p, hand.q);
  }
  const m = Math.max(rec.end, 5);
  marks(m);
  $('#time').max = m;
  $('#time').value = tp;
  $('#clock').textContent = vn(tp);
  live();
  if (flat.on) flat.draw();
}

const where = (id) => {
  const g = stage.objs.get(id)?.g;
  return g && g.position.toArray();
};
const matOf = (id) => {
  const o = byId(doc, id);
  return o ? (o.type === 'cart' ? 'cart' : isBody(o) && o.color == null ? o.mat : 'wood') : id === 'floor' ? 'rubber' : 'wood';
};
function noise() {
  // phát tiếng cho mọi sự kiện vừa đi qua
  if (tp <= prev) return;
  const L = rec.w.log;
  let n = 0;
  for (let i = L.length - 1; i >= 0 && L[i].t > prev && n < 7; i--)
    if (L[i].t <= tp) {
      const e = L[i];
      for (const id of new Set([e.a, e.b])) {
        const o = byId(doc, id),
          m = matOf(id);
        if (o || e.a === e.b || n < 2) snd.hit(m, o?.r || (o?.size ? Math.min(...o.size) / 1.6 : 0.05), o ? e.v : e.v * 0.6, e.J);
      }
      n++;
    }
  const f = at(idx());
  let r = 0;
  rec.w.bodies.forEach((b, j) => {
    const o = j * F.size,
      N = Math.hypot(f[o + 13], f[o + 14], f[o + 15]);
    if (N > 0.01) r += Math.min(3, Math.hypot(f[o + 7], f[o + 8], f[o + 9])) * (b.r ? 1 : b.mu > 0.01 ? 0.8 : 0.35);
  });
  snd.roll(r > 0.04 ? r : 0);
}
let mkey = '';
function marks(m) {
  const L = rec.w.log;
  const k = L.length + '|' + m.toFixed(1);
  if (k === mkey) return;
  mkey = k;
  const s = Math.max(1, Math.ceil(L.length / 140));
  $('#marks').innerHTML = L.filter((e, i) => !(i % s))
    .map((e) => `<i style="left:${(e.t / m) * 100}%;height:${Math.min(16, 5 + e.v * 5)}px"></i>`)
    .join('');
}

/* ---------- nhãn trên cảnh ---------- */
let tip = null;
const LB = $('#labels');
function labels() {
  const L = [];
  if (tip) {
    const [x, y] = stage.screen(tip.p);
    L.push([x, y - 34, '', esc(tip.t)]);
  } else if (hov && hov !== sel) {
    const o = byId(doc, hov);
    if (o?.p) {
      const p = stage.objs.get(hov).g.position,
        [x, y] = stage.screen([p.x, p.y + half(o) + 0.03, p.z]);
      L.push([x, y - 14, '', esc(o.name)]);
    }
  }
  while (LB.children.length < L.length) LB.append(document.createElement('div'));
  [...LB.children].forEach((d, i) => {
    const l = L[i];
    d.hidden = !l;
    if (l) {
      if (d.h !== l[3]) d.innerHTML = d.h = l[3];
      d.className = l[2];
      const w = d.offsetWidth;
      d.style.transform = `translate(${Math.max(4, Math.min(stage.w - w - 4, l[0] - w / 2))}px,${Math.max(4, l[1] - 24)}px)`;
    }
  });
}

/* ---------- thư viện ---------- */
const PAL = [
  [
    'Vật',
    [
      ['ball', 'Quả nặng', ''],
      ['block', 'Khối hộp', ''],
      ['cart', 'Xe trượt', ''],
    ],
  ],
  [
    'Giá đỡ',
    [
      ['hook', 'Điểm treo', ''],
      ['ramp', 'Máng nghiêng', ''],
      ['pulley', 'Ròng rọc', ''],
      ['wall', 'Tấm chắn', ''],
      ['lift', 'Thang máy', ''],
    ],
  ],
  [
    'Nối',
    [
      ['string', 'Dây', ''],
      ['rod', 'Thanh cứng', ''],
      ['spring', 'Lò xo', ''],
    ],
  ],
  ['Đo', [['ruler', 'Thước', '']]],
];
$('#rail').innerHTML = PAL.map(
  ([h, L]) =>
    `<h2>${h}</h2>` +
    L.map(
      ([t, n, i]) =>
        `<button data-t="${t}" ${h === 'Nối' ? 'aria-pressed="false"' : ''}><img alt="" width="84" height="64" src="${stage.icon(t)}">${n}</button>`,
    ).join(''),
).join('');
stage.size();
const LINK = { string: 1, rod: 1, spring: 1 };
const DEF = {
  ball: { mat: 'steel', r: 0.025, m: 0.2, e: 0.9, mu: 0.3 },
  block: { mat: 'wood', size: [0.1, 0.06, 0.08], m: 0.3, e: 0.3, mu: 0.3 },
  cart: { size: [0.16, 0.06, 0.08], m: 0.2, e: 1, mu: 0 },
  hook: {},
  ramp: { angle: 25, len: 1, dir: 1 },
  pulley: { r: 0.06 },
  wall: { size: [0.04, 0.18, 0.16] },
  gate: { rot: 0 },
  ruler: { len: 1, rot: 90 },
  lift: { acc: 1.5, H: 0.5, size: [0.26, 0.02, 0.2] },
};
const HOME = {
  ball: [0, 0.5, 0],
  block: [0, 0.03, 0],
  cart: [0, 0.03, 0],
  hook: [0, 1, 0],
  ramp: [-0.5, 0, 0],
  pulley: [0, 1, 0],
  wall: [0.6, 0.09, 0],
  gate: [0, 0.15, 0],
  ruler: [0.4, 0, 0],
  lift: [0.5, 0.02, 0],
};
const newId = () => {
  let i = 1;
  const used = new Set([...doc.objects, ...doc.links].map((o) => o.id));
  while (used.has('n' + i)) i++;
  return 'n' + i;
};
function name(t) {
  const all = [...doc.objects, ...doc.links].map((o) => o.name);
  let i = 1;
  while (all.includes(`${KIND[t]} ${i}`)) i++;
  return `${KIND[t]} ${i}`;
}
function make(t, p) {
  const o = { id: newId(), type: t, name: name(t), p: p || HOME[t].slice(), ...structuredClone(DEF[t]) };
  if (isBody(o)) Object.assign(o, { v0: 0, dirv: 0 }, t !== 'ball' && { rot: 0 });
  if (t === 'cart') o.color = doc.objects.filter((q) => q.type === 'cart').length % 3;
  if (t === 'ramp') o.width = 0.12;
  if (!p)
    for (const s of [0, 0.25, -0.25, 0.5, -0.5, 0.75, -0.75, 1, -1]) {
      o.p[0] = HOME[t][0] + s;
      if (!doc.objects.some((q) => Math.hypot(q.p[0] - o.p[0], q.p[1] - o.p[1]) < 0.12)) break;
    }
  doc.objects.push(o);
  place(doc, o, o.p);
  return o;
}
let drop = null;
$('#rail').addEventListener('pointerdown', (e) => {
  const b = e.target.closest('button');
  if (!b || LINK[b.dataset.t]) return;
  drop = { t: b.dataset.t, x: e.clientX, y: e.clientY, touch: e.pointerType === 'touch' };
});
addEventListener('pointermove', (e) => {
  if (!drop) return;
  if (!drop.id && Math.hypot(e.clientX - drop.x, e.clientY - drop.y) < 9) return;
  const r = stage.r.domElement.getBoundingClientRect(),
    inn = e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom;
  if (!drop.id) {
    if (doc.objects.length >= 40) {
      toast('Bàn đã đủ 40 vật. Xoá bớt để thêm.');
      drop = null;
      return;
    }
    if (!inn) return;
    begin();
    drop.id = make(drop.t, [0, 0, 0]).id;
    sel = drop.id;
  }
  const o = byId(doc, drop.id),
    p = stage.onPlane(e.clientX, e.clientY, 'wall', [0, 0, 0]);
  if (p) {
    edit(() => {
      tip = { t: place(doc, o, p) || o.name, p: o.p };
    });
  }
});
addEventListener('pointerup', (e) => {
  if (!drop) return;
  const d = drop;
  drop = null;
  tip = null;
  if (d.id) {
    commit();
    inspect();
    lists();
    d.done = 1;
    justDropped = performance.now();
  }
});
addEventListener('pointercancel', () => {
  if (drop?.id) commit();
  drop = null;
  tip = null;
});
let justDropped = 0;
$('#rail').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b || performance.now() - justDropped < 300) return;
  const t = b.dataset.t;
  if (LINK[t]) return setTool(tool === t ? null : t);
  if (doc.objects.length >= 40) return toast('Bàn đã đủ 40 vật. Xoá bớt để thêm.');
  once(() => {
    sel = make(t).id;
  });
  $('#insp').scrollTop = 0;
  const s = stage.screen(byId(doc, sel).p);
  if (s[0] < 30 || s[0] > stage.w - 30 || s[1] < 30 || s[1] > stage.h - 60) {
    stage.compose(doc);
    stage.dirty = true;
  }
});
function setTool(t) {
  tool = t;
  first = null;
  for (const b of document.querySelectorAll('#rail [aria-pressed]')) b.setAttribute('aria-pressed', b.dataset.t === t);
  mode();
}
function mode() {
  const m = $('#mode');
  m.hidden = !tool;
  if (tool)
    m.textContent = !first
      ? `${KIND[tool]}: bấm vào vật đầu tiên`
      : first.via
        ? 'Giờ bấm vào vật ở đầu dây còn lại'
        : `Bấm vào vật thứ hai${tool === 'string' ? ', hoặc ròng rọc,' : ''} hoặc chỗ trống để đặt điểm treo`;
  stage.r.domElement.style.cursor = tool ? 'crosshair' : '';
}

/* ---------- chuột trên cảnh ---------- */
const cv = stage.r.domElement;
let drag = null,
  down = null;
const okEnd = (id) => {
  const o = byId(doc, id);
  return o && (isBody(o) || o.type === 'hook');
};
function connect(id, e) {
  const o = id && byId(doc, id);
  if (first && !o && !first.via) {
    const p = stage.onPlane(e.clientX, e.clientY, 'wall', byId(doc, first.id).p);
    if (!p) return;
    if (!isBody(byId(doc, first.id))) return toast('Đầu còn lại phải là một vật di chuyển được.');
    begin();
    const h = make('hook', [p[0], Math.max(0.15, p[1]), byId(doc, first.id).p[2]]);
    finish(h.id);
    return;
  }
  if (!o) return;
  if (first && o.type === 'pulley' && tool === 'string' && !first.via) {
    if (!isBody(byId(doc, first.id))) return toast('Dây vắt qua ròng rọc cần hai đầu đều là vật.');
    first.via = o.id;
    return mode();
  }
  if (!okEnd(id)) return toast(`${KIND[o.type]} không nối trực tiếp được. Hãy chọn vật hoặc điểm treo.`);
  if (!first) {
    first = { id };
    return mode();
  }
  if (first.id === id) return;
  if (!isBody(o) && (first.via || !isBody(byId(doc, first.id)))) return toast('Cần ít nhất một đầu là vật di chuyển được.');
  begin();
  finish(id);
}
function finish(id) {
  const a = byId(doc, first.id),
    b = byId(doc, id),
    via = first.via,
    swap = !isBody(b),
    t = tool;
  if (doc.links.some((l) => !l.via && !via && [l.a, l.b].includes(a.id) && [l.a, l.b].includes(b.id))) {
    mark0 = null;
    setTool(null);
    return toast('Hai vật này đã nối với nhau rồi.');
  }
  const L = Math.hypot(...a.p.map((v, i) => v - b.p[i])),
    l = {
      id: newId(),
      type: t,
      name: name(t),
      a: swap ? b.id : a.id,
      b: swap ? a.id : b.id,
      len: +(t === 'spring' ? L * 0.8 : L).toFixed(4),
    };
  if (t === 'spring') {
    l.k = 20;
    l.c = 0;
  }
  if (via) {
    l.via = via;
    doc.links.push(l);
    const v = byId(doc, via);
    for (const [q, s] of a.p[0] <= b.p[0]
      ? [
          [a, -1],
          [b, 1],
        ]
      : [
          [a, 1],
          [b, -1],
        ]) {
      q.p[2] = v.p[2];
      if (q.p[1] < v.p[1] - 0.05 && q.p[1] - half(q) > 0.01 && Math.abs(q.p[0] - v.p[0]) < 0.35) q.p[0] = v.p[0] + s * v.r;
    }
    place(doc, a, a.p);
    place(doc, b, b.p);
  } else doc.links.push(l);
  setTool(null);
  setPlay(false);
  rebuild();
  sel = l.id;
  commit();
  inspect();
  lists();
}
cv.addEventListener(
  'pointerdown',
  (e) => {
    if (player.on) return;
    if (e.button !== 0) return;
    let id = stage.pick(e.clientX, e.clientY);
    if (playing && !tool && !isBody(byId(doc, id) || { type: 'hook' })) {
      const r = cv.getBoundingClientRect();
      let m = 46;
      for (const b of rec.w.bodies) {
        const s = stage.screen(where(b.id)),
          d = Math.hypot(s[0] - e.clientX + r.left, s[1] - e.clientY + r.top);
        if (d < m) {
          m = d;
          id = b.id;
        }
      }
    }
    down = { x: e.clientX, y: e.clientY, id };
    if (tool) {
      stage.c.enabled = false;
      return;
    }
    const o = id && doc.objects.find((q) => q.id === id);
    if (!o) return;
    stage.c.enabled = false;
    stage.goal = null;
    cv.setPointerCapture(e.pointerId);
    if (playing && isBody(o)) {
      if (rec.end - tp > 0.02) {
        rec.cut(tp);
        probe.w = rec.w;
        mkey = '';
      }
      hand = { id, at: where(id), q: where(id) };
      rec.touched = true;
      $('#dock').classList.add('hand');
      cv.style.cursor = 'grabbing';
      return;
    }
    drag = { id, moved: false, touch: e.pointerType === 'touch' };
  },
  true,
);
cv.addEventListener('pointermove', (e) => {
  if (player.on || (e.buttons && !hand && !drag)) return;
  if (hand) {
    hand.q = stage.onPlane(e.clientX, e.clientY, 'wall', hand.at);
    return;
  }
  if (drag) {
    if (!drag.moved) {
      if (Math.hypot(e.clientX - down.x, e.clientY - down.y) < 5) return;
      drag.moved = true;
      if (tp > 0) rewind();
      const o = byId(doc, drag.id);
      drag.mode = e.shiftKey || stage.cam.position.y - stage.c.target.y > stage.c.getDistance() * 0.86 ? 'floor' : 'wall';
      const q = stage.onPlane(down.x, down.y, drag.mode, o.p) || o.p;
      drag.off = o.p.map((v, i) => v - q[i]);
      sel = drag.id;
    }
    const o = byId(doc, drag.id),
      q = stage.onPlane(e.clientX, e.clientY, drag.mode, drag.mode === 'floor' ? [0, o.p[1], 0] : o.p);
    if (!q) return;
    const p = q.map((v, i) => Math.round((v + drag.off[i]) * 200) / 200);
    if (drag.mode === 'floor') p[1] = o.p[1];
    else p[2] = o.p[2];
    edit(() => {
      const t = place(doc, o, p, { free: e.altKey });
      tip = { t: t || `x = ${vn(o.p[0] * 100, 1)} cm`, p: [o.p[0], o.p[1] + half(o), o.p[2]] };
    });
    fields();
    return;
  }
  if (e.pointerType === 'touch' || e.buttons) return;
  const id = stage.pick(e.clientX, e.clientY);
  if (id !== hov) {
    hov = id;
    stage.mark(sel, hov);
    stage.dirty = true;
  }
  if (!tool) cv.style.cursor = id ? 'grab' : '';
});
const lift = (e) => {
  if (player.on) return;
  if (hand) {
    const id = hand.id;
    hand = null;
    rec.w.hand = null;
    stage.grab(null);
    stage.c.enabled = true;
    down = null;
    cv.style.cursor = '';
    if (Math.hypot(e.clientX - (down?.x ?? e.clientX), 0) < 1 && sel !== id) {
      sel = id;
      inspect();
    }
    return;
  }
  if (!down) return;
  const mv = Math.hypot(e.clientX - down.x, e.clientY - down.y) > 5;
  stage.c.enabled = true;
  tip = null;
  const d = drag,
    id = down.id;
  drag = down = null;
  if (tool) {
    if (!mv) connect(id, e);
    return;
  }
  if (d?.moved) {
    commit();
    inspect();
    lists();
    stage.dirty = true;
  } else if (!mv) {
    sel = id || null;
    inspect();
  }
};
cv.addEventListener('pointerup', lift);
cv.addEventListener('pointercancel', lift);
cv.addEventListener('pointerleave', () => {
  if (player.on) return;
  if (hov && !drag) {
    hov = null;
    stage.mark(sel, null);
    stage.dirty = true;
  }
});

/* ---------- bảng thông số ---------- */
const I = $('#insp');
function row(o, f, val, id) {
  const [k, n, u, s, a, b, st] = f,
    v = +(val * s).toFixed(2);
  return `<label class="row"><span>${n}</span><span class="n"><input type="number" data-k="${k}" data-i="${id}" id="p-${id}-${k}" min="${a}" max="${b}" step="any" value="${v}"><i>${u}</i></span><input type="range" aria-label="${n}" data-k="${k}" data-i="${id}" min="${a}" max="${b}" step="${st}" value="${v}"></label>`;
}
const PLANET = [
  ['Trái Đất', 9.81],
  ['Mặt Trăng', 1.62],
  ['Sao Hoả', 3.71],
  ['Sao Mộc', 24.79],
  ['Không trọng lực', 0],
];
// góc lệch của vật treo là đại lượng suy ra, không nằm sẵn trong tài liệu
const angOf = (o) => {
  const p = parent(doc, o.id);
  if (!p) return 0;
  const t = byId(doc, p.id).p;
  return (Math.atan2(o.p[0] - t[0], t[1] - o.p[1]) * 180) / Math.PI;
};
const setAng = (o, v) => {
  const p = parent(doc, o.id);
  if (!p) return;
  const t = byId(doc, p.id).p,
    a = (v * Math.PI) / 180,
    L = p.l.len,
    d = [t[0] + L * Math.sin(a) - o.p[0], t[1] - L * Math.cos(a) - o.p[1]];
  for (const q of [o, ...below(doc, o.id, p.id)]) {
    q.p[0] += d[0];
    q.p[1] += d[1];
  }
};
// con lắc đơn: đúng một vật treo vào một điểm cố định
const pend = () => {
  const l = doc.links[0],
    bs = doc.objects.filter(isBody);
  if (doc.links.length !== 1 || bs.length !== 1 || l.via || l.type === 'spring') return null;
  const o = byId(doc, l.a),
    b = byId(doc, l.b);
  return o?.type === 'hook' && isBody(b) ? { o, b, l } : null;
};
function setAny(id, k, v) {
  // dây con lắc dài thêm thì nâng điểm treo để vật không chạm bàn
  if (k === 'ang') return setAng(byId(doc, id), v);
  setProp(doc, id, k, v);
  const p = pend();
  if (p && k === 'len') {
    const d = Math.max(1.05, v + 0.2) - p.o.p[1];
    p.o.p[1] += d;
    p.b.p[1] += d;
  }
}
function setDrag(k, v) {
  // lực cản đổi được ngay trong lúc chạy
  if (playing) {
    begin();
    doc.env[k] = v;
    doc.env.air = doc.env.rho > 0;
    rec.cut(tp);
    rec.w[k] = v;
    rec.touched = true;
  } else
    edit(() => {
      doc.env[k] = v;
      doc.env.air = doc.env.rho > 0;
    });
}
function setG(v) {
  if (playing && !flat.on) {
    begin();
    doc.env.g = v;
    rec.cut(tp);
    rec.w.g = v;
    rec.w.vth = Math.max(0.012, 5 * v * H);
    rec.touched = true;
    commit();
  } else
    once(() => {
      doc.env.g = v;
    });
}
const gList = () => {
  const L = PLANET.filter((p) => p[1] || !pend());
  return L.some((p) => Math.abs(p[1] - doc.env.g) < 0.005) ? L : [['Tuỳ chỉnh', doc.env.g], ...L];
};
const fieldOf = (q) => {
  if (q.k === 'ang') return ['ang', q.label, '°', 1, -90, 90, 1];
  if (q.k === 'rho') return ['rho', q.label, 'kg/m³', 1, 0, 20, 0.1];
  if (q.k === 'fr') return ['fr', q.label, 'mN·m', 1e3, 0, 100, 0.5];
  if (q.id === 'env') return ['g', q.label, 'm/s²', 1, 0, 25, 0.01];
  const f = FIELDS[byId(doc, q.id)?.type]?.find((f) => f[0] === q.k);
  if (!f) return;
  const F = [f[0], q.label, ...f.slice(2)];
  if (q.k === 'len' && pend()) {
    F[4] = 10;
    F[5] = 200;
  }
  if (q.k === 'm') {
    const v = byId(doc, q.id).m;
    F[5] = v <= 0.4 ? 1000 : v <= 1 ? 2000 : 5000;
  }
  return F;
};
const focusVal = (q) => (q.k === 'ang' ? angOf(byId(doc, q.id)) : q.id === 'env' ? doc.env[q.k] || 0 : get(byId(doc, q.id), q.k));
const X1 = '<svg viewBox="0 0 24 24"><path d="m6 6 12 12M18 6 6 18"/></svg>';
function inspect() {
  stage.mark(sel, hov);
  const o = sel && byId(doc, sel);
  I.classList.toggle('one', !!o);
  $('#b-insp').hidden = !!o || !doc.objects.length;
  if (!o) {
    // không chọn gì: chỉ những thông số liên quan đến thí nghiệm này
    const L = doc.focus.filter((q) => q.id === 'env' || byId(doc, q.id));
    I.hidden = !doc.objects.length;
    I.innerHTML =
      '<div class="hd"><h2>Thông số</h2><button class="ic" id="i-hide" title="Ẩn bảng thông số" aria-label="Ẩn bảng thông số"><svg viewBox="0 0 24 24"><path d="m9 6 6 6-6 6"/></svg></button></div>' +
      (doc.out.length ? '<div id="outs"></div>' : '') +
      (() => {
        const A = L.length
            ? L
            : [
                { id: 'env', k: 'g', label: 'Trọng lực g' },
                { id: 'env', k: 'air', label: 'Lực cản không khí' },
              ],
          one = (q) => {
            if (q.k === 'air')
              return `<label class="sw"><input type="checkbox" id="e-air" ${doc.env.air ? 'checked' : ''}>${esc(q.label)}</label>`;
            if (q.id === 'env' && q.k === 'g')
              return `<label class="row g"><span>${esc(q.label)}</span><select id="e-g">${gList()
                .map(
                  ([n, g]) =>
                    `<option value="${g}" ${Math.abs(g - doc.env.g) < 0.005 ? 'selected' : ''}>${n}, ${String(g).replace('.', ',')} m/s²</option>`,
                )
                .join('')}</select></label>`;
            const f = fieldOf(q);
            return f ? row(null, f, focusVal(q), q.id) : '';
          },
          D = A.filter((q) => q.drag);
        return (
          A.filter((q) => !q.drag)
            .map(one)
            .join('') +
          (D.length
            ? `<details id="drag" ${store.get('ps:drag') === '0' ? '' : 'open'}><summary>Lực cản</summary>${D.map(one).join('')}</details>`
            : '')
        );
      })();
    if (cur && WORK[cur.slice(1)]) {
      I.insertAdjacentHTML(
        'beforeend',
        `<details id="icalc" ${store.get('ps:calc') === '0' ? '' : 'open'}><summary>Cách tính</summary><div></div></details>`,
      );
      $('#icalc').addEventListener('toggle', (e) => store.set('ps:calc', e.target.open ? '1' : '0'));
      worked = '';
      workout();
    }
    $('#drag')?.addEventListener('toggle', (e) => store.set('ps:drag', e.target.open ? '1' : '0'));
    live();
    return;
  }
  I.hidden = false;
  const rel = new Set([
    ...doc.focus.filter((q) => q.id === sel).map((q) => q.k),
    ...(isBody(o) ? ['m', o.r ? 'r' : 'w', o.r ? 'r' : 'h'] : FIELDS[o.type].map((f) => f[0]).filter((k) => k !== 'x' && k !== 'y')),
  ]);
  if (isBody(o)) {
    if (o.v0) rel.add('v0').add('dirv');
    if (o.F) rel.add('F').add('Fd');
    if (!parent(doc, o.id) && !doc.links.some((l) => l.via && (l.a === sel || l.b === sel))) rel.add('mu');
    else rel.add('ang');
  }
  const A = FIELDS[o.type].filter((f) => !(o.via && f[0] === 'len')),
    one = (f) => row(o, f[0] === 'm' ? fieldOf({ id: sel, k: 'm', label: f[1] }) : f, get(o, f[0]), sel),
    main = A.filter((f) => rel.has(f[0])),
    more = A.filter((f) => !rel.has(f[0]));
  I.innerHTML =
    `<div class="hd"><input type="text" id="p-name" aria-label="Tên" maxlength="40"><button class="ic" id="i-dup" title="Nhân đôi (Ctrl+D)" aria-label="Nhân đôi" ${o.a ? 'hidden' : ''}><svg viewBox="0 0 24 24"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 4H6a2 2 0 0 0-2 2v10"/></svg></button><button class="ic" id="i-del" title="Xoá (Delete)" aria-label="Xoá"><svg viewBox="0 0 24 24"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg></button><button class="ic" id="i-x" title="Đóng (Esc)" aria-label="Đóng">${X1}</button></div>` +
    (o.mat
      ? `<label class="row"><span>Vật liệu</span><select id="p-mat">${Object.entries(MATS)
          .map(([k, m]) => `<option value="${k}" ${k === o.mat ? 'selected' : ''}>${m[0]}</option>`)
          .join('')}</select></label>`
      : '') +
    main.map(one).join('') +
    (rel.has('ang') && parent(doc, o.id) ? row(o, ['ang', 'Góc lệch', '°', 1, -80, 80, 1], angOf(o), sel) : '') +
    (o.type === 'ramp' ? '<div class="chips"><button id="i-flip">Lật chiều dốc</button></div>' : '') +
    (o.type === 'ruler' ? `<div class="chips"><button id="i-rot">${o.rot ? 'Đặt nằm ngang' : 'Dựng thẳng đứng'}</button></div>` : '') +
    (more.length ? `<details><summary>Thông số khác</summary>${more.map(one).join('')}</details>` : '');
  $('#p-name').value = o.name;
}
function fields() {
  for (const e of I.querySelectorAll('[data-k]')) {
    if (e === document.activeElement && e.type === 'number') continue;
    const { k, i } = e.dataset,
      f = fieldOf({ id: i, k, label: '' });
    if (f) e.value = +(focusVal({ id: i, k }) * f[3]).toFixed(2);
  }
}
function panel(v) {
  document.body.classList.toggle('noinsp', !v);
  store.set('ps:panel', v ? '1' : '0');
  layout();
  if (player.on) player.frame();
  else stage.compose(doc);
  stage.dirty = true;
  if (v) $('#i-hide')?.focus();
  else $('#b-insp').focus();
}
$('#b-insp').onclick = () => panel(true);
if (store.get('ps:panel') === '0') document.body.classList.add('noinsp');
let again = false;
I.addEventListener('input', (e) => {
  const { k, i } = e.target.dataset;
  if (!k) return;
  const f = fieldOf({ id: i, k, label: '' }),
    v = Number(e.target.value);
  if (!f || e.target.value === '' || !Number.isFinite(v) || (e.target.type === 'number' && (v < f[4] || v > f[5]))) return;
  if (k === 'rho' || k === 'fr') {
    setDrag(k, v / f[3]);
    fields();
    return;
  }
  again ||= playing;
  edit(() => setAny(i, k, v / f[3]));
  fields();
});
I.addEventListener('change', (e) => {
  const t = e.target;
  if (t.dataset.k) {
    commit();
    fields();
    if (t.dataset.k === 'len' && pend()) {
      stage.compose(doc);
      stage.dirty = true;
    }
    if (again) {
      again = false;
      setPlay(true);
    }
    return;
  }
  if (t.id === 'p-name') {
    begin();
    byId(doc, sel).name = t.value.trim() || KIND[byId(doc, sel).type];
    commit();
    lists();
    stage.dirty = true;
  }
  if (t.id === 'p-mat') once(() => setProp(doc, sel, 'mat', t.value));
  if (t.id === 'e-g') {
    setG(+t.value);
    inspect();
  }
  if (t.id === 'e-air')
    once(() => {
      doc.env.air = t.checked;
      doc.env.rho = t.checked ? AIR : 0;
    });
  if (t.id === 'e-noise')
    once(() => {
      doc.env.noise = t.checked;
    });
});
I.addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.g) {
    if (playing) {
      begin();
      doc.env.g = rec.w.g = +b.dataset.g;
      rec.w.vth = Math.max(0.012, 5 * rec.w.g * H);
      rec.touched = true;
      commit();
      inspect();
    } else
      once(() => {
        doc.env.g = +b.dataset.g;
      });
  }
  if (b.id === 'i-hide') return panel(false);
  if (b.id === 'i-del') remove();
  if (b.id === 'i-x') {
    sel = null;
    inspect();
  }
  if (b.id === 'i-dup') dup();
  if (b.id === 'i-rot')
    once(() => {
      const o = byId(doc, sel);
      o.rot = o.rot ? 0 : 90;
      o.p[1] = o.rot ? 0 : 0.002;
    });
  if (b.id === 'i-flip')
    once(() => {
      const o = byId(doc, sel);
      o.p[0] += Math.cos((o.angle * Math.PI) / 180) * o.len * o.dir;
      setProp(doc, sel, 'dir', -o.dir);
    });
});
function remove() {
  if (!sel) return;
  once(() => {
    doc.links = doc.links.filter((l) => ![l.id, l.a, l.b, l.via].includes(sel));
    doc.objects = doc.objects.filter((o) => o.id !== sel);
    sel = null;
    if (!byId(doc, doc.view.graph)) doc.view.graph = doc.objects.find(isBody)?.id || '';
  });
}
function dup() {
  const o = sel && byId(doc, sel);
  if (!o || o.a) return;
  once(() => {
    const q = structuredClone(o);
    q.id = newId();
    q.name = name(o.type);
    doc.objects.push(q);
    place(doc, q, [o.p[0] + (o.r ? o.r * 2.4 : o.size ? o.size[0] * 1.2 : 0.15), o.p[1], o.p[2]]);
    sel = q.id;
  });
}
const at = (i) => rec.frames[Math.max(0, Math.min(rec.frames.length - 1, i))],
  idx = () => Math.round(tp / DT);
function swing(id, f) {
  // cơ năng của vật treo, tính từ vị trí cân bằng
  const l = rec.w.links.find((l) => l.a.id === id || l.b.id === id),
    j = bi(id);
  if (!l || j < 0) return null;
  const b = rec.w.map[id],
    o = l.a === b ? l.b : l.a,
    U = b.m * rec.w.g * l.L;
  return U ? { U, E: 0.5 * b.m * len3(f, j + F.v) ** 2 + b.m * rec.w.g * (f[j + 1] - o.x[1] + l.L) } : null;
}
let worked = '';
function workout() {
  // phần cách tính của mẫu đang mở, tính lại khi thông số đổi
  const e = $('#icalc');
  if (!e?.open) return;
  const k = JSON.stringify([doc.objects, doc.links, doc.env]);
  if (k === worked) return;
  worked = k;
  let h = '';
  try {
    h = rows(WORK[cur.slice(1)](doc), fm);
  } catch {} // người dùng đã xoá vật mà công thức cần
  e.hidden = !h;
  e.lastElementChild.innerHTML = h;
}
function live() {
  workout();
  // vài số đo chính của thí nghiệm, đặt ngay trong bảng thông số
  const e = $('#outs');
  if (!e) return;
  const f = at(idx()),
    h = doc.out
      .map((o) => {
        const [k, id] = o.key.split(':'),
          j = bi(id);
        let v = null,
          u = '',
          n = 2;
        if (k === 'v' && j >= 0) {
          v = len3(f, j + F.v);
          u = 'm/s';
        } else if (k === 'a' && j >= 0) {
          v = len3(f, j + F.a);
          u = 'm/s²';
        } else if (k === 'N' && j >= 0) {
          v = len3(f, j + F.N);
          u = 'N';
        } else if (k === 'f' && j >= 0) {
          v = len3(f, j + F.f);
          u = 'N';
        } else if (k === 'amp' || k === 'E') {
          const e = swing(id, f);
          if (e) {
            const z = swing(id, rec.frames[0]);
            v = k === 'amp' ? (Math.acos(Math.max(-1, 1 - e.E / e.U)) * 180) / Math.PI : z.E > 1e-9 ? (e.E / z.E) * 100 : null;
          }
          n = 1;
          u = k === 'amp' ? '°' : '%';
        } else if (k === 'T') {
          const l = rec.w.links.findIndex((q) => q.id === id);
          if (l >= 0) v = f[rec.w.bodies.length * F.size + l];
          u = 'N';
        } else {
          v = reading(rec.w, probe, o.key);
          u = /range$/.test(o.key) ? 'm' : 's';
          n = 3;
        }
        return `<div><span>${esc(o.label)}</span><b>${v == null && rec.end > 0 ? '<small>đang đo</small>' : vn(v, n)}${v == null ? '' : ' ' + u}</b></div>`;
      })
      .join('');
  if (e.h !== h) e.innerHTML = e.h = h;
}

const bi = (id) => rec.w.bodies.findIndex((b) => b.id === id) * F.size,
  len3 = (d, k) => Math.hypot(d[k], d[k + 1], d[k + 2]);

/* ---------- thanh điều khiển ---------- */
$('#play').onclick = () => {
  if (player.on) {
    if (!playing && player.S.end && player.t >= player.S.end) player.reset();
    return setPlay(!playing);
  }
  if (!doc.objects.some(isBody)) return toast('Kéo một vật từ thư viện vào bàn trước đã.');
  setTool(null);
  setPlay(!playing);
};
$('#rew').onclick = rewind;
$('#next').onclick = () => {
  if (player.on) {
    setPlay(false);
    player.step(1 / 30);
    player.draw();
    return;
  }
  setPlay(false);
  tp += DT * 2;
  while (rec.end < tp && rec.advance()) probe.tick();
  tp = Math.min(tp, rec.end);
  show();
};
$('#time').oninput = (e) => {
  setPlay(false);
  tp = Math.min(rec.end, +e.target.value);
  show();
};
$('#speed').onchange = (e) => {
  speed = +e.target.value;
};
$('#b-tray').onclick = () => {
  tray(!document.body.classList.contains('tray'));
  stage.compose(doc);
  stage.dirty = true;
};
$('#undo').onclick = () => travel(past, future);
$('#redo').onclick = () => travel(future, past);
$('#hint button').onclick = () => {
  doc.hint = '';
  hint('');
  save();
};
$('#title').onchange = (e) => {
  begin();
  doc.title = e.target.value.trim() || 'Thí nghiệm mới';
  commit();
  caption();
};
function showMenu() {
  const v = doc.view,
    sw = (k, n, on, c) =>
      `<label class="sw"><input type="checkbox" data-s="${k}" ${on ? 'checked' : ''}>${n}${c ? `<i style="background:${c}"></i>` : ''}</label>`;
  const S = doc.links.some((l) => !0),
    N = doc.objects.some(
      (o) => isBody(o) && !parent(doc, o.id) && !doc.links.some((l) => [l.a, l.b].includes(o.id) && (l.via || l.type === 'spring')),
    ),
    ok = {
      P: 1,
      v: 1,
      F: 1,
      T: S,
      D: doc.env.rho > 0 || doc.env.fr > 0,
      N,
      f: N && doc.objects.some((o) => o.mu > 0),
      K: doc.objects.some((o) => o.F || o.F0),
    };
  $('#show').innerHTML =
    '<div class="seg" id="cams"><button data-v="home">Phối cảnh</button><button data-v="front">Trước</button><button data-v="top">Trên</button></div>' +
    Object.entries(VEC)
      .filter(([k]) => ok[k])
      .map(([k, x]) => sw('v' + k, x[1], v.vec.includes(k), vcol(k, dark())))
      .join('') +
    '<hr>' +
    sw('strobe', 'Ảnh hoạt nghiệm', v.strobe) +
    sw('trail', 'Vết chuyển động', v.trail);
}
$('#b-show').onclick = () => {
  const s = $('#show');
  s.hidden = !s.hidden;
  $('#b-show').setAttribute('aria-expanded', !s.hidden);
  showMenu();
};
$('#show').onclick = (e) => {
  const b = e.target.closest('[data-v]');
  if (b) {
    stage.view(b.dataset.v);
    stage.dirty = true;
  }
};
$('#show').onchange = (e) => {
  const k = e.target.dataset.s,
    on = e.target.checked,
    v = doc.view;
  if (k[0] === 'v') {
    v.vec = v.vec.filter((x) => x !== k.slice(1));
    if (on) v.vec.push(k.slice(1));
  } else v[k] = on;
  save();
  show();
};
document.addEventListener('pointerdown', (e) => {
  if (!$('#show').hidden && !e.target.closest('#show,#b-show')) {
    $('#show').hidden = true;
    $('#b-show').setAttribute('aria-expanded', false);
  }
});
const board = new Board(stage, {
  dark,
  slow: calm,
  open(d) {
    showBoard(false);
    load(d, { run: true });
  },
  close() {
    showBoard(false);
  },
});
function showBoard(v) {
  setPlay(false);
  snd.roll(0);
  setTool(null);
  document.body.classList.toggle('boarding', v);
  if (v) {
    if (flat.on) setFlat(false);
    board.show();
  } else {
    board.hide();
    stage.size();
    stage.sync(doc);
    show();
  }
}
addEventListener('keydown', (e) => {
  if (board.on) {
    if (e.key === 'Escape') showBoard(false);
    else if (e.key === ' ' && !/BUTTON|INPUT/.test(e.target.tagName)) {
      e.preventDefault();
      board.toggle();
    }
    return;
  }
  if (document.querySelector('dialog[open]')) return;
  const typing = /INPUT|SELECT|TEXTAREA/.test(e.target.tagName) && e.target.type !== 'range' && e.target.type !== 'checkbox',
    c = e.ctrlKey || e.metaKey,
    k = e.key.toLowerCase();
  if (typing) return;
  if (player.on && k !== ' ' && k !== 'r') return;
  if (c && k === 'z') {
    e.preventDefault();
    e.shiftKey ? travel(future, past) : travel(past, future);
  } else if (c && k === 'y') {
    e.preventDefault();
    travel(future, past);
  } else if (c && k === 'd') {
    e.preventDefault();
    dup();
  } else if (c) return;
  else if (k === ' ') {
    if (e.target.tagName === 'BUTTON') return;
    e.preventDefault();
    $('#play').click();
  } else if (k === 'r') rewind();
  else if (k === 'delete' || k === 'backspace') remove();
  else if (k === 'escape') {
    if (tool) setTool(null);
    else {
      sel = null;
      inspect();
    }
  }
});

const SND = (on) => {
  $('#b-snd').innerHTML =
    `<svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9z"/>${on ? '<path d="M16.5 9a4 4 0 0 1 0 6M19 6.5a8 8 0 0 1 0 11"/>' : '<path d="m17 10 4 4M21 10l-4 4"/>'}</svg>`;
  $('#b-snd').setAttribute('aria-pressed', on);
};
snd.on = store.get('ps:snd') !== '0';
SND(snd.on);
$('#b-snd').onclick = () => {
  snd.on = !snd.on;
  store.set('ps:snd', snd.on ? '1' : '0');
  snd.wake();
  SND(snd.on);
};
addEventListener('pointerdown', () => snd.wake(), true);
addEventListener('keydown', () => snd.wake(), true);
/* ---------- chế độ 2D của con lắc đơn ---------- */
const flat = new Flat($('#flat'), {
  state() {
    const p = pend();
    if (!p) return null;
    const f = at(idx()),
      j = bi(p.b.id),
      x = f[j],
      y = f[j + 1],
      n = rec.w.links.findIndex((l) => l.id === p.l.id);
    return {
      q: { L: p.l.len, m: p.b.m, g: doc.env.g, A: (angOf(p.b) * Math.PI) / 180, th: Math.atan2(x - p.o.p[0], p.o.p[1] - y), t: tp },
      sim: { T: reading(rec.w, probe, `body:${p.b.id}:T`), v: len3(f, j + F.v), F: f[rec.w.bodies.length * F.size + n] },
      air: doc.env.rho > 0 || doc.env.fr > 0,
      drag: {
        rho: doc.env.rho || 0,
        fr: doc.env.fr || 0,
        r: p.b.r,
        S: rec.w.map[p.b.id].cda,
        D: len3(f, j + F.D),
        E: swing(p.b.id, f),
        E0: swing(p.b.id, rec.frames[0]),
      },
    };
  },
  dir() {
    const p = pend(),
      f = at(idx()),
      j = bi(p.b.id);
    return f[j + F.v] < 0 ? -1 : 1;
  },
  set(k, v) {
    const p = pend(),
      was = playing;
    if (k === 't') {
      setPlay(false);
      while (rec.end < v && rec.advance()) probe.tick();
      tp = Math.min(rec.end, v);
      show();
      return;
    }
    if (k === 'rho' || k === 'fr') {
      setDrag(k, v);
      commit();
      flat.draw(true);
      return;
    }
    if (k === 'g') setG(v);
    else {
      begin();
      setPlay(false);
      setAny(k === 'L' ? p.l.id : p.b.id, k === 'L' ? 'len' : k === 'A' ? 'ang' : k, v);
      rebuild();
      commit();
    }
    if (was) setPlay(true);
    flat.draw(true);
  },
  drag(v) {
    edit(() => setAng(pend().b, v));
  },
  drop() {
    commit();
    flat.draw(true);
  },
});
flat.on = false;
function setFlat(v) {
  // đổi qua lại giữa cảnh 3D và hình vẽ 2D, cùng một lần chạy
  v = v && !!pend();
  flat.on = v;
  document.body.classList.toggle('flat', v);
  $('#flat').hidden = !v;
  for (const b of document.querySelectorAll('#dim button')) b.setAttribute('aria-pressed', (b.dataset.d === '2') === v);
  if (v) {
    sel = null;
    tray(false);
    if (rec.touched) rewind();
    flat.planets(gList());
    flat.draw(true);
  } else {
    inspect();
    layout();
    stage.compose(doc);
    show();
    stage.dirty = true;
  }
}
const dims = () => {
  $('#dim').hidden = !pend();
  if (flat.on && !pend()) setFlat(false);
  else if (flat.on) {
    flat.planets(gList());
    flat.draw(true);
  }
};
$('#dim').onclick = (e) => {
  const b = e.target.closest('button');
  if (b) setFlat(b.dataset.d === '2');
};
function layout() {
  // chừa chỗ cho các bảng nổi để thí nghiệm luôn nằm giữa vùng trống
  const W = innerWidth,
    dk = $('#dock').offsetHeight,
    wide = W > 1020,
    small = W <= 620;
  document.documentElement.style.setProperty('--dock', dk + 'px');
  const rl = $('#rail').getBoundingClientRect();
  const P = player.on ? $('#tins') : I,
    ih = P.hidden ? 0 : P.offsetHeight,
    seen = ih > 0;
  const clean = document.body.matches('.deck')
    ? [Math.min(60, innerHeight * 0.07), 0, innerHeight * 0.31, 0]
    : document.body.matches('.film')
      ? [innerHeight * 0.18, W * 0.05, innerHeight * 0.13, W * 0.05]
      : null;
  stage.half = document.body.matches('.split');
  stage.inset =
    clean ||
    (player.on && player.T.bare
      ? [small ? 112 : 70, 0, small ? dk + 60 : 40, 0]
      : small
        ? [58, 0, dk + 70 + (rl.height ? rl.height + 8 : ih + 8), 0]
        : [
            player.on ? Math.max(64, $('#cap').getBoundingClientRect().bottom - 34) : 64,
            seen ? P.offsetWidth + 10 : 0,
            dk + (wide ? 60 : 72),
            rl.width ? rl.width + 14 : 0,
          ]);
  document.documentElement.style.setProperty('--split-h', innerHeight - stage.inset[2] + 'px');
  stage.size();
}
{
  const ro = new ResizeObserver(() => {
    layout();
  });
  ro.observe($('#dock'));
  ro.observe(I);
  ro.observe($('#tins'));
}
addEventListener('resize', () => {
  layout();
  if (player.on) player.frame();
});

/* ---------- hộp thoại ---------- */
const D = $('#dlg'),
  X = '<button class="ic x" data-close aria-label="Đóng"><svg viewBox="0 0 24 24"><path d="m6 6 12 12M18 6 6 18"/></svg></button>',
  open = (h) => {
    D.innerHTML = `<div class="in">${X}${h}</div>`;
    if (!D.open) D.showModal();
    return D;
  };
D.addEventListener('click', (e) => {
  if (e.target === D || e.target.closest('[data-close]')) D.close();
});
const pics = new Map();
let kits = [];
function shot(id) {
  // chụp ảnh một bài bằng chính bộ dựng hình, rồi trả sân khấu về như cũ
  const key = id + dark();
  if (pics.has(key)) return pics.get(key);
  if (id[0] === '#') return blank('ΣF = ma');
  const c = { p: stage.cam.position.clone(), t: stage.c.target.clone(), b: stage.box, l: stage.lamp },
    on = player.on;
  if (on) player.K.g.visible = false;
  stage.mark(null, null);
  stage.cam.clearViewOffset();
  stage.cam.aspect = 1.6;
  stage.edges(id[0] === '@');
  let K;
  if (id[0] === '@') {
    const d = clean(SAMPLES.map((f) => f()).find((q) => q.key === id.slice(1))),
      r = new Recorder(d);
    for (let i = 0; i < (d.view.strobe ? 78 : 62); i++) r.advance();
    stage.sync(d);
    stage.frame(r, r.end, { ...d.view, vec: [], comet: true });
    stage.compose(d);
  } else {
    stage.sync(EMPTY);
    K = thumb(stage, TOPICS[id]);
    kits.push(K);
    stage.cam.updateProjectionMatrix();
    fit(stage, TOPICS[id], K);
  }
  stage.r.setPixelRatio(1);
  stage.r.setSize(480, 300, false);
  stage.cam.updateProjectionMatrix();
  stage.U.kR.value = 0;
  stage.r.toneMappingExposure = 1.15;
  stage.r.shadowMap.needsUpdate = true;
  stage.r.render(stage.s, stage.cam);
  const u = stage.r.domElement.toDataURL('image/jpeg', 0.86);
  if (K) K.g.removeFromParent();
  stage.box = c.b;
  stage.size();
  stage.focus();
  stage.cam.position.copy(c.p);
  stage.c.target.copy(c.t);
  stage.c.update();
  stage.edges(!on);
  if (on) {
    stage.sync(EMPTY);
    player.K.g.visible = true;
    player.draw();
  } else {
    stage.sync(doc);
    show();
  }
  stage.lamp = 1;
  stage.dirty = false;
  stage.r.shadowMap.needsUpdate = true;
  stage.shoot();
  pics.set(key, u);
  return u;
}
const nameOf = (id) => {
  if (!id) return ['', ''];
  if (id[0] === '#') return ['Ba định luật Newton', 'Tám tình huống ΣF = ma'];
  if (id[0] === '@') {
    const d = SAMPLES.map((f) => f()).find((q) => q.key === id.slice(1));
    return [d.title, fm(d.formula)];
  }
  return [TOPICS[id].t, fm(TOPICS[id].f)];
};
let grade = +(store.get('ps:grade') || 0);
$('#b-lib').onclick = () => {
  setPlay(false);
  const at = FLAT.find((q) => q.id === cur);
  if (at) grade = COURSE.findIndex(([g]) => g === at.g);
  open(
    `<h2>Chương trình Vật lí THPT</h2><p>${FLAT.length} thí nghiệm theo Chương trình 2018, tự điền thông số và xem cách tính ngay bên cạnh.</p><div class="find"><div class="seg" id="c-tab">${COURSE.map(([g], i) => `<button data-g="${i}">${g}</button>`).join('')}</div><input type="text" id="c-q" placeholder="Tìm bài, ví dụ: giao thoa" aria-label="Tìm bài"></div><div id="c-body"></div><button id="b-ver">Lõi cơ học này chính xác đến đâu?</button>`,
  );
  const body = $('#c-body'),
    plain = (x) => x.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/g, 'd');
  let job = 0;
  const card = (id) => {
    const [t, f] = nameOf(id);
    return `<button data-id="${id}" ${id === cur ? 'aria-current="true"' : ''} class="${['', 'seen', 'solved'][EX.done()[id] || 0]}"><img alt="" src="${pics.get(id + dark()) || blank()}"><b>${esc(t)}</b><span class="fm">${f}</span></button>`;
  };
  const paint = () => {
    const q = plain($('#c-q').value.trim());
    for (const b of $('#c-tab').children) b.setAttribute('aria-pressed', !q && +b.dataset.g === grade);
    const G = q
      ? COURSE.flatMap(([g, C]) => C.map(([c, L]) => [`${g}, ${c}`, L.filter((id) => plain(nameOf(id)[0] + ' ' + c).includes(q))]))
      : COURSE[grade][1];
    body.innerHTML =
      G.filter(([, L]) => L.length)
        .map(([c, L]) => `<h3>${c}</h3><div class="cards">${L.map(card).join('')}</div>`)
        .join('') || '<p>Không có bài nào khớp. Thử từ khóa ngắn hơn.</p>';
    const me = ++job,
      W = [...body.querySelectorAll('[data-id]')].filter((b) => b.dataset.id[0] === '#' || !pics.has(b.dataset.id + dark()));
    const next = () => {
      const b = W.shift();
      if (!b || me !== job || !D.open) return;
      b.querySelector('img').src = shot(b.dataset.id);
      setTimeout(next, 12);
    };
    setTimeout(next, 60);
  };
  paint();
  $('#c-q').oninput = paint;
  $('#c-tab').onclick = (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    grade = +b.dataset.g;
    store.set('ps:grade', grade);
    $('#c-q').value = '';
    paint();
  };
  body.onclick = (e) => {
    const b = e.target.closest('[data-id]');
    if (!b) return;
    D.close();
    openItem(b.dataset.id);
  };
  $('#b-ver').onclick = proof;
};
D.addEventListener('close', () => {
  for (const k of kits) k.free();
  kits = [];
});
$('#c-prev').onclick = () => go(-1);
$('#c-next').onclick = () => go(1);
$('#c-at').onclick = () => $('#b-lib').click();
$('#b-free').onclick = () =>
  load({
    title: 'Bàn lab tự do',
    hint: 'Kéo dụng cụ từ khay bên trái vào bàn. Dùng Dây, Thanh hoặc Lò xo để nối chúng lại.',
    objects: [],
    links: [],
    view: { vec: ['v', 'P'] },
  });
const blank = (tx = '') =>
  'data:image/svg+xml,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 100"><defs><pattern id="a" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M20 0H0V20" fill="none" stroke="${dark() ? '#29434a' : '#c3cfcc'}"/></pattern></defs><rect width="160" height="100" fill="${dark() ? '#0f1b20' : '#eef1ee'}"/><rect width="160" height="100" fill="url(#a)"/>${tx ? `<text x="80" y="58" text-anchor="middle" font-family="Georgia,serif" font-style="italic" font-size="24" fill="${dark() ? '#e8b968' : '#0f3b47'}">${tx}</text>` : ''}</svg>`,
  );
const proof = async () => {
  setPlay(false);
  open(
    `<h2>Kiểm chứng lõi vật lý</h2><p>Mười bài toán có nghiệm chính xác, chạy ngay trên máy bạn bằng đúng lõi mô phỏng của bàn thí nghiệm, bước 1/2400 giây.</p><div class="scroll"><table><thead><tr><th>Bài toán</th><th>Mô phỏng</th><th>Lý thuyết</th><th>Sai lệch</th></tr></thead><tbody></tbody></table></div><p style="margin:14px 0 0">Vật được coi là cứng tuyệt đối. Dây nối vào tâm vật, dây và ròng rọc không khối lượng. Lực cản dùng công thức bậc hai theo tốc độ. Chưa có chất lỏng, vật mềm và ma sát lăn.</p>`,
  );
  const tb = D.querySelector('tbody');
  for (let i = 0; i < CASES.length && D.open; i++) {
    await new Promise((r) => setTimeout(r, 20));
    const r = verify(i);
    tb.insertAdjacentHTML(
      'beforeend',
      `<tr><td>${esc(r.name)}</td><td>${vn(r.got, 4)} ${r.unit}</td><td>${vn(r.want, 4)} ${r.unit}</td><td class="err">${r.err < 1e-5 ? '< 0,001' : vn(r.err * 100, 3)}%</td></tr>`,
    );
  }
};

/* ---------- lưu và chia sẻ ---------- */
$('#b-share').onclick = async () => {
  setPlay(false);
  const code = encode(doc);
  open(
    `<h2>Lưu và chia sẻ</h2><p>Mã thí nghiệm chứa toàn bộ vật, thông số và cách nối. Ai dán mã này vào đây sẽ mở được bản của riêng họ để sửa.</p><textarea id="s-code" readonly aria-label="Mã thí nghiệm"></textarea><div class="act"><button class="pri" id="s-copy">Chép mã</button><button id="s-open">Mở mã khác</button><button id="s-pub">Lưu vào thư viện</button></div><div id="s-in" hidden><textarea id="s-paste" aria-label="Dán mã thí nghiệm" placeholder="Dán mã bắt đầu bằng PS1 hoặc PS2"></textarea><div class="act"><button class="pri" id="s-go">Mở thí nghiệm</button></div></div><h3>Thư viện trên máy này</h3><div class="list" id="s-list"></div>`,
  );
  $('#s-code').value = code;
  $('#s-copy').onclick = async () => {
    try {
      await navigator.clipboard.writeText(code);
      toast('Đã chép mã thí nghiệm');
    } catch {
      $('#s-code').select();
      toast('Nhấn Ctrl+C để chép mã đang chọn');
    }
  };
  $('#s-open').onclick = () => {
    $('#s-in').hidden = false;
    $('#s-paste').focus();
  };
  $('#s-go').onclick = () => {
    const s = $('#s-paste').value;
    if (/^\s*PS2\./.test(s)) {
      if (!EX.code(s)) return toast('Mã này không đọc được.');
      return D.close();
    }
    try {
      const d = decode(s);
      D.close();
      load(d, { run: true });
    } catch (e) {
      toast(e.message);
    }
  };
  $('#s-pub').onclick = () => {
    try {
      library.add({ title: doc.title, code, n: doc.objects.length });
      toast('Đã lưu vào thư viện');
      gallery();
    } catch {
      toast('Trình duyệt không cho lưu. Hãy chép mã để giữ lại.');
    }
  };
  gallery();
};
function gallery() {
  const e = $('#s-list'),
    L = library.list();
  e.innerHTML =
    L.map(
      (d, i) =>
        `<div class="row"><button data-i="${i}">${esc(d.title || 'Không tên')}<span>${Number(d.n) || 0} vật, ${new Date(Number(d.at) || 0).toLocaleDateString('vi-VN')}</span></button><button class="ic" data-del="${i}" aria-label="Xóa ${esc(d.title || 'Không tên')}" title="Xóa"><svg viewBox="0 0 24 24"><path d="m6 6 12 12M18 6 6 18"/></svg></button></div>`,
    ).join('') || 'Chưa có thí nghiệm nào.';
  e.onclick = (q) => {
    const b = q.target.closest('button');
    if (!b) return;
    if (b.dataset.del) {
      library.remove(L[+b.dataset.del].id);
      gallery();
      return;
    }
    try {
      const d = decode(L[+b.dataset.i].code);
      D.close();
      load(d, { run: true });
    } catch (x) {
      toast(x.message);
    }
  };
}

/* ---------- khởi động ---------- */
// nhớ nấc chất lượng hợp với máy này để lần sau mượt ngay từ đầu
stage.onlevel = (l) => store.set('ps:level', String(l));
const LK = new Look({
  el: $('#look'),
  btn: $('#b-room'),
  load: savedLook(),
  save: (o) => store.set('ps:look', JSON.stringify(o)),
  on(flip, bg) {
    if (bg) pics.clear();
    if (flip) theme();
    else light();
  },
});
/* ---------- các chế độ khám phá sâu ---------- */
const sample = () => cur?.[0] === '@' && WORK[cur.slice(1)];
const EX = new Extras({
  stage,
  player,
  snd,
  store,
  toast,
  setPlay,
  rewind,
  layout,
  hint,
  openItem,
  open,
  vn: (v) => String(+(+v).toPrecision(4)).replace('.', ',').replace('-', '−'),
  dark,
  LK,
  LOOKS,
  COURSE,
  FLAT,
  TOPICS,
  nameOf,
  get cur() {
    return cur;
  },
  get playing() {
    return playing;
  },
  sky: () => enter(null, EX.T),
  speed(v) {
    const e = $('#speed'),
      L = [...e.options].map((o) => +o.value);
    e.value = String(L.reduce((a, b) => (Math.abs(Math.log(b / v)) < Math.abs(Math.log(a / v)) ? b : a))).replace(/^0/, '');
    e.dispatchEvent(new Event('change', { bubbles: true }));
  },
  frame: () => (player.on ? player.frame() : stage.compose(doc)),
  /** Tựa đề, công thức và số đo hiện tại, dùng cho trình chiếu và quay phim. */
  info() {
    if (player.on) return { title: player.T.t, f: player.T.f, fh: fm(player.T.f), hint: player.T.hint, out: player.S.out(player.t) };
    return { title: doc.title, f: doc.formula || '', fh: fm(doc.formula || ''), hint: doc.hint, out: outs() };
  },
  calc() {
    if (player.on) return player.S.calc?.(player.t) || [];
    try {
      return sample() ? sample()(doc) : [];
    } catch {
      return [];
    }
  },
  async save(blob, name) {
    const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: name });
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 3e4);
  },
});
const outs = () =>
  [...document.querySelectorAll('#outs div')]
    .map((e) => [e.querySelector('span')?.textContent || '', e.querySelector('b')?.textContent || '', ''])
    .filter((q) => q[1]);
function start() {
  let d,
    own = false;
  try {
    d = JSON.parse(store.get('ps:doc'));
    own = !!d;
  } catch {}
  try {
    load(d || SAMPLES[0](), { keep: false, run: !own });
  } catch {
    load(SAMPLES[0](), { keep: false, run: true });
  }
  const last = store.get('ps:item');
  if (last && Object.hasOwn(TOPICS, last)) enter(last);
  else {
    const q = SAMPLES.map((f) => f()).find((q) => q.title === doc.title);
    if (q && FLAT.some((e) => e.id === '@' + q.key)) cur = '@' + q.key;
  }
  theme();
  caption();
  requestAnimationFrame(loop);
  requestAnimationFrame(() => $('#boot').classList.add('off'));
}
start();
if (location.hostname === 'localhost')
  window.__lab = {
    X: EX,
    player,
    openItem,
    FLAT,
    TOPICS,
    leave,
    stage,
    get doc() {
      return doc;
    },
    get rec() {
      return rec;
    },
    get tp() {
      return tp;
    },
    flat,
    setFlat,
    get hand() {
      return hand;
    },
    load,
    SAMPLES,
    board,
    showBoard,
    setPlay,
    rewind,
    go(t) {
      setPlay(false);
      while (rec.end < t && rec.advance()) probe.tick();
      tp = t;
      show();
    },
  };
