import * as THREE from 'three'
import { BUMP, NOISE } from './glsl'
import type { HennaMaps } from '../henna/load'

type Shader = THREE.WebGLProgramParametersWithUniforms
export type Uniforms = Record<string, THREE.IUniform>

export const time: THREE.IUniform<number> = { value: 0 }
export const sunDir: THREE.IUniform<THREE.Vector3> = { value: new THREE.Vector3(0.5, 0.8, 0.4).normalize() }

/** Patch a standard material with chunks and shared uniforms. */
export function patch<T extends THREE.Material>(m: T, key: string, uniforms: Uniforms, o: { vPars?: string; vert?: Record<string, string>; fPars?: string; frag?: Record<string, string> }): T {
  m.onBeforeCompile = (s: Shader) => {
    Object.assign(s.uniforms, uniforms)
    s.vertexShader = (o.vPars ?? '') + '\n' + s.vertexShader
    s.fragmentShader = (o.fPars ?? '') + '\n' + s.fragmentShader
    for (const [k, v] of Object.entries(o.vert ?? {})) s.vertexShader = s.vertexShader.replace(`#include <${k}>`, `#include <${k}>\n${v}`)
    for (const [k, v] of Object.entries(o.frag ?? {})) s.fragmentShader = s.fragmentShader.replace(`#include <${k}>`, `#include <${k}>\n${v}`)
  }
  m.customProgramCacheKey = () => key
  return m
}

/* ------------------------------------------------------------------ skin */
export interface SkinUniforms extends Uniforms {
  uProgress: THREE.IUniform<number>
  uDry: THREE.IUniform<number>
  uStain: THREE.IUniform<number>
}
export function makeSkin(map: THREE.Texture, maps: HennaMaps, plane: { x0: number; x1: number; y0: number; y1: number }, o: { tone?: THREE.ColorRepresentation; side?: number } = {}) {
  const u: SkinUniforms = {
    uProgress: { value: 0 }, uDry: { value: 0 }, uStain: { value: 0 },
    uHenna: { value: maps.henna }, uCrease: { value: maps.creases }, uHasCrease: { value: maps.creases ? 1 : 0 },
    uTone: { value: new THREE.Color(o.tone ?? '#ab876f') }, uSun: sunDir,
    uPlane: { value: new THREE.Vector2(plane.x1 - plane.x0, plane.y1 - plane.y0) },
    uSide: { value: o.side ?? 0 },
  }
  const mat = new THREE.MeshPhysicalMaterial({ map, roughness: 0.52, sheen: 0.25, sheenRoughness: 0.5, sheenColor: new THREE.Color('#ffb48a'), specularIntensity: 0.55 })
  patch(mat, 'skin', u, {
    vPars: `attribute vec2 aPlane; attribute vec2 aBake; varying vec2 vPlane; varying vec2 vBake; varying vec3 vObj;`,
    vert: { begin_vertex: 'vPlane=aPlane; vBake=aBake; vObj=position;' },
    fPars: `uniform sampler2D uHenna,uCrease; uniform float uProgress,uDry,uStain,uHasCrease,uSide; uniform vec3 uTone,uSun; uniform vec2 uPlane; uniform mat3 normalMatrix;
      varying vec2 vPlane; varying vec2 vBake; varying vec3 vObj; ${NOISE}
      float gPaste, gStain, gSkinAO; vec3 gSkin;
      float pasteAt(vec2 p, float crumble){ vec2 h=texture2D(uHenna,p).rg; float r=smoothstep(h.g-.0004,h.g+.0035,uProgress); float f=smoothstep(crumble-.12,crumble+.12,h.r+.25); return h.r*r*f; }
    `,
    frag: {
      map_fragment: /* glsl */ `
        float nz=vBake.y*2.-1.;
        float sideMask=smoothstep(.02,.2,abs(nz))*(uSide==0.?1.:step(0.,nz*uSide));
        float palm=smoothstep(-.2,.55,nz);
        vec3 tex=diffuseColor.rgb;
        float lum=dot(tex,vec3(.3,.59,.11));
        gSkin=mix(vec3(lum),tex,.28)*uTone*1.95;
        gSkin=mix(gSkin,gSkin*vec3(1.14,1.06,1.03)+vec3(.02,.005,.002),palm);
        float mott=fbm(vObj*vec3(6.)); float fine=fbm(vObj*26.);
        gSkin*=mix(vec3(.93,.86,.83),vec3(1.05,1.06,1.05),smoothstep(.25,.7,mott));
        gSkin*=.95+.1*fine;
        float cr=uHasCrease*texture2D(uCrease,vPlane).r*palm;
        gSkin*=mix(vec3(1.),vec3(.7,.5,.42),cr*.55);
        gSkin=mix(gSkin,gSkin*vec3(1.08,.8,.74),smoothstep(.95,.55,vBake.x)*.55);
        vec2 hh=texture2D(uHenna,vPlane,.6).rg;
        float drawn=smoothstep(hh.g-.0004,hh.g+.0035,uProgress);
        float grain=vnoise(vObj*70.)*.6+vnoise(vObj*24.)*.55;
        float gone=smoothstep(0.,1.,uStain)*1.75-.1;
        gPaste=smoothstep(.12,.42,hh.r)*drawn*sideMask*(1.-smoothstep(grain-.12,grain+.12,gone-.2));
        gStain=smoothstep(.04,.5,hh.r)*drawn*sideMask*smoothstep(.0,.5,uStain);
        vec3 wet=mix(vec3(.062,.060,.022),vec3(.105,.098,.036),grain);
        vec3 dry=mix(vec3(.050,.032,.018),vec3(.12,.078,.042),grain);
        vec3 stainCol=mix(vec3(.36,.085,.02),vec3(.085,.014,.008),smoothstep(.2,1.,uStain));
        stainCol*=.86+.28*mott;
        diffuseColor.rgb=mix(gSkin,mix(gSkin,gSkin*.12+stainCol*.8,.96),gStain);
        diffuseColor.rgb=mix(diffuseColor.rgb,mix(wet,dry,uDry),gPaste);`,
      roughnessmap_fragment: /* glsl */ `
        roughnessFactor=mix(roughnessFactor+.1*(vnoise(vObj*40.)-.5),mix(.3,.86,uDry),gPaste);`,
      normal_fragment_maps: /* glsl */ `
        {
          vec3 Tx=normalMatrix*vec3(1.,0.,0.), Ty=normalMatrix*vec3(0.,1.,0.);
          Tx=normalize(Tx-normal*dot(Tx,normal)); Ty=normalize(Ty-normal*dot(Ty,normal));
          vec2 px=1.2/vec2(textureSize(uHenna,0));
          float gone=smoothstep(0.,1.,uStain)*1.6-.12;
          vec2 g=vec2(pasteAt(vPlane+vec2(px.x,0.),gone)-pasteAt(vPlane-vec2(px.x,0.),gone),pasteAt(vPlane+vec2(0.,px.y),gone)-pasteAt(vPlane-vec2(0.,px.y),gone));
          g*=1.15*sideMask*(1.-smoothstep(.7,1.,uStain));
          float cr2=0.; vec2 cg=vec2(0.);
          if(uHasCrease>.5){ vec2 q=2./vec2(textureSize(uCrease,0));
            cg=vec2(texture2D(uCrease,vPlane+vec2(q.x,0.)).r-texture2D(uCrease,vPlane-vec2(q.x,0.)).r,texture2D(uCrease,vPlane+vec2(0.,q.y)).r-texture2D(uCrease,vPlane-vec2(0.,q.y)).r)*palm; }
          float e=.012; vec3 mp=vObj*30.;
          float n0=vnoise(mp); vec2 mg=vec2(vnoise(mp+vec3(.35,0.,0.))-n0,vnoise(mp+vec3(0.,.35,0.))-n0)*.16*(1.-gPaste);
          vec3 mp2=vObj*85.; float n1=vnoise(mp2); mg+=vec2(vnoise(mp2+vec3(.4,0.,0.))-n1,vnoise(mp2+vec3(0.,.4,0.))-n1)*mix(.12,.3*uDry,gPaste);
          normal=normalize(normal-Tx*(g.x-cg.x*.55+mg.x)-Ty*(g.y-cg.y*.55+mg.y));
        }`,
      aomap_fragment: /* glsl */ `
        {
          float ao=vBake.x*vBake.x;
          reflectedLight.indirectDiffuse*=mix(vec3(ao),pow(vec3(ao),vec3(.62,1.05,1.2)),1.-gPaste);
          reflectedLight.directDiffuse*=mix(.72,1.,smoothstep(.3,.8,vBake.x));
          reflectedLight.indirectSpecular*=ao; 
          vec3 L=normalize((viewMatrix*vec4(uSun,0.)).xyz);
          float ndl=dot(normal,L), ndv=saturate(dot(normal,normalize(vViewPosition)));
          float band=smoothstep(-.45,.05,ndl)*(1.-smoothstep(.05,.55,ndl));
          reflectedLight.directDiffuse+=gSkin*vec3(.55,.12,.05)*band*.2*(1.-gPaste)*(1.-gStain*.7);
          reflectedLight.directDiffuse+=gSkin*vec3(1.,.35,.18)*pow(1.-ndv,3.)*saturate(.4-ndl)*.35*(1.-gPaste);
        }`,
    },
  })
  return { mat, u }
}

/* ------------------------------------------------------- procedural solids */
export function surface(kind: 'stone' | 'wood' | 'bark' | 'soil' | 'silk', a: string, b: string, o: { scale?: number; bump?: number; rough?: number; extra?: string; uniforms?: Uniforms; metal?: number } = {}) {
  const { scale = 1, bump = 1, rough = 0.85 } = o
  const m = new THREE.MeshStandardMaterial({ roughness: rough, metalness: o.metal ?? 0 })
  const field = {
    stone: `float n=fbm(p*3.); float sp=vnoise(p*46.); float pit=smoothstep(.62,.8,vnoise(p*15.)); h=n*.6+sp*.12-pit*.35; k=n*.8+(sp-.5)*.55-pit*.3;`,
    wood: `vec3 q=p*vec3(1.1,9.,7.); float n=fbm(q+fbm(p*2.)*2.5); float l=vnoise(vec3(p.x*2.,p.y*60.,p.z*60.)); h=n*.5+l*.35; k=n*1.1+(l-.5)*.35;`,
    bark: `float n=fbm(p*vec3(9.,2.2,9.)); h=n; k=n*1.2;`,
    soil: `float n=fbm(p*2.2); float g=fbm(p*13.); h=n*.8+g*.55; k=n*.5+g*.6;`,
    silk: `float n=fbm(p*1.2); float l=vnoise(p*vec3(120.,120.,30.)); h=l*.05; k=n*.7+l*.2;`,
  }[kind]
  return patch(m, `surf-${kind}-${o.extra ? 'x' : ''}`, { uA: { value: new THREE.Color(a) }, uB: { value: new THREE.Color(b) }, uScale: { value: scale }, uBump: { value: bump }, ...o.uniforms }, {
    vPars: 'varying vec3 vObj;',
    vert: { begin_vertex: 'vObj=position;' },
    fPars: `varying vec3 vObj; uniform vec3 uA,uB; uniform float uScale,uBump; ${NOISE} ${BUMP} float gH;`,
    frag: {
      color_fragment: `{ vec3 p=vObj*uScale; float h,k; ${field} gH=h; diffuseColor.rgb=mix(uA,uB,clamp(k,0.,1.)); ${o.extra ?? ''} }`,
      normal_fragment_maps: `normal=bumpN(normal,-vViewPosition,gH*.06*uBump,faceDirection);`,
    },
  })
}

export function gold(color = '#d9a94f', rough = 0.24) {
  return new THREE.MeshPhysicalMaterial({ color, metalness: 1, roughness: rough, clearcoat: 0.25, clearcoatRoughness: 0.25 })
}
