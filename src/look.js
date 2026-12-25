// Phông nền và ánh sáng do người dùng chọn. Phần tính màu không đụng tới DOM để kiểm được bằng test.
import * as THREE from 'three';
/** a: vùng sáng sau thí nghiệm, b: rìa tối, s: mặt bàn, f: sàn. Thiếu s, f thì suy ra từ a, b. */
export const LOOKS = {
  petrol: ['Xanh cổ vịt', true, '#4e7178', '#10191d', '#363e41', '#0d1518'],
  black: ['Đen tuyền', true, '#17191b', '#000000', '#26282a', '#050505'],
  graphite: ['Than chì', true, '#6b6e73', '#141517'],
  navy: ['Xanh đêm', true, '#43609a', '#0a1124'],
  forest: ['Rừng sâu', true, '#4b7a56', '#0b1a11'],
  wine: ['Rượu vang', true, '#84485a', '#1e0c14'],
  violet: ['Tím khói', true, '#665692', '#130f22'],
  dusk: ['Hoàng hôn', true, '#c27647', '#23111f'],
  paper: ['Giấy sáng', false, '#f4f3ee', '#b9c4c2', '#d9d7cf', '#c3ccca'],
  white: ['Trắng tinh', false, '#ffffff', '#e2e6e6', '#d4d7d7', '#dfe3e3'],
  day: ['Trời ban ngày', false, '#e2f0f8', '#8fb4cb'],
  sand: ['Cát ấm', false, '#f7e6cd', '#cda97f'],
};
/** [khóa, tên, nhỏ nhất, lớn nhất, mặc định, đơn vị] */
export const KNOBS = [
  ['exp', 'Độ sáng chung', 40, 170, 100, '%'],
  ['wall', 'Độ sáng phông nền', 0, 200, 100, '%'],
  ['key', 'Đèn chính', 0, 220, 100, '%'],
  ['amb', 'Ánh sáng xung quanh', 10, 250, 100, '%'],
  ['ang', 'Hướng đèn', -90, 150, 0, '°'],
  ['tone', 'Màu đèn, lạnh đến ấm', -100, 100, 0, ''],
  ['glow', 'Quầng sáng', 0, 300, 100, '%'],
  ['refl', 'Bóng phản chiếu trên bàn', 0, 160, 100, '%'],
];
const C = (x) => new THREE.Color(x);
/** Đọc lựa chọn đã lưu, bỏ mọi giá trị lạ. */
export function clean(d) {
  const o = { id: 'petrol', color: '#5a4f7a', v: {}, q: 'auto' };
  if (!d || typeof d !== 'object') return o;
  if (d.id === 'own' || Object.hasOwn(LOOKS, d.id)) o.id = d.id;
  if (d.q === 'fine' || d.q === 'fast') o.q = d.q;
  if (/^#[0-9a-f]{6}$/i.test(d.color)) o.color = d.color;
  for (const [k, , a, b, z] of KNOBS) {
    const x = d.v?.[k];
    if (Number.isFinite(x) && x !== z) o.v[k] = Math.max(a, Math.min(b, x));
  }
  return o;
}
/** Đổi lựa chọn thành màu và hệ số cho sân khấu. */
export function resolve(o) {
  let q = LOOKS[o.id];
  if (!q) {
    const c = C(o.color),
      dark = 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b < 0.2;
    q = ['Màu tự chọn', dark, c, c.clone().multiplyScalar(dark ? 0.14 : 0.62)];
  }
  const [name, dark, a, b, s, f] = q,
    g = Object.fromEntries(KNOBS.map(([k, , , , z, u]) => [k, u === '%' ? (o.v[k] ?? z) / 100 : (o.v[k] ?? z)]));
  return {
    name,
    dark,
    a: C(a),
    b: C(b),
    s: s ? C(s) : C(dark ? '#3a3d3f' : '#e0ded8').lerp(C(a), dark ? 0.12 : 0.25),
    f: f ? C(f) : C(b).multiplyScalar(dark ? 0.75 : 1.1),
    ...g,
  };
}
const dot = (o) => {
  const r = resolve(o);
  return `radial-gradient(circle at 50% 38%, #${r.a.getHexString()}, #${r.b.getHexString()} 88%)`;
};
/** Bảng chỉnh. on(flip) được gọi sau mỗi lần đổi; flip là true khi chuyển giữa nền tối và nền sáng. */
export class Look {
  constructor({ el, btn, load, save, on }) {
    Object.assign(this, { el, btn, save, on, o: clean(load) });
    this.r = resolve(this.o);
    btn.onclick = () => this.show(el.hidden);
    el.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.dataset.id) this.pick(b.dataset.id);
      else if (b.dataset.z !== undefined) this.set({ v: {} });
      else this.show(false);
    });
    el.addEventListener('input', (e) => {
      const k = e.target.dataset.k;
      if (e.target.dataset.q !== undefined) return this.set({ q: e.target.value });
      if (k) this.set({ v: { ...this.o.v, [k]: +e.target.value } });
      else if (e.target.type === 'color') this.set({ id: 'own', color: e.target.value });
    });
    document.addEventListener('pointerdown', (e) => {
      if (!el.hidden && !el.contains(e.target) && !btn.contains(e.target) && !e.target.closest('#stage')) this.show(false);
    });
    this.paint();
  }
  pick(id) {
    this.set({ id });
  }
  set(d) {
    const was = this.r;
    this.o = clean({ ...this.o, ...d });
    this.r = resolve(this.o);
    this.save(this.o);
    this.paint();
    this.on(was.dark !== this.r.dark, was.name !== this.r.name || 'color' in d);
  }
  show(v) {
    this.el.hidden = !v;
    this.btn.setAttribute('aria-expanded', v);
    if (!v && this.el.contains(document.activeElement)) this.btn.focus();
  }
  paint() {
    const { el, o, r } = this;
    if (!el.firstChild)
      el.innerHTML = `<div class="hd"><h2>Phông nền và ánh sáng</h2><button class="ic" aria-label="Đóng"><svg viewBox="0 0 24 24"><path d="m6 6 12 12M18 6 6 18"/></svg></button></div>
        <p class="nm"></p><div class="sws">${Object.entries(LOOKS)
          .map(
            ([id, q]) => `<button data-id="${id}" title="${q[0]}" aria-label="${q[0]}" style="background:${dot({ id, v: {} })}"></button>`,
          )
          .join(
            '',
          )}<label title="Màu tự chọn"><input type="color" aria-label="Màu tự chọn"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></label></div>
        ${KNOBS.map(([k, l, a, b]) => `<label class="kn"><span>${l}</span><output></output><input type="range" data-k="${k}" min="${a}" max="${b}" step="1"></label>`).join('')}
        <label class="kn ql"><span>Chất lượng hình</span><select data-q><option value="auto">Tự động</option><option value="fine">Hình đẹp nhất</option><option value="fast">Mượt nhất</option></select></label>
        <button class="lnk" data-z>Đưa ánh sáng về mặc định</button>`;
    el.querySelector('.nm').textContent = r.name;
    for (const b of el.querySelectorAll('[data-id]')) b.setAttribute('aria-pressed', b.dataset.id === o.id);
    el.querySelector('[data-q]').value = o.q;
    const own = el.querySelector('.sws label');
    own.classList.toggle('on', o.id === 'own');
    own.style.background = dot({ id: 'own', color: o.color, v: {} });
    own.firstChild.value = o.color;
    for (const [k, , , , z, u] of KNOBS) {
      const i = el.querySelector(`[data-k=${k}]`),
        x = o.v[k] ?? z;
      if (+i.value !== x) i.value = x;
      i.previousElementSibling.textContent = `${String(x).replace('-', '−')}${u === '%' ? ' %' : u}`;
    }
  }
}
