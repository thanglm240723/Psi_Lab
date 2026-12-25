// Chế độ 2D của con lắc đơn: hình vẽ phẳng bám theo mô phỏng, và cách tính từng đại lượng có thay số.
export function calc({ L, m, g, A, th }) {
  // A: góc thả, th: góc hiện tại (radian). Bỏ qua lực cản, thả từ trạng thái nghỉ.
  const c = Math.cos(th),
    s = Math.sin(th),
    v2 = Math.max(0, 2 * g * L * (c - Math.cos(A))),
    v = Math.sqrt(v2),
    T0 = 2 * Math.PI * Math.sqrt(L / g),
    k = 1 + (A * A) / 16 + (11 * A ** 4) / 3072,
    at = -g * s,
    an = v2 / L;
  return {
    T0,
    k,
    T: T0 * k,
    w0: Math.sqrt(g / L),
    s: L * th,
    x: L * s,
    h: L * (1 - c),
    v,
    vm: Math.sqrt(2 * g * L * (1 - Math.cos(A))),
    at,
    an,
    a: Math.hypot(at, an),
    P: m * g,
    Pt: -m * g * s,
    Pn: m * g * c,
    F: m * g * c + (m * v2) / L,
    Fn: (m * v2) / L,
    Wd: (m * v2) / 2,
    Wt: m * g * L * (1 - c),
    W: m * g * L * (1 - Math.cos(A)),
  };
}
const N = (v, d = 3) =>
    v == null || !Number.isFinite(v)
      ? '–'
      : v
          .toFixed(d)
          .replace(/^-(0\.?0*)$/, '$1')
          .replace('-', '−')
          .replace('.', ','),
  raw = (v) => String(+v.toFixed(4)).replace('-', '−').replace('.', ',');
const i = (s) => `<i>${s}</i>`,
  sb = (a, b) => `<i>${a}</i><sub>${b}</sub>`,
  fr = (a, b) => `<span class="fr"><span>${a}</span><span>${b}</span></span>`,
  rt = (s) => `<span class="rt">${s}</span>`,
  sq = (s) => `${s}<sup>2</sup>`;
const th0 = sb('θ', '0');
export const TABS = { T: 'Chu kì', x: 'Vị trí', v: 'Vận tốc', F: 'Lực', W: 'Năng lượng', D: 'Tắt dần' };

export function lesson(tab, q, c, sim, dr) {
  // mỗi bước: tên, công thức, thay số, kết quả
  const { L, m, g, A, th, t } = q,
    Ld = raw(L),
    gd = raw(g),
    md = raw(m),
    a = N((th * 180) / Math.PI, 1) + '°',
    a0 = raw(Math.abs((A * 180) / Math.PI)) + '°',
    cs = `cos ${th < 0 ? `(${a})` : a}`,
    sn = `sin ${th < 0 ? `(${a})` : a}`;
  if (tab === 'T')
    return [
      ['Đổi góc thả sang radian', `${th0} (rad) = ${th0} (độ) · ${fr('π', '180°')}`, `${a0} · ${fr('π', '180°')}`, N(Math.abs(A)) + ' rad'],
      ['Chu kì khi góc nhỏ', `${sb('T', '0')} = 2π${rt(fr(i('L'), i('g')))}`, `2π${rt(fr(Ld, gd))}`, N(c.T0) + ' s'],
      [
        'Hiệu chỉnh vì góc thả lớn',
        `${i('T')} = ${sb('T', '0')}(1 + ${fr(`${sq(th0)}`, '16')} + ${fr(`11${th0}<sup>4</sup>`, '3072')})`,
        `${N(c.T0)} · ${N(c.k, 4)}`,
        N(c.T) + ' s',
        1,
      ],
      ['Tần số', `${i('f')} = ${fr('1', i('T'))}`, fr('1', N(c.T)), N(1 / c.T) + ' Hz'],
      ['Số dao động đã thực hiện', `${i('N')} = ${fr(i('t'), i('T'))}`, fr(N(t, 2), N(c.T)), N(t / c.T, 2)],
      {
        note:
          sim.T == null
            ? 'Chạy thêm để mô phỏng đo được chu kì, rồi so với công thức.'
            : `Mô phỏng đo được <b>${N(sim.T)} s</b>, lệch công thức ${N(Math.abs(c.T / sim.T - 1) * 100, 2)}%.`,
      },
      { note: 'Khối lượng không có trong công thức, nên đổi m thì chu kì không đổi.' },
    ];
  if (tab === 'x')
    return [
      ['Góc lệch lúc này, giải bằng mô phỏng', `${i('θ')}″ = −${fr(i('g'), i('L'))} sin ${i('θ')}`, a, N(th) + ' rad'],
      ['Li độ cung', `${i('s')} = ${i('Lθ')}`, `${Ld} · ${th < 0 ? `(${N(th)})` : N(th)}`, N(c.s) + ' m', 1],
      ['Toạ độ ngang', `${i('x')} = ${i('L')} sin ${i('θ')}`, `${Ld} · ${sn}`, N(c.x) + ' m'],
      ['Độ cao so với vị trí cân bằng', `${i('h')} = ${i('L')}(1 − cos ${i('θ')})`, `${Ld}(1 − ${cs})`, N(c.h) + ' m'],
      [
        'Nếu dùng công thức góc nhỏ',
        `${i('θ')} ≈ ${th0} cos(${sb('ω', '0')}${i('t')})`,
        `${raw((A * 180) / Math.PI)}° · cos(${N(c.w0)} · ${N(t, 2)})`,
        N((A * Math.cos(c.w0 * t) * 180) / Math.PI, 1) + '°',
      ],
      { note: 'Góc thả càng lớn, công thức góc nhỏ càng lệch dần so với góc thật theo thời gian.' },
    ];
  if (tab === 'v')
    return [
      [
        'Tốc độ lúc này',
        `${i('v')} = ${rt(`2${i('gL')}(cos ${i('θ')} − cos ${th0})`)}`,
        rt(`2 · ${gd} · ${Ld}(${N(Math.cos(th))} − ${N(Math.cos(A))})`),
        N(c.v) + ' m/s',
        1,
      ],
      [
        'Tốc độ lớn nhất, khi qua vị trí cân bằng',
        `${sb('v', 'max')} = ${rt(`2${i('gL')}(1 − cos ${th0})`)}`,
        rt(`2 · ${gd} · ${Ld}(1 − ${N(Math.cos(A))})`),
        N(c.vm) + ' m/s',
      ],
      ['Gia tốc tiếp tuyến', `${sb('a', 't')} = −${i('g')} sin ${i('θ')}`, `−${gd} · ${sn}`, N(c.at) + ' m/s²'],
      ['Gia tốc hướng tâm', `${sb('a', 'n')} = ${fr(sq(i('v')), i('L'))}`, fr(sq(N(c.v)), Ld), N(c.an) + ' m/s²'],
      [
        'Gia tốc toàn phần',
        `${i('a')} = ${rt(`${sq(sb('a', 't'))} + ${sq(sb('a', 'n'))}`)}`,
        rt(`${sq(N(Math.abs(c.at), 2))} + ${sq(N(c.an, 2))}`),
        N(c.a) + ' m/s²',
      ],
      { note: `Mô phỏng: v = <b>${N(sim.v)} m/s</b>.` },
    ];
  if (tab === 'F')
    return [
      ['Trọng lực', `${i('P')} = ${i('mg')}`, `${md} · ${gd}`, N(c.P) + ' N'],
      ['Thành phần tiếp tuyến, kéo vật về cân bằng', `${sb('P', 't')} = −${i('mg')} sin ${i('θ')}`, `−${N(c.P)} · ${sn}`, N(c.Pt) + ' N'],
      ['Thành phần dọc theo dây', `${sb('P', 'n')} = ${i('mg')} cos ${i('θ')}`, `${N(c.P)} · ${cs}`, N(c.Pn) + ' N'],
      ['Hợp lực hướng tâm', `${sb('F', 'n')} = ${fr(i('m') + sq(i('v')), i('L'))}`, fr(`${md} · ${sq(N(c.v))}`, Ld), N(c.Fn) + ' N'],
      [
        'Lực căng dây',
        `${i('T')} = ${i('mg')} cos ${i('θ')} + ${fr(i('m') + sq(i('v')), i('L'))}`,
        `${N(c.Pn)} + ${N(c.Fn)}`,
        N(c.F) + ' N',
        1,
      ],
      {
        note: `Mô phỏng: T = <b>${N(sim.F)} N</b>. Lực hướng tâm không phải một lực riêng, nó là hợp lực của T và phần trọng lực dọc dây.`,
      },
    ];
  if (tab === 'D') {
    const S = dr.r ? Math.PI * dr.r ** 2 : dr.S / 1.05,
      C = dr.r ? 0.47 : 1.05,
      Fa = 0.5 * dr.rho * C * S * sim.v ** 2,
      Fp = dr.fr / L,
      E = dr.E?.E ?? 0,
      U = dr.E?.U || 1,
      E0 = dr.E0?.E || 0;
    return [
      [
        'Tiết diện cản gió của quả nặng',
        dr.r ? `${i('S')} = π${sq(i('r'))}` : i('S'),
        dr.r ? `π · ${sq(raw(dr.r))}` : 'dài × cao',
        (S * 1e4).toFixed(2).replace('.', ',') + ' cm²',
      ],
      [
        'Lực cản không khí lúc này',
        `${sb('F', 'kk')} = ${fr('1', '2')}${i('ρ')}${i('C')}${i('S')}${sq(i('v'))}`,
        `${fr('1', '2')} · ${raw(dr.rho)} · ${raw(C)} · ${S.toFixed(5).replace('.', ',')} · ${sq(N(sim.v))}`,
        N(Fa * 1e3, 2) + ' mN',
      ],
      ['Ma sát điểm treo, quy về quả nặng', `${sb('F', 'ms')} = ${fr(i('M'), i('L'))}`, fr(raw(dr.fr), Ld), N(Fp * 1e3, 2) + ' mN'],
      [
        'Cơ năng còn lại',
        `${fr(i('W'), sb('W', '0'))}`,
        fr(N(E, 4), N(E0, 4)),
        N(E0 > 1e-9 ? (E / E0) * 100 : null, 1) + ' %',
        1,
        E0 ? E / E0 : 0,
        'd',
      ],
      [
        'Biên độ hiện tại',
        `cos ${sb('θ', 'max')} = 1 − ${fr(i('W'), i('mgL'))}`,
        `1 − ${fr(N(E, 4), N(U, 4))}`,
        N((Math.acos(Math.max(-1, 1 - E / U)) * 180) / Math.PI, 1) + '°',
      ],
      {
        note:
          dr.rho || dr.fr
            ? 'Cả hai lực luôn ngược chiều vận tốc nên lấy dần cơ năng. Lực cản không khí yếu đi rất nhanh khi vật chậm lại, còn ma sát điểm treo giữ nguyên độ lớn và làm vật dừng hẳn.'
            : 'Cả hai đang bằng 0 nên cơ năng không mất đi, con lắc dao động mãi. Điền khối lượng riêng không khí hoặc ma sát ở trên để thấy nó tắt dần.',
      },
    ];
  }
  return [
    [
      'Động năng',
      `${sb('W', 'đ')} = ${fr('1', '2')}${i('m')}${sq(i('v'))}`,
      `${fr('1', '2')} · ${md} · ${sq(N(c.v))}`,
      N(c.Wd, 4) + ' J',
      0,
      c.Wd / c.W,
      'd',
    ],
    [
      'Thế năng',
      `${sb('W', 't')} = ${i('mgL')}(1 − cos ${i('θ')})`,
      `${md} · ${gd} · ${Ld}(1 − ${N(Math.cos(th))})`,
      N(c.Wt, 4) + ' J',
      0,
      c.Wt / c.W,
      't',
    ],
    ['Cơ năng', `${i('W')} = ${sb('W', 'đ')} + ${sb('W', 't')}`, `${N(c.Wd, 4)} + ${N(c.Wt, 4)}`, N(c.Wd + c.Wt, 4) + ' J', 1],
    ['Kiểm tra bằng lúc thả', `${i('W')} = ${i('mgL')}(1 − cos ${th0})`, `${md} · ${gd} · ${Ld}(1 − ${N(Math.cos(A))})`, N(c.W, 4) + ' J'],
    { note: 'Không có lực cản nên cơ năng giữ nguyên, chỉ đổi qua lại giữa động năng và thế năng.' },
  ];
}

const NS = 'http://www.w3.org/2000/svg';
export class Flat {
  constructor(el, api) {
    this.el = el;
    this.api = api;
    this.tab = 'T';
    el.innerHTML = `<div id="fl-d"><svg id="fl-s" role="img" aria-label="Sơ đồ con lắc đơn"></svg></div><aside id="fl-c"><form id="fl-i">
      <label>Chiều dài dây <i>L</i><span><input id="fl-L" type="number" step="any" min="0.1" max="2" inputmode="decimal"> m</span></label><label>Khối lượng <i>m</i><span><input id="fl-m" type="number" step="any" min="0.001" max="5" inputmode="decimal"> kg</span></label>
      <label>Góc thả <i>θ</i><sub>0</sub><span><input id="fl-A" type="number" step="any" min="-90" max="90" inputmode="decimal"> °</span></label><label>Thời điểm <i>t</i><span><input id="fl-t" type="number" step="any" min="0" max="60" inputmode="decimal"> s</span></label>
      <label class="dr">Không khí <i>ρ</i><span><input id="fl-rho" type="number" step="any" min="0" max="20" inputmode="decimal"> kg/m³</span></label><label class="dr">Ma sát treo <i>M</i><span><input id="fl-fr" type="number" step="any" min="0" max="100" inputmode="decimal"> mN·m</span></label><label class="dr" id="fl-rl">Bán kính <i>r</i><span><input id="fl-r" type="number" step="any" min="1" max="8" inputmode="decimal"> cm</span></label>
      <label class="w">Gia tốc trọng trường <i>g</i><select id="fl-g"></select></label><p id="fl-e" role="alert" hidden></p></form>
      <div class="seg" id="fl-t5">${Object.entries(TABS)
        .map(([k, n]) => `<button type="button" data-t="${k}">${n}</button>`)
        .join('')}</div><div id="fl-o"></div></aside>`;
    this.svg = el.querySelector('#fl-s');
    this.E = {};
    const mk = (id, tag, cls, txt) => {
      const e = document.createElementNS(NS, tag);
      if (cls) e.setAttribute('class', cls);
      if (txt) e.innerHTML = txt;
      this.svg.append(e);
      this.E[id] = e;
    };
    this.svg.innerHTML =
      '<defs>' +
      ['p', 't', 'v', 'c']
        .map(
          (k) =>
            `<marker id="fm-${k}" class="m-${k}" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="17" markerHeight="17" markerUnits="userSpaceOnUse" orient="auto"><path d="M0 .6 10 5 0 9.4z"/></marker>`,
        )
        .join('') +
      '</defs>';
    mk('hatch', 'path', 'hatch');
    mk('bar', 'path', 'bar');
    mk('axis', 'path', 'dash');
    mk('arc', 'path', 'dash');
    mk('eq', 'circle', 'dash');
    mk('eqt', 'text', '', 'Vị trí cân bằng');
    mk('hx', 'path', 'dim');
    mk('hh', 'path', 'dim');
    mk('hs', 'path', 'dims');
    mk('ang', 'path', 'ang');
    mk('rope', 'path', 'rope');
    mk('piv', 'circle', 'ink');
    mk('bob', 'circle', 'bob');
    for (const [k, c] of [
      ['Pt', 'c'],
      ['Pn', 'c'],
      ['P', 'p'],
      ['F', 't'],
      ['V', 'v'],
      ['at', 'c'],
      ['an', 'c'],
      ['D', 'p'],
    ]) {
      mk(k, 'path', 'vec v-' + c);
      this.E[k].setAttribute('marker-end', `url(#fm-${c})`);
    }
    mk('tO', 'text', '', 'O');
    mk('tth', 'text', 'k-a');
    mk('tL', 'text');
    mk('tm', 'text');
    mk('tP', 'text', 'k-p');
    mk('tF', 'text', 'k-t');
    mk('tV', 'text', 'k-v');
    mk('tPt', 'text', 'k-c', '<tspan font-style="italic">P</tspan><tspan dy="5" font-size="13">t</tspan>');
    mk('tPn', 'text', 'k-c', '<tspan font-style="italic">P</tspan><tspan dy="5" font-size="13">n</tspan>');
    mk('tat', 'text', 'k-c', '<tspan font-style="italic">a</tspan><tspan dy="5" font-size="13">t</tspan>');
    mk('tan', 'text', 'k-c', '<tspan font-style="italic">a</tspan><tspan dy="5" font-size="13">n</tspan>');
    mk('tD', 'text', 'k-p');
    mk('tx', 'text', 'k-a');
    mk('th', 'text', 'k-a');
    mk('ts', 'text', 'k-a');
    mk('grip', 'circle', 'grip');
    this.bind();
  }
  bind() {
    const $ = (s) => this.el.querySelector(s),
      form = $('#fl-i');
    form.onsubmit = (e) => {
      e.preventDefault();
      document.activeElement?.blur();
    };
    form.addEventListener('change', (e) => {
      const t = e.target,
        k = t.id.slice(3),
        er = $('#fl-e');
      if (k === 'g') {
        this.api.set('g', +t.value);
        return;
      }
      const v = Number(t.value),
        a = +t.min,
        b = +t.max;
      if (t.value === '' || !Number.isFinite(v) || v < a || v > b) {
        er.textContent = `${t.closest('label').firstChild.textContent.trim()} phải nằm trong khoảng ${raw(a)} đến ${raw(b)}.`;
        er.hidden = false;
        return;
      }
      er.hidden = true;
      this.api.set(k, k === 'fr' ? v / 1e3 : k === 'r' ? v / 100 : v);
    });
    $('#fl-t5').onclick = (e) => {
      const b = e.target.closest('button');
      if (b) {
        this.tab = b.dataset.t;
        $('#fl-o').scrollTop = 0;
        this.draw(true);
      }
    };
    const g = this.E.grip;
    let on = false;
    const mv = (e) => {
      const r = this.svg.getBoundingClientRect(),
        x = e.clientX - r.left - this.O[0],
        y = e.clientY - r.top - this.O[1];
      this.api.drag(Math.max(-90, Math.min(90, Math.round((Math.atan2(x, y) * 180) / Math.PI))));
    };
    g.addEventListener('pointerdown', (e) => {
      on = true;
      g.setPointerCapture(e.pointerId);
    });
    g.addEventListener('pointermove', (e) => {
      if (on) mv(e);
    });
    const up = () => {
      if (on) {
        on = false;
        this.api.drop();
      }
    };
    g.addEventListener('pointerup', up);
    g.addEventListener('pointercancel', up);
    this.ro = new ResizeObserver(() => this.draw(true));
    this.ro.observe(this.svg);
  }
  planets(list) {
    this.el.querySelector('#fl-g').innerHTML = list.map(([n, g]) => `<option value="${g}">${n}, ${raw(g)} m/s²</option>`).join('');
  }
  draw(force) {
    if (this.el.hidden) return;
    const S = this.api.state();
    if (!S) return;
    const { q, sim, air, drag: dr } = S,
      c = calc(q),
      $ = (s) => this.el.querySelector(s);
    for (const [k, v] of [
      ['L', q.L],
      ['m', q.m],
      ['A', (q.A * 180) / Math.PI],
      ['t', q.t],
      ['g', q.g],
      ['rho', dr.rho],
      ['fr', dr.fr * 1e3],
      ['r', (dr.r || 0) * 100],
    ]) {
      const e = $('#fl-' + k);
      if (e !== document.activeElement) {
        const s = String(+(+v).toFixed(k === 't' ? 2 : k === 'A' ? 2 : 4));
        if (e.value !== s) e.value = s;
      }
    }
    this.el.classList.toggle('drag', this.tab === 'D');
    $('#fl-rl').hidden = !dr.r;
    this.scene(q, c, sim, dr);
    const now = performance.now();
    clearTimeout(this.late);
    if (!force && now - (this.last || 0) < 70) {
      this.late = setTimeout(() => this.draw(true), 75);
      return;
    }
    this.last = now;
    for (const b of this.el.querySelectorAll('#fl-t5 button')) b.setAttribute('aria-pressed', b.dataset.t === this.tab);
    const h =
      lesson(this.tab, q, c, sim, dr)
        .map((r) =>
          r.note
            ? `<p>${r.note}</p>`
            : `<section${r[4] ? ' class="key"' : ''}><h4>${r[0]}</h4><div class="fm">${r[1]}</div><div class="fm sub">= ${r[2]}</div><b>= ${r[3]}</b>${r[5] != null ? `<div class="mt ${r[6]}"><i style="width:${Math.max(0, Math.min(1, r[5] || 0)) * 100}%"></i></div>` : ''}</section>`,
        )
        .join('') +
      (air && this.tab !== 'D'
        ? '<p>Thí nghiệm đang có lực cản, còn các công thức này bỏ qua lực cản nên sẽ lệch dần so với mô phỏng.</p>'
        : '');
    if (this.h !== h) $('#fl-o').innerHTML = this.h = h;
  }
  scene(q, c, sim, dr) {
    const W = this.svg.clientWidth,
      H = this.svg.clientHeight;
    if (!W || !H) return;
    const E = this.E,
      tab = this.tab,
      set = (k, o) => {
        for (const a in o) E[k].setAttribute(a, o[a]);
      },
      vis = (k, v) => {
        E[k].style.display = v ? '' : 'none';
      };
    const Am = Math.max(Math.abs(q.A), 0.3),
      small = W < 520,
      R = small ? 17 : 25,
      oy = small ? 34 : Math.max(46, H * 0.1),
      vp = small ? 62 : Math.min(118, H * 0.17),
      l =
        Math.min(
          H - oy - (tab === 'T' || tab === 'F' ? vp + 34 : 62),
          (W / 2 - R - (small ? 30 : 74)) / Math.sin(Math.min(Am, Math.PI / 2)),
        ) *
        (0.72 + 0.28 * Math.min(1, q.L / 0.8)),
      O = (this.O = [W / 2, oy]),
      p = (a, r = l) => [O[0] + r * Math.sin(a), O[1] + r * Math.cos(a)],
      B = p(q.th),
      F = (v) => v.map((x) => x.toFixed(1)).join(' '),
      ln = (a, b) => `M${F(a)}L${F(b)}`,
      u = [Math.cos(q.th), -Math.sin(q.th)],
      n = [-Math.sin(q.th), -Math.cos(q.th)],
      add = (a, v, k) => [a[0] + v[0] * k, a[1] + v[1] * k],
      txt = (k, x, y, s, an = 'middle') => {
        set(k, { x: x.toFixed(1), y: y.toFixed(1), 'text-anchor': an });
        if (s != null && E[k].s !== s) E[k].innerHTML = E[k].s = s;
      },
      arc = (r, a, b) => {
        let d = '';
        for (let i = 0; i <= 36; i++) d += (i ? 'L' : 'M') + F(p(a + ((b - a) * i) / 36, r));
        return d;
      };
    const bw = Math.min(170, W * 0.3);
    set('bar', { d: `M${F([O[0] - bw, O[1]])}H${(O[0] + bw).toFixed(1)}` });
    let ht = '';
    for (let x = -bw + 8; x < bw - 4; x += small ? 16 : 24)
      if (Math.abs(x) > 15) ht += `M${(O[0] + x).toFixed(1)} ${O[1] - 5}l${small ? 9 : 14} ${small ? -10 : -16}`;
    set('hatch', { d: ht });
    const e0 = p(0);
    set('axis', { d: ln(O, add(e0, [0, 1], R + 6)) });
    set('arc', { d: arc(l, -Am, Am) });
    set('eq', { cx: e0[0], cy: e0[1], r: R });
    set('rope', { d: ln(O, B) });
    set('piv', { cx: O[0], cy: O[1], r: small ? 5 : 7 });
    set('bob', { cx: B[0], cy: B[1], r: R });
    set('grip', { cx: B[0], cy: B[1], r: R + 12 });
    const side = q.th < 0 ? -1 : 1,
      ar = Math.min(l * 0.3, 96);
    set('ang', { d: arc(ar, 0, q.th) });
    const big = Math.abs(q.th) > 0.05;
    vis('ang', big);
    txt(
      'tth',
      O[0] - side * 11,
      O[1] + ar + 6,
      `<tspan font-style="italic">θ</tspan> = ${N((q.th * 180) / Math.PI, 1)}°`,
      side > 0 ? 'end' : 'start',
    );
    txt('tO', O[0], O[1] - 13);
    const lm = add(p(q.th, l * 0.56), u, side * 14);
    txt('tL', lm[0], lm[1], `<tspan font-style="italic">L</tspan> = ${raw(q.L)} m`, side > 0 ? 'start' : 'end');
    txt('tm', B[0] + side * (R + 10), B[1] + 6, `<tspan font-style="italic">m</tspan> = ${raw(q.m)} kg`, side > 0 ? 'start' : 'end');
    vis('tm', tab === 'T' || tab === 'F');
    const vec = (k, d, L, t, off = 17) => {
      const ok = Math.abs(L) > 9;
      vis(k, ok);
      vis('t' + k, ok);
      if (!ok) return;
      if (L < 0) {
        d = [-d[0], -d[1]];
        L = -L;
      }
      const e = add(B, d, L);
      set(k, { d: ln(B, e) });
      const q = add(e, d, off);
      txt('t' + k, q[0], q[1] + 6, t);
    };
    const F1 = tab === 'T' || tab === 'F',
      kf = vp / c.P;
    for (const k of ['P', 'F', 'Pt', 'Pn', 'V', 'at', 'an', 'D']) {
      vis(k, false);
      vis('t' + k, false);
    }
    if (F1) {
      vec('P', [0, 1], vp, `<tspan font-style="italic">P</tspan> = ${N(c.P, 2)} N`, 18);
      vec('F', n, c.F * kf, `<tspan font-style="italic">T</tspan>`);
      const f = add(add(B, n, c.F * kf), u, -side * 17);
      txt('tF', f[0], f[1] + 4, tab === 'F' ? `<tspan font-style="italic">T</tspan> = ${N(c.F, 2)} N` : null, side > 0 ? 'end' : 'start');
    }
    if (tab === 'F') {
      vec('Pt', u, c.Pt * kf);
      vec('Pn', n, -c.Pn * kf);
    }
    if (tab === 'v' || tab === 'W')
      vec('V', u, ((this.api.dir() * c.v) / (c.vm || 1)) * vp, `<tspan font-style="italic">v</tspan> = ${N(c.v, 2)} m/s`, 30);
    if (tab === 'D') {
      const s = this.api.dir();
      vec('V', u, ((s * sim.v) / (c.vm || 1)) * vp, `<tspan font-style="italic">v</tspan> = ${N(sim.v, 2)} m/s`, 30);
      this.dm = Math.max(this.dk === dr.rho + '|' + dr.fr ? this.dm : 0, dr.D);
      this.dk = dr.rho + '|' + dr.fr;
      if (dr.D > 1e-9)
        vec(
          'D',
          u,
          ((-s * dr.D) / this.dm) * vp * 0.9,
          `<tspan font-style="italic">F</tspan><tspan dy="5" font-size="13">c</tspan><tspan dy="-5"> = ${N(dr.D * 1e3, 1)} mN</tspan>`,
          34,
        );
    }
    if (tab === 'v') {
      const ka = (vp * 0.8) / Math.max(q.g * Math.sin(Math.min(Math.abs(q.A), 1.57)), 2 * q.g * (1 - Math.cos(q.A)), 1e-6);
      vec('at', u, c.at * ka);
      vec('an', n, c.an * ka);
      if (Math.abs(c.at * ka) > 9 && Math.sign(c.at) === Math.sign(this.api.dir())) {
        const e = add(add(B, u, c.at * ka), n, -18);
        txt('tat', e[0], e[1] + 6);
      }
    }
    const pos = tab === 'x',
      hh = pos || tab === 'W';
    for (const k of ['hx', 'tx', 'hs', 'ts']) vis(k, pos && big);
    for (const k of ['hh', 'th']) vis(k, hh && big);
    if (pos) {
      set('hx', { d: ln([O[0], B[1]], B) });
      txt('tx', (O[0] + B[0]) / 2, B[1] - 10, `<tspan font-style="italic">x</tspan> = ${N(c.x, 2)} m`);
      set('hs', { d: arc(l, 0, q.th) });
      const z = p(q.th / 2, l + 24);
      txt('ts', z[0] - side * 6, z[1] + 14, `<tspan font-style="italic">s</tspan> = ${N(c.s, 2)} m`);
    }
    if (hh) {
      const X = B[0] + side * (R + 14);
      set('hh', {
        d: `M${F([X, B[1]])}V${e0[1].toFixed(1)}M${F([X - 6, B[1]])}h12M${F([X - 6, e0[1]])}h12M${F([O[0], e0[1]])}H${X.toFixed(1)}`,
      });
      txt('th', X + side * 10, (B[1] + e0[1]) / 2 + 6, `<tspan font-style="italic">h</tspan> = ${N(c.h, 3)} m`, side > 0 ? 'start' : 'end');
    }
    txt('eqt', O[0], e0[1] + R + 28);
    const near = Math.abs(B[0] - O[0]);
    vis('eqt', !(F1 && near < (small ? 135 : 175)) && !(pos && near < 230));
  }
}
