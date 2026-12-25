// Nghe hiện tượng: âm thanh lấy đúng tần số hoặc nhịp đếm của mô phỏng.
const SQ = Math.SQRT2;
/** Mỗi bài trả về { f, g, w } cho một âm liên tục, hoặc { rate } cho tiếng tách của máy đếm. */
export const VOICE = {
  sound: [
    'Nghe âm thoa, to nhất khi cột khí cộng hưởng',
    (p) => {
      const lam = (331.3 * Math.sqrt(1 + p.T / 273.15)) / p.f;
      return { f: p.f, g: Math.min(1, 1 / Math.hypot(Math.cos((2 * Math.PI * p.l) / 100 / lam), 0.06) / 13) ** 1.5, w: 'sine' };
    },
  ],
  generator: [
    'Nghe tiếng máy phát ở đúng tần số quay',
    (p) => ({ f: p.f, g: Math.min(1, (p.N * p.B * p.S * 1e-4 * p.f * 6.28) / 120), w: 'sawtooth' }),
  ],
  transformer: ['Nghe lõi thép rung ở 100 Hz', (p) => ({ f: 100, g: Math.min(0.8, 0.15 + p.U / 500), w: 'triangle' })],
  rlc: [
    'Nghe dòng điện, to nhất khi cộng hưởng',
    (p) => {
      const w = 2 * Math.PI * p.f,
        Z = Math.hypot(p.R, (w * p.L) / 1000 - 1e6 / (w * p.C));
      return { f: p.f * 2, g: Math.min(1, p.R / Z) ** 1.5, w: 'triangle' };
    },
  ],
  radio: ['Nghe tín hiệu âm thanh được truyền đi', (p) => ({ f: p.s * 1000, g: 0.35 * p.m, w: 'sine' })],
  rays: ['Nghe máy đếm Geiger', (p, S) => ({ rate: parseFloat(String(S.out()[1][1]).replace(',', '.')) / 25 })],
  decay: ['Nghe từng hạt nhân phân rã', (p, S, t) => ({ rate: t >= S.end ? 0 : (p.N * Math.LN2 * 2 ** (-t / 5)) / 5 / 3 })],
  fission: ['Nghe từng phân hạch', (p, S) => ({ count: +S.out()[0][1] })],
};
export class Hear {
  constructor(snd) {
    this.snd = snd;
    this.on = false;
  }
  set(on) {
    this.on = on;
    this.last = null;
    if (on) {
      this.snd.on = true;
      this.snd.wake();
    } else this.mute();
  }
  mute() {
    if (this.g) this.g.gain.setTargetAtTime(0, this.snd.ctx.currentTime, 0.03);
  }
  tick(id, p, S, t, run) {
    const c = this.snd.ctx,
      V = VOICE[id];
    if (!this.on || !V || !c || c.state !== 'running') return;
    if (!run) return this.mute();
    const v = V[1](p, S, t);
    if (v.f) {
      if (!this.o) {
        this.o = c.createOscillator();
        this.g = c.createGain();
        this.g.gain.value = 0;
        this.o.connect(this.g).connect(this.snd.out);
        this.o.start();
      }
      if (this.o.type !== v.w) this.o.type = v.w;
      this.o.frequency.setTargetAtTime(Math.max(20, v.f), c.currentTime, 0.03);
      // tai nghe kém ở tần số thấp nên bù thêm một chút
      this.g.gain.setTargetAtTime(v.g * 0.09 * (v.f < 200 ? SQ * 1.6 : 1), c.currentTime, 0.05);
    } else this.mute();
    if (v.rate) {
      const n = Math.random() < (v.rate / 60) % 1 ? Math.floor(v.rate / 60) + 1 : Math.floor(v.rate / 60);
      for (let i = 0; i < Math.min(3, n); i++) this.click();
    }
    if (v.count !== undefined) {
      if (this.last !== null && v.count > this.last) for (let i = 0; i < Math.min(4, v.count - this.last); i++) this.click(420);
      this.last = v.count;
    }
  }
  click(f = 2600) {
    const c = this.snd.ctx,
      s = c.createBufferSource(),
      b = c.createBiquadFilter(),
      g = c.createGain(),
      t = c.currentTime + Math.random() * 0.016;
    s.buffer = this.snd.noise;
    b.type = 'bandpass';
    b.frequency.value = f;
    b.Q.value = 2.5;
    g.gain.setValueAtTime(0.5, t);
    g.gain.exponentialRampToValueAtTime(1e-4, t + (f < 1000 ? 0.09 : 0.012));
    s.connect(b).connect(g).connect(this.snd.out);
    s.start(t, Math.random() * 0.9, 0.12);
  }
}
