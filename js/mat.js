// The materials. Everything is painted with vertex colours; these shaders add rim light, painted texture, wind and glow.
import * as THREE from '../vendor/three.module.min.js';
export const U = { time: { value: 0 }, night: { value: 0 }, rim: { value: new THREE.Color('#ffe9c4') }, wind: { value: 1 }, wet: { value: 0 } };
const NOISE = 'float hs(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}';
export const GLSL_NOISE = NOISE;
// o.kind: 'solid' (people and props), 'leaf' (sways in the wind), 'ground' (fine painted grain)
export function paint(kind = 'solid', o = {}) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, ...o }); m.keep = true;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uTime: U.time, uNight: U.night, uRim: U.rim, uWind: U.wind, uWet: U.wet });
    const glow = kind === 'solid';
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nuniform float uTime,uWind;varying vec3 vW;${glow ? 'attribute float glow;varying float vGlow;' : ''}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n${glow ? 'vGlow=glow;' : ''}
#ifdef USE_INSTANCING
vec4 wp=modelMatrix*instanceMatrix*vec4(transformed,1.);
#else
vec4 wp=modelMatrix*vec4(transformed,1.);
#endif
${kind === 'leaf' ? 'float sw=uWind*max(0.,transformed.y)*.035;transformed.x+=sin(uTime*1.3+wp.x*.35+wp.z*.2)*sw+sin(uTime*3.1+wp.x*1.7)*sw*.25;transformed.z+=cos(uTime*1.1+wp.z*.4)*sw*.7;' : ''}vW=wp.xyz;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform float uNight,uTime,uWet;uniform vec3 uRim;varying vec3 vW;${glow ? 'varying float vGlow;' : ''}${NOISE}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n${kind === 'ground' ? 'float gn=ns(vW.xz*.55)*.5+ns(vW.xz*2.3)*.3+ns(vW.xz*9.)*.2;diffuseColor.rgb*=.8+gn*.42;diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.62,.66,.75),uWet);' : 'float gn=ns(vW.xz*3.1+vW.y*2.7);diffuseColor.rgb*=.93+gn*.12;'}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n{float fr=pow(1.-saturate(dot(normalize(vViewPosition),normal)),${kind === 'ground' ? '5.' : '2.6'});totalEmissiveRadiance+=uRim*diffuseColor.rgb*fr*${kind === 'ground' ? '.12' : '.55'}*(1.-uNight*.45);}${glow ? 'if(vGlow<-1.5)totalEmissiveRadiance+=vec3(1.,.62,.22)*uNight*1.5;else totalEmissiveRadiance+=diffuseColor.rgb*(vGlow>0.?vGlow*1.5:-vGlow*uNight*1.3);' : ''}`);
  };
  m.customProgramCacheKey = () => 'paint' + kind + (o.side || 0); return m;
}
export const kitMat = paint('solid'), kitMat2 = paint('solid', { side: THREE.DoubleSide }), leafMat = paint('leaf', { side: THREE.DoubleSide }), groundMat = paint('ground');
