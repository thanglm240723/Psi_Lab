// Quay phim và áp phích: chép khung hình 3D sang canvas 2D rồi in tựa đề, công thức, số đo lên trên.
const SANS = '"Archivo Variable",Archivo,"Be Vietnam Pro",sans-serif',
  SERIF = '"STIX Two Text",Georgia,serif';

/** Công thức gọn thành các mẩu chữ thường, trên, dưới để vẽ bằng canvas. */
export const flatten = (s) => {
  const inner = (q) => (/[+\-−· ]/.test(q) ? `(${q})` : q);
  let t = s,
    p;
  do {
    p = t;
    t = t.replace(/(^|[^_^])\{([^{}|]*)\|([^{}|]*)\}/g, (_, a, x, y) => `${a}${inner(x)}/${inner(y)}`).replace(/√\[([^[\]]*)\]/g, '√($1)');
  } while (t !== p);
  const out = [];
  t.replace(/_\{([^}]*)\}|\^\{([^}]*)\}|_(.)|\^(.)|([^_^]+)/g, (_, a, b, c, d, e) =>
    out.push([a ?? c ?? b ?? d ?? e, (a ?? c) !== undefined ? -1 : (b ?? d) !== undefined ? 1 : 0]),
  );
  return out;
};
function math(g, s, x, y, size, al = 'left') {
  const L = flatten(s),
    font = (k) => `500 ${k ? size * 0.66 : size}px ${SERIF}`;
  let w = 0;
  for (const [t, k] of L) {
    g.font = font(k);
    w += g.measureText(t).width;
  }
  let X = al === 'right' ? x - w : x;
  g.textAlign = 'left';
  for (const [t, k] of L) {
    g.font = font(k);
    g.fillText(t, X, y + (k < 0 ? size * 0.2 : k > 0 ? -size * 0.36 : 0));
    X += g.measureText(t).width;
  }
  return w;
}
export function compose(g, src, info, dark) {
  const W = g.canvas.width,
    H = g.canvas.height,
    k = Math.max(W / src.width, H / src.height),
    w = src.width * k,
    h = src.height * k,
    u = H / 720;
  g.drawImage(src, (W - w) / 2, (H - h) / 2, w, h);
  const ink = dark ? '#f3ede0' : '#10242a',
    pri = dark ? '#e8b968' : '#0f3b47',
    dim = dark ? '#a3b4b4' : '#4d6166',
    q = g.createLinearGradient(0, 0, 0, H * 0.3);
  q.addColorStop(0, dark ? '#0a1215c0' : '#e6ebe9c0');
  q.addColorStop(1, dark ? '#0a121500' : '#e6ebe900');
  g.fillStyle = q;
  g.fillRect(0, 0, W, H * 0.3);
  const z = g.createLinearGradient(0, H * 0.72, 0, H);
  z.addColorStop(0, dark ? '#0a121500' : '#e6ebe900');
  z.addColorStop(1, dark ? '#0a1215d0' : '#e6ebe9d0');
  g.fillStyle = z;
  g.fillRect(0, H * 0.72, W, H * 0.28);
  g.textBaseline = 'alphabetic';
  g.textAlign = 'left';
  g.fillStyle = ink;
  let s = 44 * u;
  do {
    g.font = `620 ${s}px ${SANS}`;
    s -= 2;
  } while (g.measureText(info.title).width > W - 96 * u && s > 16);
  g.fillText(info.title, 48 * u, 78 * u);
  g.fillStyle = pri;
  math(g, info.f, 48 * u, 118 * u, 27 * u);
  let y = H - 40 * u;
  for (const [l, v, n] of [...info.out].reverse().slice(0, 3)) {
    g.fillStyle = pri;
    const a = math(g, `${v}${n ? ' ' + n : ''}`, W - 48 * u, y, 30 * u, 'right');
    g.fillStyle = dim;
    g.font = `500 ${18 * u}px "Be Vietnam Pro",sans-serif`;
    g.textAlign = 'right';
    g.fillText(l, W - 48 * u - a - (a ? 14 * u : 0), y);
    y -= 42 * u;
  }
  g.fillStyle = dim;
  g.textAlign = 'left';
  g.font = `600 ${18 * u}px ${SANS}`;
  g.fillText('Physics Sandbox', 48 * u, H - 40 * u);
}
export const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
/** Bắt đầu ghi một canvas; trả về hàm dừng cho ra tệp phim. */
export function record(c) {
  const type = ['video/mp4;codecs=avc1.42E01F', 'video/webm;codecs=vp9', 'video/webm'].find((t) =>
    window.MediaRecorder?.isTypeSupported(t),
  );
  if (!type || !c.captureStream) throw Error('Trình duyệt này chưa quay được phim. Hãy dùng Chrome hoặc Edge.');
  const st = c.captureStream(30),
    r = new MediaRecorder(st, { mimeType: type, videoBitsPerSecond: 9e6 }),
    B = [];
  r.ondataavailable = (e) => e.data.size && B.push(e.data);
  r.start(500);
  return () =>
    new Promise((ok) => {
      r.onstop = () => {
        st.getTracks().forEach((t) => t.stop());
        ok(new Blob(B, { type: type.split(';')[0] }));
      };
      r.stop();
    });
}
