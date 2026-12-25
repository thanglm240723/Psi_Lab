// Âm thanh tổng hợp từ chính số liệu va chạm: vật liệu quyết định âm sắc, kích thước quyết định cao độ, tốc độ quyết định độ lớn.
const V = {
  steel: [
    [1, 1, 0.42],
    [2.76, 0.55, 0.3],
    [5.4, 0.3, 0.18],
    [8.9, 0.14, 0.1],
  ],
  brass: [
    [1, 1, 0.6],
    [2.4, 0.5, 0.4],
    [4.6, 0.25, 0.22],
  ],
  cart: [
    [1, 1, 0.12],
    [2.3, 0.5, 0.08],
    [4.1, 0.22, 0.05],
  ],
  wood: [
    [1, 1, 0.07],
    [2.5, 0.5, 0.045],
    [4.3, 0.25, 0.03],
  ],
  rubber: [
    [1, 1, 0.09],
    [1.6, 0.3, 0.05],
  ],
  foam: [[1, 0.5, 0.035]],
};
const PITCH = { steel: 1900, brass: 1350, cart: 620, wood: 430, rubber: 135, foam: 260 };
export class Sound {
  constructor() {
    this.on = true;
    this.ctx = null;
    this.n = 0;
  }
  wake() {
    if (!this.on) return;
    if (!this.ctx)
      try {
        const c = (this.ctx = new (window.AudioContext || window.webkitAudioContext)());
        this.out = c.createDynamicsCompressor();
        this.out.connect(c.destination);
        const b = c.createBuffer(1, c.sampleRate, c.sampleRate),
          d = b.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
        this.noise = b;
        const s = c.createBufferSource();
        s.buffer = b;
        s.loop = true;
        this.rf = c.createBiquadFilter();
        this.rf.type = 'bandpass';
        this.rf.Q.value = 0.8;
        this.rg = c.createGain();
        this.rg.gain.value = 0;
        s.connect(this.rf).connect(this.rg).connect(this.out);
        s.start();
      } catch {
        this.on = false;
        return;
      }
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
  }
  hit(mat, size, v, J) {
    // một cú chạm
    const c = this.ctx;
    if (!this.on || !c || c.state !== 'running' || this.n > 40) return;
    const M = V[mat] || V.wood,
      t = c.currentTime,
      f = (PITCH[mat] || 430) * Math.min(2.2, Math.max(0.45, 0.03 / size)),
      g = Math.min(0.5, 0.05 + v * 0.12 + Math.sqrt(J) * 0.12);
    for (const [k, a, d] of M) {
      const o = c.createOscillator(),
        e = c.createGain();
      o.frequency.value = Math.min(15000, f * k * (1 + (Math.random() - 0.5) * 0.012));
      e.gain.setValueAtTime(g * a * 0.32, t);
      e.gain.exponentialRampToValueAtTime(1e-4, t + d * (1 + v * 0.15));
      o.connect(e).connect(this.out);
      o.start(t);
      o.stop(t + d * 1.8);
      this.n++;
      o.onended = () => {
        this.n--;
      };
    }
    const s = c.createBufferSource(),
      e = c.createGain(),
      l = c.createBiquadFilter();
    s.buffer = this.noise;
    l.type = 'lowpass';
    l.frequency.value = mat === 'steel' ? 5200 : mat === 'rubber' || mat === 'foam' ? 420 : 1500;
    e.gain.setValueAtTime(g * 0.3, t);
    e.gain.exponentialRampToValueAtTime(1e-4, t + 0.025);
    s.connect(l).connect(e).connect(this.out);
    s.start(t, Math.random() * 0.5, 0.04);
  }
  beep() {
    const c = this.ctx;
    if (!this.on || !c || c.state !== 'running') return;
    const o = c.createOscillator(),
      e = c.createGain(),
      t = c.currentTime;
    o.type = 'square';
    o.frequency.value = 2350;
    e.gain.setValueAtTime(0.018, t);
    e.gain.exponentialRampToValueAtTime(1e-4, t + 0.05);
    o.connect(e).connect(this.out);
    o.start(t);
    o.stop(t + 0.06);
  }
  roll(v) {
    if (!this.rg) return;
    const c = this.ctx.currentTime;
    this.rg.gain.setTargetAtTime(this.on ? Math.min(0.05, v * 0.028) : 0, c, 0.04);
    this.rf.frequency.setTargetAtTime(160 + Math.min(4, v) * 420, c, 0.05);
  }
}
