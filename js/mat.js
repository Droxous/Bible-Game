// The materials. Things are coloured corner by corner; these shaders add the surface (cloth, stone, wood…), rim light, sky light, wind and glow.
import * as THREE from '../vendor/three.module.min.js';
import { surfaces, SCALE, BUMP, ROUGH, METAL, M } from './surface.js';
const col = c => ({ value: new THREE.Color(c) });
export const U = { time: { value: 0 }, night: { value: 0 }, rim: col('#ffe9c4'), wind: { value: 1 }, wet: { value: 0 }, s1: col('#dff2fb'), s2: col('#86c8f5'), s3: col('#b89a6c'), surf: { value: null } };
const NOISE = 'float hs(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}';
export const GLSL_NOISE = NOISE;
const arr = a => `float[${a.length}](${a.map(v => v.toFixed(3)).join(',')})`;
const TABLES = `const float SC[${SCALE.length}]=${arr(SCALE)};const float BU[${SCALE.length}]=${arr(BUMP)};const float RO[${SCALE.length}]=${arr(ROUGH)};const float ME[${SCALE.length}]=${arr(METAL)};`;
// bends the light over the bumps. sg is the slope of the surface in the space of the shape itself, so it stays put when things move
const BEND = `{vec3 vp=-vViewPosition,px=dFdx(vp),py=dFdy(vp);vec2 dh=vec2(dot(sg,dFdx(vP)),dot(sg,dFdy(vP)));vec3 r1=cross(py,normal),r2=cross(normal,px);float dt=dot(px,r1)*faceDirection;vec3 gr=sign(dt)*(dh.x*r1+dh.y*r2);normal=normalize(abs(dt)*normal-gr);}`;
const SKY = `vec3 skyc(vec3 d){return d.y>0.?mix(uS1,uS2,smoothstep(0.,.55,d.y)):mix(uS1*.8,uS3,smoothstep(0.,-.25,d.y));}`;
// kind: 'solid' (people and things), 'crowd' (many people at once), 'ground'
export function paint(kind = 'solid', o = {}) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1, ...o }); m.keep = true; const G = kind === 'ground', C = kind === 'crowd';
  m.onBeforeCompile = s => {
    U.surf.value ||= surfaces(); Object.assign(s.uniforms, { uTime: U.time, uNight: U.night, uRim: U.rim, uWind: U.wind, uWet: U.wet, uS1: U.s1, uS2: U.s2, uS3: U.s3, uSurf: U.surf });
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nuniform float uTime,uWind;varying vec3 vW,vP,vN0;${G ? 'attribute vec4 gk;varying vec4 vK;' : 'attribute float glow,mt;varying float vGlow,vMt;'}${C ? 'attribute vec3 pa,pb;attribute vec2 wk;' : ''}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvP=position;vN0=normal;${G ? 'vK=gk;' : 'vGlow=glow;vMt=mt;'}
${C ? 'transformed=mix(position,mix(pa,pb,.5+.5*sin(wk.x)),wk.y);' : ''}
#ifdef USE_INSTANCING
vec4 wp=modelMatrix*instanceMatrix*vec4(transformed,1.);
#else
vec4 wp=modelMatrix*vec4(transformed,1.);
#endif
${G ? '' : `if(mt>${M.leaf - .5}&&mt<${M.leaf + .5}){float sw=uWind*max(0.,transformed.y)*.016;transformed.x+=sin(uTime*1.3+wp.x*.35+wp.z*.2)*sw+sin(uTime*4.+wp.x*2.7+wp.y*3.)*sw*.35;transformed.z+=cos(uTime*1.1+wp.z*.4)*sw*.7+cos(uTime*3.6+wp.z*3.1+wp.y*2.)*sw*.3;}`}vW=wp.xyz;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform highp sampler2DArray uSurf;uniform float uNight,uTime,uWet;uniform vec3 uRim,uS1,uS2,uS3;varying vec3 vW,vP,vN0;${G ? 'varying vec4 vK;' : 'varying float vGlow,vMt;'}${NOISE}${SKY}${TABLES}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\nvec3 sg=vec3(0.);float hol=1.,ro=.9,me=0.;${G ? `
float mac=ns(vW.xz*.11)*.55+ns(vW.xz*.43)*.45;vec4 t0=texture(uSurf,vec3(vP.xz*SC[10],10.)),t1=texture(uSurf,vec3(vP.xz*SC[11],11.)),t2=texture(uSurf,vec3(vP.xz*SC[12]+.3,12.)),t3=texture(uSurf,vec3(vP.zx*SC[10]*.21,10.));
vec4 k=vK;k/=max(.001,k.x+k.y+k.z+k.w);vec4 h=k*(vec4(t0.a,t1.a,t2.a,t0.a*.9)+.25);float mx=max(max(h.x,h.y),max(h.z,h.w));h=max(vec4(0.),h-mx+.36);h/=h.x+h.y+h.z+h.w;
vec4 tt=t0*h.x+t1*h.y+t2*h.z+mix(t1,t0,.5)*h.w;sg=vec3(tt.r-.5,0.,tt.g-.5)*4.*(.9*h.x+1.1*h.y+1.4*h.z+.8*h.w);diffuseColor.rgb*=(.42+tt.b*1.16)*(.8+mac*.34)*(.86+t3.b*.28);hol=tt.a;ro=mix(.97,.4,uWet*(1.-hol*.6));diffuseColor.rgb*=mix(vec3(1.),vec3(.55,.58,.66),uWet);` : `
int mi=int(vMt+.5);float fm=float(mi);me=ME[mi];ro=RO[mi];if(mi>0){vec3 q=vP*SC[mi],bw=pow(abs(normalize(vN0)),vec3(5.));bw/=bw.x+bw.y+bw.z;vec4 tx=texture(uSurf,vec3(q.zy,fm)),ty=texture(uSurf,vec3(q.xz,fm)),tz=texture(uSurf,vec3(q.xy,fm)),ta=tx*bw.x+ty*bw.y+tz*bw.z;
sg=(vec3(0.,tx.g-.5,tx.r-.5)*bw.x+vec3(ty.r-.5,0.,ty.g-.5)*bw.y+vec3(tz.rg-.5,0.)*bw.z)*4.*BU[mi];hol=ta.a;diffuseColor.rgb*=.46+ta.b*1.12;ro=clamp(ro+(.8-hol)*.25,.08,1.);if(mi==1)diffuseColor.rgb=pow(diffuseColor.rgb,vec3(.8,.84,.86));}
${o.side ? 'if(mi==8||mi==9){float nd=length(vViewPosition);if(nd<3.4&&fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))>smoothstep(1.7,3.4,nd))discard;}' : ''}
if(mi>2&&mi<6)diffuseColor.rgb*=.9+.2*ns(vW.xz*.7+vW.y*.5);ro=mix(ro,ro*.6,uWet);`}`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=ro;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=me;')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${G ? '' : '#ifdef DOUBLE_SIDED\nif(mi==8)normal=normalize(vNormal);\n#endif'}\nvec3 nn=normal;${BEND}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
{vec3 vd=normalize(vViewPosition);float nv=saturate(dot(vd,normal)),fr=pow(1.-saturate(dot(vd,nn)),${G ? '5.' : '3.'});totalEmissiveRadiance+=uRim*diffuseColor.rgb*fr*${G ? '.1' : '(mi==2||mi==6||mi==13?.75:.4)'}*(1.-uNight*.45)*hol;
vec3 rd=inverseTransformDirection(reflect(-vd,normal),viewMatrix);vec3 f0=mix(vec3(.04),diffuseColor.rgb,me);totalEmissiveRadiance+=skyc(rd)*(f0+(1.-f0)*pow(1.-nv,5.)*(1.-ro))*(1.-ro*.75)*hol*${G ? '(.35+uWet*.8)' : 'mix(.8,1.25,me)'};}
${G ? '' : 'if(vGlow<-1.5)totalEmissiveRadiance+=vec3(1.,.62,.22)*uNight*1.5;else totalEmissiveRadiance+=diffuseColor.rgb*(vGlow>0.?vGlow*1.5:-vGlow*uNight*1.3);'}`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
reflectedLight.indirectDiffuse*=.55+.45*hol;reflectedLight.directDiffuse*=.8+.2*hol;
#if NUM_DIR_LIGHTS > 0
${G ? '' : `if(mi==1){reflectedLight.indirectDiffuse*=1.22;float nl=dot(nn,directionalLights[0].direction);reflectedLight.directDiffuse+=diffuseColor.rgb*directionalLights[0].color*vec3(.075,.018,.008)*smoothstep(-.4,.1,nl)*smoothstep(.6,.05,nl);}
if(mi==8){vec3 vd=normalize(vViewPosition);float tr=pow(saturate(dot(vd,-directionalLights[0].direction)),3.);reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(1.1,1.2,.35)*directionalLights[0].color*(tr*.22+.03);}`}
#endif`);
  };
  m.customProgramCacheKey = () => 'paint' + kind + (o.side || 0); return m;
}
// grass: thin blades that bend in the wind and let the sun shine through. A patch of tufts travels with the camera;
// each tuft reads the height and colour of the ground from a small map, so there is thick grass near and none is wasted far away
export const grassMat = g => { const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }); m.onBeforeCompile = s => { Object.assign(s.uniforms, { uTime: U.time, uWind: U.wind, ...g }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime,uWind,uS,uIn;uniform vec2 uC;uniform vec4 uMap;uniform vec3 uTip;uniform highp sampler2D uCol,uHgt;attribute vec4 of;attribute float tip;varying float vH;varying vec3 vTip;' + NOISE).replace('#include <begin_vertex>', `vec2 gp=of.xy*uS;gp+=uS*floor((uC-gp)/uS+.5);vec2 uvm=(gp-uMap.xy)/uMap.zw;vec4 gc=texture2D(uCol,uvm);float gh=texture2D(uHgt,uvm).r;vec2 ed=abs(gp-uC)/uS*2.;float edge=1.-smoothstep(.72,.98,max(ed.x,ed.y));if(uIn>0.)edge*=smoothstep(uIn*.72,uIn*.98,max(abs(gp.x-uC.x),abs(gp.y-uC.y)));
float dens=ns(gp*.35)*.7+ns(gp*1.7)*.3;float ok=step(of.w*.55+.12,gc.a)*step(0.,uvm.x)*step(uvm.x,1.)*step(0.,uvm.y)*step(uvm.y,1.);float sz=edge*ok*(.55+dens*.75)*(.75+fract(of.z*7.)*.5);float cr=cos(of.z*6.2832),sr=sin(of.z*6.2832);vec3 transformed=position;transformed.xz=mat2(cr,-sr,sr,cr)*transformed.xz;transformed*=vec3(max(sz,.4*edge*ok),sz,max(sz,.4*edge*ok));vNormal=normalize(normalMatrix*vec3(cr*normal.x+sr*normal.z,normal.y,cr*normal.z-sr*normal.x));
vH=tip;vTip=uTip;vColor.rgb=gc.rgb*(.86+fract(of.w*13.)*.24);float gust=ns(gp*.16+vec2(uTime*.55,uTime*.3))*.9+.1;float sw=uWind*tip*tip*sz*(gust*.2+sin(uTime*2.6+gp.x*1.7+gp.y*1.3)*.035);transformed.x+=sw;transformed.z+=sw*.5;transformed.y-=sw*.3;transformed+=vec3(gp.x,gh-.02,gp.y);`);
 s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vH;varying vec3 vTip;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb=mix(diffuseColor.rgb*.8,diffuseColor.rgb*vTip,vH);').replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal=normalize(vNormal);').replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n#if NUM_DIR_LIGHTS > 0\n{vec3 vd=normalize(vViewPosition);reflectedLight.directDiffuse+=diffuseColor.rgb*directionalLights[0].color*vec3(.9,1.,.4)*pow(saturate(dot(vd,-directionalLights[0].direction)),2.)*.3*vH;}\n#endif').replace('#include <dithering_fragment>', 'gl_FragColor.a=.3;'); }; m.customProgramCacheKey = () => 'grass'; return m; };
export const kitMat = paint('solid'), kitMat2 = paint('solid', { side: THREE.DoubleSide }), groundMat = paint('ground'), crowdMat = paint('crowd');
