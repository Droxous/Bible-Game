// The finishing touches on every picture: soft glow around bright things, sun rays, warmer colours and darker corners.
import { THREE, clamp } from './util.js';
const V = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
export class Post {
  constructor(R) {
    this.R = R; this.on = true; const T = (o = {}) => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false, ...o }); this.full = T({ depthBuffer: true, samples: 4 }); this.a = T(); this.b = T(); this.c = T(); this.d = T(); this.r = T();
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.quad.frustumCulled = false; this.sc = new THREE.Scene(); this.sc.add(this.quad);
    const S = (f, u) => new THREE.ShaderMaterial({ vertexShader: V, fragmentShader: 'varying vec2 u;' + f, uniforms: Object.fromEntries(Object.entries(u).map(([k, v]) => [k, { value: v }])), depthTest: false, depthWrite: false });
    this.bright = S('uniform sampler2D t;uniform vec2 p;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 o=vec2(float(i-(i/2)*2)-.5,float(i/2)-.5)*2.;c+=min(texture2D(t,u+o*p).rgb,vec3(8.));}c*=.25;float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(.92,1.9,l),1.);}', { t: null, p: new THREE.Vector2() });
    this.blur = S('uniform sampler2D t;uniform vec2 d;void main(){vec3 c=texture2D(t,u).rgb*.227;c+=(texture2D(t,u+d*1.385).rgb+texture2D(t,u-d*1.385).rgb)*.316;c+=(texture2D(t,u+d*3.231).rgb+texture2D(t,u-d*3.231).rgb)*.0703;gl_FragColor=vec4(c,1.);}', { t: null, d: new THREE.Vector2() });
    this.rays = S('uniform sampler2D t;uniform vec2 s;void main(){vec2 d=(s-u)*.045;vec2 q=u;vec3 c=vec3(0.);float w=1.;for(int i=0;i<20;i++){c+=min(texture2D(t,q).rgb,vec3(3.))*w;q+=d;w*=.93;}gl_FragColor=vec4(c*.045,1.);}', { t: null, s: new THREE.Vector2() });
    this.mix = S(`uniform sampler2D t,b1,b2,ry;uniform float k,rk,vig,fade;uniform vec3 fc;uniform float tm;
vec3 neutral(vec3 c){float x=min(c.r,min(c.g,c.b));float o=x<.08?x-6.25*x*x:.04;c-=o;float p=max(c.r,max(c.g,c.b));if(p<.76)return c;float d=.24;float np=1.-d*d/(p+d-.76);c*=np/p;float g=1.-1./(.15*(p-np)+1.);return mix(c,vec3(np),g);}
vec3 enc(vec3 c){return mix(1.055*pow(max(c,vec3(0.)),vec3(1./2.4))-.055,c*12.92,vec3(lessThanEqual(c,vec3(.0031308))));}
void main(){vec3 c=texture2D(t,u).rgb;c+=(texture2D(b1,u).rgb*.55+texture2D(b2,u).rgb*.6)*k+texture2D(ry,u).rgb*rk;c=neutral(c*1.04);float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,1.04);c=mix(c,c*c*(3.-2.*c),.16);vec2 q=u-.5;c*=1.-dot(q,q)*vig;c=enc(c);c=mix(c,fc,fade);c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.;gl_FragColor=vec4(c,1.);}`, { t: null, b1: null, b2: null, ry: null, k: .8, rk: 0, vig: .55, fade: 0, fc: new THREE.Color('#000'), tm: 0 });
    this.v = new THREE.Vector3(); this.f = new THREE.Vector3();
  }
  size(w, h) { this.full.setSize(w, h); const q = (d, s) => d.setSize(Math.max(2, w / s | 0), Math.max(2, h / s | 0)); q(this.a, 4); q(this.b, 4); q(this.c, 8); q(this.d, 8); q(this.r, 6); this.w = w; this.h = h; }
  samples(n) { if (this.full.samples !== n) { this.full.samples = n; this.full.dispose(); } }
  pass(mat, to) { this.quad.material = mat; this.R.setRenderTarget(to); this.R.render(this.sc, this.cam); }
  render(scene, cam, sunDir, night) {
    const R = this.R; if (!this.on) { R.toneMapping = THREE.NeutralToneMapping; R.setRenderTarget(null); R.render(scene, cam); return; }
    R.toneMapping = THREE.NoToneMapping; R.setRenderTarget(this.full); R.render(scene, cam); const B = this.bright.uniforms, L = this.blur.uniforms, auto = R.shadowMap.autoUpdate; R.shadowMap.autoUpdate = false;
    B.t.value = this.full.texture; B.p.value.set(1 / this.w, 1 / this.h); this.pass(this.bright, this.a);
    // is the sun on the screen?
    let rk = 0; cam.getWorldDirection(this.f); const face = this.f.dot(sunDir); if (face > .2 && night < .9) { this.v.copy(cam.position).addScaledVector(sunDir, 300).project(cam); const edge = Math.max(Math.abs(this.v.x), Math.abs(this.v.y)); rk = clamp((1.7 - edge) / .8) * clamp((face - .2) * 3) * (1 - night); if (rk > .01) { this.rays.uniforms.t.value = this.a.texture; this.rays.uniforms.s.value.set(this.v.x * .5 + .5, this.v.y * .5 + .5); this.pass(this.rays, this.r); } }
    L.t.value = this.a.texture; L.d.value.set(4 / this.w, 0); this.pass(this.blur, this.b); L.t.value = this.b.texture; L.d.value.set(0, 4 / this.h); this.pass(this.blur, this.a);
    L.t.value = this.a.texture; L.d.value.set(10 / this.w, 0); this.pass(this.blur, this.c); L.t.value = this.c.texture; L.d.value.set(0, 10 / this.h); this.pass(this.blur, this.d); L.t.value = this.d.texture; L.d.value.set(18 / this.w, 0); this.pass(this.blur, this.c); L.t.value = this.c.texture; L.d.value.set(0, 18 / this.h); this.pass(this.blur, this.d);
    const M = this.mix.uniforms; M.t.value = this.full.texture; M.b1.value = this.a.texture; M.b2.value = this.d.texture; M.ry.value = this.r.texture; M.rk.value = rk * .55; this.pass(this.mix, null); R.shadowMap.autoUpdate = auto;
  }
}
