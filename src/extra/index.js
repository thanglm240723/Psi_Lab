// Các chế độ khám phá sâu, gom trong một nút: giải bài, so sánh, ngưng đọng, trình chiếu, nghe, quay phim, ra lệnh, bầu trời.
import { fm } from '../topics/kit.js';
import { Hear, VOICE } from './hear.js';
import { QUIZ, ask } from './quiz.js';
import { canvas, compose, record } from './film.js';
import { sky } from './sky.js';

const $ = (s) => document.querySelector(s),
  esc = (s) => String(s).replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';'),
  plain = (x) => x.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/g, 'd'),
  wait = (ms) => new Promise((r) => setTimeout(r, ms));

export class Extras {
  constructor(app) {
    this.app = app;
    this.warp = 1; // nhân vào tốc độ thời gian
    this.hear = new Hear(app.snd);
    this.T = sky({ COURSE: app.COURSE, FLAT: app.FLAT, nameOf: app.nameOf, done: () => this.done(), open: (id) => app.openItem(id) });
    const m = $('#more');
    $('#b-more').onclick = () => this.menu(m.hidden);
    m.onclick = (e) => {
      const b = e.target.closest('[data-x]');
      if (!b) return;
      this.menu(false);
      this.run(b.dataset.x);
    };
    document.addEventListener('pointerdown', (e) => {
      if (!m.hidden && !e.target.closest('#more,#b-more')) this.menu(false);
    });
    $('#b-sky').onclick = () => app.sky();
    $('#b-find').onclick = () => this.palette();
    addEventListener('keydown', (e) => this.key(e), true);
    $('#deck').addEventListener('click', (e) => {
      const b = e.target.closest('[data-d]');
      if (b) this.turn(b.dataset.d);
    });
    $('#split').addEventListener('click', (e) => {
      if (e.target.closest('button')) this.compare(false);
    });
    document.addEventListener('fullscreenchange', () => {
      if (!document.fullscreenElement && this.deck && this.full) this.present(false);
    });
  }
  /* ---------- tiến độ ---------- */
  done() {
    try {
      return JSON.parse(this.app.store.get('ps:done')) || {};
    } catch {
      return {};
    }
  }
  mark(id, lv = 1) {
    const D = this.done();
    if ((D[id] || 0) >= lv) return;
    D[id] = lv;
    this.app.store.set('ps:done', JSON.stringify(D));
  }
  /* ---------- nút và phím ---------- */
  list() {
    const a = this.app,
      id = a.player.on ? a.cur : null,
      L = [];
    if (id && QUIZ[id]) L.push(['quiz', 'Giải bài', 'Máy ra đề, mô phỏng chấm', 'G']);
    if (id) L.push(['compare', this.cmp ? 'Tắt so sánh' : 'So sánh', 'Hai bản cạnh nhau, chạy cùng lúc', 'C']);
    L.push(['freeze', 'Ngưng đọng', 'Dừng thời gian, bay quanh thí nghiệm', 'F']);
    L.push(['present', 'Trình chiếu', 'Toàn màn hình, từng bước lời giải', 'P']);
    if (id && VOICE[id]) L.push(['hear', this.hear.on ? 'Tắt tiếng' : 'Nghe', VOICE[id][0], 'N']);
    L.push(['film', 'Quay phim', '8 giây, có tựa đề và số đo', '']);
    L.push(['poster', 'Chụp áp phích', 'Ảnh 1920 × 1080', '']);
    if (id) L.push(['code', 'Chép mã bài này', 'Gửi cho người khác đúng thông số', '']);
    return L;
  }
  menu(v) {
    const m = $('#more');
    m.hidden = !v;
    $('#b-more').setAttribute('aria-expanded', v);
    if (v)
      m.innerHTML = this.list()
        .map(([k, t, d, key]) => `<button data-x="${k}"><b>${t}</b><span>${d}</span>${key ? `<kbd>${key}</kbd>` : ''}</button>`)
        .join('');
  }
  run(k) {
    const f = {
      quiz: () => this.quiz(),
      compare: () => this.compare(!this.cmp),
      freeze: () => this.freeze(),
      present: () => this.present(true),
      hear: () => this.listen(!this.hear.on),
      film: () => this.film(),
      poster: () => this.poster(),
      code: () => this.share(),
    }[k];
    f?.();
  }
  key(e) {
    const c = e.ctrlKey || e.metaKey,
      k = e.key.toLowerCase();
    if (c && k === 'k') {
      e.preventDefault();
      if (!this.busy && !this.deck) this.palette();
      return;
    }
    if (this.deck) {
      const d = { arrowright: 'next', pagedown: 'next', enter: 'next', arrowleft: 'prev', pageup: 'prev', escape: 'exit' }[k];
      if (d) {
        e.preventDefault();
        e.stopPropagation();
        this.turn(d);
      }
      return;
    }
    if (c || e.altKey || $('dialog[open]') || (/INPUT|SELECT|TEXTAREA/.test(e.target.tagName) && e.target.type !== 'range')) return;
    const q = this.list().find((x) => x[3].toLowerCase() === k);
    if (q && !document.body.matches('.boarding,.flat,.sky')) this.run(q[0]);
    else if (k === 'escape') {
      if (this.q) this.endQuiz();
      else if (this.cmp) this.compare(false);
    }
  }
  /** Gọi khi rời bài đang mở. */
  clear() {
    if (this.deck) this.present(false);
    if (this.q) this.endQuiz();
    if (this.cmp) this.compare(false);
    this.listen(false);
    this.menu(false);
    this.fz = null;
    this.warp = 1;
    this.app.stage.c.enabled = true;
  }
  /** Mỗi khung hình. */
  tick(dt, run) {
    const { stage: s, player: P } = this.app;
    if (this.fz) {
      const f = this.fz;
      f.t += dt;
      const u = Math.min(1, f.t / f.T),
        e = Math.min(1, f.t / 0.35, (f.T - f.t) / 0.5);
      this.warp = 1 - 0.975 * Math.max(0, e);
      this.orbit(f, 0.82 * Math.sin(u * Math.PI * 2) * Math.sin(u * Math.PI) ** 0.5);
      if (u === 1) {
        this.fz = null;
        this.warp = 1;
        s.c.enabled = true;
      }
    } else if (this.deck) {
      this.deck.t += dt;
      this.orbit(this.deck, 0.3 * Math.sin(this.deck.t * 0.22));
    }
    if (P.on) this.hear.tick(this.app.cur, P.p, P.S, P.t, run);
    if (this.deck && performance.now() - (this.deck.at || 0) > 250) this.slide();
  }
  orbit(o, a) {
    const s = this.app.stage,
      d = a - (o.a || 0);
    o.a = a;
    const p = s.cam.position.sub(s.c.target);
    p.applyAxisAngle(s.cam.up, d);
    s.cam.position.add(s.c.target);
    s.dirty = true;
  }
  /* ---------- ngưng đọng ---------- */
  freeze(T = 6.5) {
    const a = this.app;
    if (this.fz) return;
    a.stage.goal = null;
    a.stage.c.enabled = false;
    if (!a.playing) a.setPlay(true);
    this.fz = { t: 0, T };
  }
  listen(v) {
    if (v === this.hear.on) return;
    this.hear.set(v);
  }
  /* ---------- so sánh ---------- */
  compare(v) {
    const { player: P, layout } = this.app;
    if (v === !!this.cmp) return;
    if (v && this.q) this.endQuiz();
    this.cmp = v;
    P.compare(v);
    document.body.classList.toggle('split', v);
    $('#split').hidden = !v;
    layout();
    P.frame();
    P.draw();
    P.read(true);
    if (v) this.app.hint('Bên trái giữ nguyên thông số lúc này. Chỉnh bảng bên phải để thấy khác biệt.');
    this.app.setPlay(true);
  }
  /* ---------- giải bài ---------- */
  quiz() {
    const { player: P, cur, toast } = this.app;
    if (this.cmp) this.compare(false);
    const q = ask(cur, P.T);
    if (!q) return toast('Bài này chưa ra được đề. Hãy thử lại.');
    this.q = q;
    q.tries = 0;
    P.p = { ...q.p, [q.key]: P.def(P.T)[q.key] };
    P.build();
    P.panel();
    P.draw();
    document.body.classList.add('quiz');
    P.el.querySelectorAll('[data-k]').forEach((e) => {
      const r = e.closest('.row');
      r.classList.toggle('ask', e.dataset.k === q.key);
      e.disabled = true;
    });
    const win = +(this.app.store.get('ps:streak') || 0),
      u = q.q[2],
      el = document.createElement('div');
    el.id = 'quiz';
    el.innerHTML = `<p>Các thông số bên dưới giữ nguyên. Tìm <b>${esc(q.q[1].toLowerCase())}</b> để <b>${esc(q.name.toLowerCase())}</b> bằng <b class="goal">${fm(q.goal, true)} ${q.unit}</b>.</p>
      <form><label><input type="text" inputmode="decimal" autocomplete="off" aria-label="Đáp số" placeholder="Đáp số"><i>${u}</i></label><button class="pri">Chấm bài</button></form>
      <div class="say" role="status">${win ? `Đang đúng liên tiếp ${win} câu.` : 'Lệch không quá 2% được tính là đúng.'}</div>
      <div class="act"><button type="button" data-q="new">Câu khác</button><button type="button" data-q="key">Xem lời giải</button><button type="button" data-q="end">Thoát</button></div>`;
    P.el.querySelector('.hd').after(el);
    P.el.scrollTop = 0;
    el.querySelector('form').onsubmit = (e) => {
      e.preventDefault();
      this.answer(el.querySelector('input').value);
    };
    el.onclick = (e) => {
      const k = e.target.closest('[data-q]')?.dataset.q;
      if (k === 'new') this.quiz();
      if (k === 'end') this.endQuiz();
      if (k === 'key') this.reveal(false);
    };
    this.app.layout();
    el.querySelector('input').focus({ preventScroll: true });
    this.app.setPlay(true);
  }
  answer(s) {
    const q = this.q,
      { player: P, store } = this.app,
      say = P.el.querySelector('#quiz .say'),
      x = parseFloat(String(s).trim().replace(/\s/g, '').replace(',', '.'));
    if (q.over) return this.quiz();
    if (!Number.isFinite(x)) return (say.textContent = 'Hãy nhập một con số, ví dụ 1,25.');
    if (x < q.q[3] || x > q.q[4])
      return (say.textContent = `Đáp số nằm trong khoảng ${this.app.vn(q.q[3])} đến ${this.app.vn(q.q[4])} ${q.q[2]}. Kiểm tra lại đơn vị.`);
    const r = q.check(x);
    P.p[q.key] = x;
    P.build();
    P.draw();
    q.tries++;
    if (r.ok) {
      const w = q.seen ? 0 : +(store.get('ps:streak') || 0) + 1;
      store.set('ps:streak', w);
      this.mark(this.app.cur, 2);
      this.reveal(true, w);
      this.app.snd.hit?.('steel', 0.03, 1, 0.3);
    } else {
      store.set('ps:streak', 0);
      say.innerHTML = `Chưa đúng. Với ${esc(this.app.vn(x))} ${q.q[2]}, mô phỏng cho ${esc(r.label.toLowerCase())} ${fm(r.got, true)} ${q.unit}, cần ${fm(q.goal, true)} ${q.unit}.`;
      P.el.querySelector('#quiz').classList.remove('bad');
      void P.el.offsetWidth;
      P.el.querySelector('#quiz').classList.add('bad');
    }
  }
  reveal(ok, w) {
    const q = this.q,
      { player: P } = this.app,
      el = P.el.querySelector('#quiz');
    if (q.over) return;
    q.over = true;
    if (!ok) {
      this.app.store.set('ps:streak', 0);
      P.p[q.key] = q.ans;
      P.build();
      P.draw();
    }
    document.body.classList.add('solved');
    P.open = true;
    P.el.querySelector('#tcalc').open = true;
    el.classList.add(ok ? 'good' : 'shown');
    el.querySelector('form input').value = this.app.vn(P.p[q.key]);
    el.querySelector('form input').readOnly = true;
    el.querySelector('form .pri').textContent = 'Câu tiếp theo';
    el.querySelector('.say').innerHTML = ok
      ? `<b>Chính xác.</b> ${w > 1 ? `Đúng liên tiếp ${w} câu.` : 'Ngôi sao của bài này đã sáng trắng.'}`
      : `Đáp số là ${esc(this.app.vn(q.ans))} ${q.q[2]}. Cách tính ở ngay dưới.`;
    el.querySelector('[data-q=key]').hidden = true;
    P.read(true);
    this.app.layout();
  }
  endQuiz() {
    this.q = null;
    document.body.classList.remove('quiz', 'solved');
    const P = this.app.player;
    if (!P.on) return;
    P.panel();
    P.draw();
    this.app.layout();
  }
  /* ---------- trình chiếu ---------- */
  slides() {
    const a = this.app,
      i = a.info();
    return [
      { big: i.title, f: i.fh, s: '' },
      ...(i.hint ? [{ ask: i.hint }] : []),
      ...a.calc().map(([l, f, s, r]) => ({ l, f: fm(f), s: s && fm(s), eq: s && !s.includes('='), r: r && fm(String(r), true) })),
    ];
  }
  async present(v) {
    const a = this.app;
    if (!v) {
      if (!this.deck) return;
      this.deck = null;
      document.body.classList.remove('deck');
      $('#deck').hidden = true;
      a.stage.c.enabled = true;
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
      a.layout();
      a.frame();
      return;
    }
    if (this.q) this.endQuiz();
    if (this.cmp) this.compare(false);
    this.fz = null;
    this.warp = 1;
    this.deck = { i: 0, t: 0 };
    document.body.classList.add('deck');
    $('#deck').hidden = false;
    this.slide(true);
    this.full = false;
    try {
      await document.documentElement.requestFullscreen();
      this.full = true;
    } catch {} // trang nhúng có thể không cho toàn màn hình, vẫn chiếu được
    if (!this.deck) return;
    await wait(80);
    a.layout();
    a.frame();
    a.setPlay(true);
  }
  turn(d) {
    const D = this.deck;
    if (!D) return;
    if (d === 'exit') return this.present(false);
    const n = this.slides().length,
      j = D.i + (d === 'next' ? 1 : -1);
    if (j < 0) return;
    if (j >= n) return this.present(false);
    D.i = j;
    this.slide(true);
  }
  slide(anim) {
    const D = this.deck,
      L = this.slides(),
      q = L[Math.min(D.i, L.length - 1)],
      b = $('#deck .body'),
      h = q.big
        ? `<h2>${esc(q.big)}</h2><p class="fm f">${q.f}</p>`
        : q.ask
          ? `<h2 class="q">${esc(q.ask)}</h2>`
          : `<h3>${q.l}</h3><p class="fm f">${q.f}</p>${q.s ? `<p class="fm s">${q.eq ? '= ' : ''}${q.s}</p>` : ''}${q.r ? `<p class="r">${q.r}</p>` : ''}`;
    D.at = performance.now();
    if (D.h !== h) b.innerHTML = D.h = h;
    if (anim) {
      b.classList.remove('in');
      void b.offsetWidth;
      b.classList.add('in');
    }
    $('#deck .pg').textContent = `${D.i + 1}/${L.length}`;
    $('#deck [data-d=prev]').disabled = !D.i;
  }
  /* ---------- quay phim, áp phích ---------- */
  async studio(f) {
    // dọn giao diện, canh lại khung rồi trả về như cũ
    const a = this.app;
    if (this.busy) return;
    if (this.q) this.endQuiz();
    if (this.cmp) this.compare(false);
    this.busy = true;
    document.body.classList.add('film');
    a.layout();
    a.frame();
    await document.fonts.ready;
    try {
      await f();
    } catch (e) {
      a.toast(e.message || 'Không ghi được. Hãy thử lại.');
    }
    a.stage.after = null;
    this.busy = false;
    document.body.classList.remove('film');
    a.layout();
    a.frame();
  }
  film() {
    const a = this.app;
    return this.studio(async () => {
      const c = canvas(1280, 720),
        g = c.getContext('2d'),
        shot = () => compose(g, a.stage.r.domElement, a.info(), a.dark());
      a.rewind();
      a.setPlay(true);
      a.stage.after = shot;
      a.stage.dirty = true;
      await wait(120);
      const stop = record(c),
        pill = $('#rec');
      pill.hidden = false;
      try {
        for (let i = 8; i > 0; i--) {
          pill.textContent = `Đang quay, còn ${i} giây`;
          if (i === 6) this.freeze(5);
          await wait(1000);
        }
      } finally {
        pill.hidden = true;
      }
      const b = await stop();
      await a.save(b, `${plain(a.info().title).replace(/[^a-z0-9]+/g, '-')}.${b.type.includes('mp4') ? 'mp4' : 'webm'}`);
      a.toast('Đã quay xong');
    });
  }
  poster() {
    const a = this.app;
    return this.studio(async () => {
      const c = canvas(1920, 1080);
      await new Promise((ok) => {
        a.stage.after = () => {
          compose(c.getContext('2d'), a.stage.r.domElement, a.info(), a.dark());
          a.stage.after = null;
          ok();
        };
        a.stage.dirty = true;
      });
      const b = await new Promise((r) => c.toBlob(r, 'image/png'));
      await a.save(b, `${plain(a.info().title).replace(/[^a-z0-9]+/g, '-')}.png`);
      a.toast('Đã chụp áp phích');
    });
  }
  /* ---------- mã một bài ---------- */
  async share() {
    const { cur, player: P, toast } = this.app,
      code = 'PS2.' + btoa(JSON.stringify({ i: cur, p: P.p })).replace(/=+$/, '');
    try {
      await navigator.clipboard.writeText(code);
      toast('Đã chép mã. Người nhận mở ô Tìm và ra lệnh rồi dán vào.');
    } catch {
      this.palette(code);
    }
  }
  code(s) {
    const { player: P, TOPICS, openItem } = this.app;
    try {
      const d = JSON.parse(atob(s.trim().slice(4))),
        T = Object.hasOwn(TOPICS, d.i) && TOPICS[d.i];
      if (!T) throw 0;
      openItem(d.i);
      for (const [k, v] of Object.entries(d.p || {})) P.put(k, v);
      return true;
    } catch {
      return false;
    }
  }
  /* ---------- tìm và ra lệnh ---------- */
  guess(s) {
    // hiểu các câu như "bước sóng 650", "mở giao thoa", "chậm 4 lần"
    const a = this.app,
      P = a.player,
      q = plain(s).trim(),
      R = [];
    if (/^PS2\./.test(s.trim()))
      return [['Mở bài từ mã', 'Đúng thông số người gửi đã đặt', () => this.code(s) || a.toast('Mã này không đọc được.')]];
    const m = /^(.*?)[\s=:]*([−-]?\d+(?:[.,]\d+)?)\s*\D*$/.exec(q),
      hit = (name, w) => w.every((t) => plain(name).includes(t));
    if (m && P.on && m[1].trim()) {
      const v = parseFloat(m[2].replace('−', '-').replace(',', '.')),
        w = m[1]
          .replace(/^(dat|chinh|cho|tang|giam)\s+/, '')
          .replace(/\s+(len|xuong|bang|la|thanh)\s*$/, '')
          .split(/\s+/)
          .filter(Boolean);
      for (const e of P.T.p)
        if (!Array.isArray(e[2]) && hit(e[1], w)) {
          const c = Math.max(e[3], Math.min(e[4], v));
          R.push([
            `Đặt ${e[1].toLowerCase()} = ${a.vn(c)} ${e[2]}`,
            c !== v ? `Giới hạn ${a.vn(e[3])} đến ${a.vn(e[4])}` : 'Thông số của bài đang mở',
            () => P.put(e[0], c),
          ]);
        }
      if (/^(cham|nhanh)/.test(m[1])) {
        const f = /^cham/.test(m[1]) ? 1 / v : v;
        R.push([`Chạy ${/^cham/.test(m[1]) ? 'chậm' : 'nhanh'} ${a.vn(v)} lần`, 'Tốc độ thời gian', () => a.speed(f)]);
      }
    }
    const w = q
        .replace(/^(mo|xem|tim)\s+/, '')
        .split(/\s+/)
        .filter(Boolean),
      C = [
        ['Chạy', '', () => a.setPlay(true)],
        ['Dừng', '', () => a.setPlay(false)],
        ['Về đầu', '', () => a.rewind()],
        ['Bầu trời Vật lí', 'Bản đồ toàn bộ thí nghiệm', () => a.sky()],
        ['Bàn lab tự do', 'Tự dựng thí nghiệm cơ học', () => $('#b-free').click()],
        ['Phông nền và ánh sáng', 'Chọn nền, chỉnh độ sáng', () => a.LK.show(true)],
        ...(w.length
          ? [
              ...Object.entries(a.LOOKS).map(([id, q]) => [`Nền ${q[0].toLowerCase()}`, 'Đổi phông nền', () => a.LK.pick(id)]),
              ['Sáng hơn', 'Độ sáng chung', () => a.LK.set({ v: { ...a.LK.o.v, exp: (a.LK.o.v.exp ?? 100) + 20 } })],
              ['Tối hơn', 'Độ sáng chung', () => a.LK.set({ v: { ...a.LK.o.v, exp: (a.LK.o.v.exp ?? 100) - 20 } })],
            ]
          : []),
        ...(document.body.matches('.sky') ? [] : this.list().map((x) => [x[1], x[2], () => this.run(x[0])])),
      ];
    if (P.on && w.length)
      for (const e of P.T.p)
        if (Array.isArray(e[2]))
          for (const [v, t] of e[2])
            if (hit(e[1] + ' ' + t, w)) R.push([`${e[1]}: ${t}`, 'Lựa chọn của bài đang mở', () => P.put(e[0], v)]);
    for (const c of C) if (w.length && hit(c[0] + ' ' + c[1], w)) R.push(c);
    for (const f of a.FLAT) {
      const [t] = a.nameOf(f.id);
      if (!w.length ? R.length < 0 : hit(`${t} ${f.c} ${f.g}`, w)) R.push([t, `${f.g}, ${f.c}`, () => a.openItem(f.id)]);
    }
    if (!w.length) {
      R.push(...C.slice(3));
      if (P.on)
        for (const e of P.T.p.slice(0, 3))
          if (!Array.isArray(e[2]))
            R.unshift([`${e[1]} ${a.vn(P.p[e[0]])}`, `Gõ tên và số để đổi, đơn vị ${e[2] || 'không có'}`, null, `${e[1].toLowerCase()} `]);
    }
    return R.slice(0, 9);
  }
  palette(text = '') {
    const D = this.app.open(
      `<h2 class="sr">Tìm và ra lệnh</h2><input type="text" id="k-in" autocomplete="off" spellcheck="false" aria-label="Tìm bài hoặc ra lệnh" placeholder="Tìm bài, hoặc gõ: bước sóng 650, chậm 4 lần"><div id="k-list" role="listbox"></div>`,
    );
    D.classList.add('cmd');
    D.addEventListener('close', () => D.classList.remove('cmd'), { once: true });
    const I = $('#k-in');
    let R = [],
      j = 0;
    const paint = () => {
        $('#k-list').innerHTML =
          R.map(
            ([t, d], i) => `<button role="option" aria-selected="${i === j}" data-i="${i}"><b>${esc(t)}</b><span>${esc(d)}</span></button>`,
          ).join('') || '<p>Không hiểu câu này. Thử tên bài, hoặc tên thông số kèm một con số.</p>';
        $('#k-list [aria-selected=true]')?.scrollIntoView({ block: 'nearest' });
      },
      upd = () => {
        R = this.guess(I.value);
        j = 0;
        paint();
      },
      go = (i) => {
        const r = R[i];
        if (!r) return;
        if (!r[2]) {
          I.value = r[3];
          I.focus();
          return upd();
        }
        D.close();
        r[2]();
      };
    I.oninput = upd;
    I.onkeydown = (e) => {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        j = (j + (e.key === 'ArrowDown' ? 1 : R.length - 1)) % Math.max(1, R.length);
        paint();
      } else if (e.key === 'Enter') {
        e.preventDefault();
        go(j);
      }
    };
    $('#k-list').onclick = (e) => {
      const b = e.target.closest('[data-i]');
      if (b) go(+b.dataset.i);
    };
    I.value = text;
    if (text) I.select();
    upd();
    I.focus();
  }
}
