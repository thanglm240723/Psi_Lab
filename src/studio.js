// Phòng chụp: ánh sáng, phông nền, mặt bàn phản chiếu, vệt sáng và hậu kỳ. Không biết gì về vật lý.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

/** Các tấm đèn studio, chỉ dùng để tạo vệt sáng trên kim loại. */
export function softboxes(renderer) {
  const s = new THREE.Scene(),
    panel = (w, h, p, c, k) => {
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(w, h),
        new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide }),
      );
      m.position.set(...p);
      m.lookAt(0, 0, 0);
      s.add(m);
    };
  s.add(new THREE.Mesh(new THREE.SphereGeometry(20, 32, 16), new THREE.MeshBasicMaterial({ color: 0x343a3d, side: THREE.BackSide })));
  panel(9, 5, [0, 9, 1], '#fff6e8', 7); // hộp đèn lớn trên đầu
  panel(2.2, 9, [-9, 3, 4], '#ffe9c8', 9); // dải ấm bên trái
  panel(1.1, 10, [9, 2.5, -2], '#cfeaff', 11); // dải lạnh viền bên phải
  panel(6, 2, [2, 1.5, 11], '#ffffff', 0.9); // hắt nhẹ từ phía người xem
  panel(16, 3, [0, 1.2, -11], '#8fb4b8', 0.7);
  const t = new THREE.PMREMGenerator(renderer).fromScene(s, 0.012).texture;
  s.traverse((x) => x.geometry?.dispose());
  return t;
}

const NOISE = 'float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}';

/** Phông cong liền mảng, sáng dần sau lưng thí nghiệm. */
export function backdrop() {
  const m = new THREE.Mesh(
    new THREE.SphereGeometry(14, 48, 32),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        a: { value: new THREE.Color() },
        b: { value: new THREE.Color() },
        d: { value: new THREE.Vector3(0.05, 0.05, -1) },
        yaw: { value: 0 },
      },
      vertexShader: 'varying vec3 v;void main(){v=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(v,1.);}',
      fragmentShader: `uniform vec3 a,b,d;uniform float yaw;varying vec3 v;${NOISE}
        void main(){
          vec3 n=normalize(v),q=normalize(d);float cy=cos(yaw),sy=sin(yaw);n=vec3(n.x*cy-n.z*sy,n.y,n.x*sy+n.z*cy); // vùng sáng luôn ở sau lưng thí nghiệm
         
          vec2 e=vec2(n.x-q.x,(n.y-q.y)*1.35);
          float k=exp(-dot(e,e)*7.)*step(n.z,.3)+.16*exp(-dot(e,e)*1.6);
          vec3 c=mix(b,a,clamp(k,0.,1.));
          c+=(hash(gl_FragCoord.xy)-.5)*.004;
          gl_FragColor=vec4(max(c,0.),1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    }),
  );
  m.renderOrder = -10;
  m.raycast = () => {};
  return m;
}

/** Mặt bàn đá mài: vùng sáng quanh thí nghiệm và ảnh phản chiếu mờ. */
export function slab() {
  const U = {
    tR: { value: null },
    mR: { value: new THREE.Matrix4() },
    kR: { value: 0 },
    px: { value: new THREE.Vector2(1 / 1024, 1 / 1024) },
    pool: { value: new THREE.Vector4(0, 0, 1.2, 0.2) }, // tâm x, z, bán kính, độ sáng ngoài vùng
  };
  const m = new THREE.MeshPhysicalMaterial({ roughness: 0.46, metalness: 0, envMapIntensity: 0.35 });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nuniform mat4 mR;varying vec4 vR;varying vec3 vW,vN;')
      .replace(
        '#include <project_vertex>',
        '#include <project_vertex>\nvec4 wq=modelMatrix*vec4(position,1.);vW=wq.xyz;vR=mR*wq;vN=mat3(modelMatrix)*normal;',
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>\nuniform sampler2D tR;uniform float kR;uniform vec2 px;uniform vec4 pool;varying vec4 vR;varying vec3 vW,vN;${NOISE}`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        { // vân đá rất nhỏ, đủ để mặt bàn không giống nhựa
          vec2 g=vW.xz*420.;float n=hash(floor(g));
          diffuseColor.rgb*=.93+.1*n+step(.992,n)*.5;
        }`,
      )
      .replace(
        '#include <opaque_fragment>',
        `{
          float r=length((vW.xz-pool.xy)*vec2(1.,1.25))/pool.z;
          outgoingLight*=mix(pool.w,1.,exp(-r*r));
          if(kR>0.&&vN.y>.9){
            vec2 uv=vR.xy/vR.w;vec3 c=vec3(0.);float a=hash(gl_FragCoord.xy)*6.283;
            for(int i=0;i<10;i++){float f=(float(i)+.5)/10.;float t=a+float(i)*2.399;c+=textureLod(tR,uv+vec2(cos(t),sin(t))*sqrt(f)*px*7.,1.6).rgb;}
            float fr=pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),4.);
            outgoingLight+=min(c/10.,vec3(4.))*kR*(.35+.65*fr);
          }
        }
        #include <opaque_fragment>`,
      );
  };
  m.userData.U = U;
  return m;
}

/** Chụp ảnh gương qua mặt y = 0 vào một texture cỡ nửa màn hình. */
export class Mirror {
  constructor() {
    this.rt = new THREE.WebGLRenderTarget(512, 512, {
      type: THREE.HalfFloatType,
      generateMipmaps: true,
      minFilter: THREE.LinearMipmapLinearFilter,
    });
    this.cam = new THREE.PerspectiveCamera();
  }
  size(w, h) {
    this.rt.setSize(Math.max(64, w >> 1), Math.max(64, h >> 1));
  }
  shoot(r, s, cam, hide, U) {
    const c = this.cam,
      e = cam.matrixWorld.elements,
      p = cam.position;
    c.position.set(p.x, -p.y, p.z);
    c.up.set(e[4], -e[5], e[6]);
    c.lookAt(p.x - e[8], -p.y + e[9], p.z - e[10]);
    c.updateMatrixWorld();
    c.projectionMatrix.copy(cam.projectionMatrix);
    c.projectionMatrix.elements[8] *= -1; // ảnh gương bị lật ngang nên độ lệch khung cũng lật
    c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
    U.mR.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
    U.tR.value = null;
    const vis = hide.map((x) => x.visible),
      due = r.shadowMap.needsUpdate;
    hide.forEach((x) => (x.visible = false));
    r.shadowMap.needsUpdate = false;
    r.setRenderTarget(this.rt);
    r.clear();
    r.render(s, c);
    r.setRenderTarget(null);
    r.shadowMap.needsUpdate = due;
    hide.forEach((x, i) => (x.visible = vis[i]));
    U.tR.value = this.rt.texture;
    U.px.value.set(1 / this.rt.width, 1 / this.rt.height);
  }
}

/** Hậu kỳ: khử răng cưa, quầng sáng quanh điểm chói, rồi chuyển sang màu màn hình. */
export class Finish {
  constructor(r, s, cam) {
    this.c = new EffectComposer(r, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }));
    this.c.addPass(new RenderPass(s, cam));
    this.bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.3, 0.75, 1.15);
    this.c.addPass(this.bloom);
    this.c.addPass(new OutputPass());
  }
  size(w, h, pr) {
    this.c.setPixelRatio(pr);
    this.c.setSize(w, h);
    this.bloom.setSize((w * pr) / 2, (h * pr) / 2); // quầng sáng vốn mờ, tính ở nửa cỡ là đủ
  }
  render() {
    this.c.render();
  }
}

/** Vệt sáng theo quỹ đạo: chậm thì lạnh, nhanh thì nóng, phần cũ mờ dần. */
export class Streak {
  constructor(N = 2400) {
    this.N = N;
    const g = (this.g = new THREE.BufferGeometry()),
      I = new Uint32Array((N - 1) * 6);
    for (let i = 0; i < N - 1; i++) I.set([2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 2, 2 * i + 1, 2 * i + 3], i * 6);
    g.setIndex(new THREE.BufferAttribute(I, 1));
    this.a = {};
    for (const [k, n] of [
      ['position', 3],
      ['q', 3],
      ['d', 3], // cạnh, tốc độ 0..1, độ mới 0..1
    ])
      g.setAttribute(k, (this.a[k] = new THREE.BufferAttribute(new Float32Array(N * 2 * n), n).setUsage(THREE.DynamicDrawUsage)));
    this.m = new THREE.Mesh(
      g,
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        uniforms: {
          px: { value: 0.004 },
          asp: { value: 1 },
          slow: { value: new THREE.Color() },
          fast: { value: new THREE.Color() },
          op: { value: 1 },
        },
        vertexShader: `uniform float px,asp;attribute vec3 q,d;varying vec3 vd;
          void main(){vd=d;mat4 m=projectionMatrix*modelViewMatrix;vec4 a=m*vec4(position,1.),b=m*vec4(q,1.);
            vec2 e=(b.xy/b.w-a.xy/a.w)*vec2(asp,1.);float l=length(e);e=l>1e-6?e/l:vec2(1.,0.);
            a.xy+=vec2(-e.y/asp,e.x)*d.x*px*(.25+.75*d.z)*a.w;gl_Position=a;}`,
        fragmentShader: `uniform vec3 slow,fast;uniform float op;varying vec3 vd;
          void main(){float s=1.-vd.x*vd.x;gl_FragColor=vec4(mix(slow,fast,smoothstep(0.,1.,vd.y)),op*s*vd.z*vd.z);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
          }`,
      }),
    );
    this.m.frustumCulled = false;
    this.m.raycast = () => {};
    this.m.renderOrder = 2;
  }
  theme(dark) {
    const u = this.m.material.uniforms;
    u.slow.value.set(dark ? '#2fa7b8' : '#0d7c92').multiplyScalar(dark ? 1.1 : 1);
    u.fast.value.set(dark ? '#ffc061' : '#d9480f').multiplyScalar(dark ? 2.1 : 1);
    this.m.material.blending = dark ? THREE.AdditiveBlending : THREE.NormalBlending;
  }
  /** at(f, out) ghi vị trí khung f; speed(f) trả tốc độ đã chuẩn hóa. */
  draw(from, to, at, speed, fade) {
    const { position: P, q: Q, d: D } = this.a,
      n = Math.min(this.N, to - from + 1),
      v = [0, 0, 0],
      w = [0, 0, 0];
    from = to - n + 1;
    for (let i = 0; i < n; i++) {
      at(from + i, v);
      if (i < n - 1) at(from + i + 1, w);
      else {
        at(from + i - 1, w);
        for (let z = 0; z < 3; z++) w[z] = 2 * v[z] - w[z];
      }
      const s = speed(from + i),
        a = fade ? i / Math.max(1, n - 1) : 0.45 + (0.55 * i) / Math.max(1, n - 1);
      for (const k of [0, 1]) {
        P.array.set(v, (2 * i + k) * 3);
        Q.array.set(w, (2 * i + k) * 3);
        D.array.set([k * 2 - 1, s, a], (2 * i + k) * 3);
      }
    }
    for (const x of [P, Q, D]) {
      x.clearUpdateRanges();
      x.addUpdateRange(0, n * 6);
      x.needsUpdate = true;
    }
    this.g.setDrawRange(0, Math.max(0, (n - 1) * 6));
  }
  /** Đường cho sẵn các điểm, độ sáng đều hoặc theo mảng lv. */
  path(L, lv) {
    const { position: P, q: Q, d: D } = this.a,
      n = Math.min(this.N, L.length);
    for (let i = 0; i < n; i++) {
      const v = L[i],
        b = L[i + 1],
        c = L[i - 1];
      for (const k of [0, 1]) {
        const j = (2 * i + k) * 3;
        for (let z = 0; z < 3; z++) {
          P.array[j + z] = v[z];
          Q.array[j + z] = i < n - 1 ? b[z] : 2 * v[z] - c[z];
        }
        D.array[j] = k * 2 - 1;
        D.array[j + 1] = 0;
        D.array[j + 2] = lv ? lv[i] : 1;
      }
    }
    for (const x of [P, Q, D]) {
      x.clearUpdateRanges();
      x.addUpdateRange(0, n * 6);
      x.needsUpdate = true;
    }
    this.g.setDrawRange(0, (n - 1) * 6);
  }
  dispose() {
    this.g.dispose();
    this.m.material.dispose();
  }
}

/** Bụi lơ lửng trong luồng đèn. */
export function dust() {
  const n = 130,
    p = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) p.set([(Math.random() - 0.5) * 3.2, Math.random() * 1.7, (Math.random() - 0.6) * 1.8], i * 3);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  const m = new THREE.Points(
    g,
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { t: { value: 0 }, s: { value: 6 } },
      vertexShader: `uniform float t,s;varying float a;void main(){vec3 p=position;float k=p.x*37.+p.z*11.;
        p.x+=sin(t*.11+k)*.09;p.y=mod(p.y+t*.008*(1.+sin(k)),1.7);p.z+=cos(t*.09+k*1.3)*.07;
        a=(.5+.5*sin(t*.6+k*3.))*smoothstep(0.,.25,p.y)*smoothstep(1.7,1.2,p.y);vec4 q=modelViewMatrix*vec4(p,1.);gl_PointSize=s*(.5+.5*fract(k))/-q.z;gl_Position=projectionMatrix*q;}`,
      fragmentShader:
        'varying float a;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vec3(1.,.86,.66)*.55,a*.34*smoothstep(1.,0.,r));}',
    }),
  );
  m.frustumCulled = false;
  m.raycast = () => {};
  return m;
}
