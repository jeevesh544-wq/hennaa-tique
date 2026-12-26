import * as THREE from 'three'
import { NOISE } from './glsl'
import { patch, sunDir, time, type Uniforms } from './materials'
import type { Plant } from './geometry'

const VERT_PARS = /* glsl */ `
attribute vec3 aLeaf; varying vec2 vLeafUv; varying float vRnd;
uniform float uTime,uGrow,uDetach,uWind; uniform vec3 uTo;`
const VERT = /* glsl */ `
  vLeafUv=uv; vRnd=fract(aLeaf.y*3.7);
  { float g=smoothstep(aLeaf.x,aLeaf.x+.16,uGrow);
    g*=1.+.12*sin(g*3.14159);
    transformed*=g;
    float w=uTime*1.25+aLeaf.y;
    transformed.y+=(sin(w)*.055+sin(w*2.3+1.)*.025)*uWind*position.x*position.x;
    transformed.z+=sin(w*.8+2.)*.04*uWind*position.x*position.x;
    #ifdef USE_INSTANCING
    vec3 o=instanceMatrix[3].xyz; float s2=dot(instanceMatrix[0].xyz,instanceMatrix[0].xyz);
    vec3 off=vec3(sin(uTime*.55+o.y*1.6),0.,cos(uTime*.47+o.y*1.3+o.x))*.018*uWind*o.y;
    float sel=step(aLeaf.z,.42);
    float d=smoothstep(aLeaf.z*1.4,aLeaf.z*1.4+.55,uDetach)*sel;
    if(d>0.){ float a=d*5.+aLeaf.y; mat2 rot=mat2(cos(a),-sin(a),sin(a),cos(a)); transformed.xy=rot*transformed.xy; transformed.yz=rot*transformed.yz;
      vec3 to=uTo-o+vec3(sin(aLeaf.y*7.)*1.5,sin(aLeaf.y*13.)*.9,cos(aLeaf.y*5.)*.5);
      off+=to*d*d*1.25+vec3(sin(a),sin(d*3.14159)*.55,cos(a))*.32*sin(d*3.14159); }
    transformed+=transpose(mat3(instanceMatrix))*off/s2;
    #endif
  }`

/** Waxy leaf with veins and light passing through the blade. */
export function leafMaterial(o: { young?: string; old?: string; wind?: number; veins?: boolean } = {}) {
  const u = {
    uTime: time, uGrow: { value: 2 }, uDetach: { value: 0 }, uWind: { value: o.wind ?? 1 }, uTo: { value: new THREE.Vector3(0, 1, 4) },
    uYoung: { value: new THREE.Color(o.young ?? '#7d9142') }, uOld: { value: new THREE.Color(o.old ?? '#27421f') }, uSun: sunDir, uVeins: { value: o.veins === false ? 0 : 1 },
  } satisfies Uniforms
  const m = patch(new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.46 }), 'leaf', u, {
    vPars: VERT_PARS, vert: { begin_vertex: VERT },
    fPars: `varying vec2 vLeafUv; varying float vRnd; uniform vec3 uYoung,uOld,uSun; uniform float uVeins; ${NOISE} vec3 gLeaf;`,
    frag: {
      map_fragment: /* glsl */ `
        float ax=abs(vLeafUv.y*2.-1.);
        float side=abs(fract((vLeafUv.x-ax*.16)*8.)-.5)*2.;
        float vein=max(smoothstep(.10,.02,ax),smoothstep(.86,.99,side)*.5*(1.-ax*.6))*uVeins;
        gLeaf=mix(uOld,uYoung,clamp(vRnd*.75+vLeafUv.x*.2,0.,1.));
        gLeaf*=.82+.36*vnoise(vec3(vLeafUv*vec2(9.,5.),vRnd*30.));
        gLeaf=mix(gLeaf,gLeaf*1.5+vec3(.05,.06,.015),vein*.75);
        diffuseColor.rgb=gLeaf;`,
      aomap_fragment: /* glsl */ `{
        vec3 L=normalize((viewMatrix*vec4(uSun,0.)).xyz), Vw=normalize(vViewPosition);
        float back=saturate(-dot(normal,L)); float thru=pow(saturate(dot(Vw,-L)*.5+.5),2.);
        reflectedLight.directDiffuse+=gLeaf*vec3(1.55,1.35,.42)*(back*.85+thru*.3)*(.85+.3*(1.-vein));
      }`,
    },
  })
  const depth = patch(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }), 'leaf-depth', u, {
    vPars: VERT_PARS.replace('attribute', 'attribute'), vert: { begin_vertex: VERT },
  })
  return { mat: m, depth, u }
}

export function leafInstances(geo: THREE.BufferGeometry, mat: { mat: THREE.Material; depth: THREE.Material }, leaves: Plant['leaves']) {
  const g = geo.clone()
  const mesh = new THREE.InstancedMesh(g, mat.mat, leaves.length)
  const a = new Float32Array(leaves.length * 3)
  leaves.forEach((l, i) => { mesh.setMatrixAt(i, l.m); a.set([l.birth, l.phase, l.sel], i * 3) })
  g.setAttribute('aLeaf', new THREE.InstancedBufferAttribute(a, 3))
  mesh.customDepthMaterial = mat.depth
  mesh.castShadow = mesh.receiveShadow = true
  mesh.frustumCulled = false
  return mesh
}

/** Stem bark that thickens and lengthens with growth. */
export function stemMaterial(grow: THREE.IUniform<number>) {
  const u = { uTime: time, uGrow: grow, uA: { value: new THREE.Color('#3a2c1c') }, uB: { value: new THREE.Color('#8a7650') } }
  const vPars = 'attribute vec3 aCentre; attribute float aBirth; uniform float uGrow,uTime; varying vec3 vObj; varying float vB;'
  const v = `vObj=position; vB=aBirth;
    { float g=smoothstep(aBirth-.02,aBirth+.45,uGrow)*step(aBirth,uGrow+.02);
      transformed=mix(aCentre,position,g*(.35+.65*smoothstep(.2,1.,uGrow)));
      transformed+=vec3(sin(uTime*.55+aCentre.y*1.6),0.,cos(uTime*.47+aCentre.y*1.3+aCentre.x))*.018*aCentre.y; }`
  const mat = patch(new THREE.MeshStandardMaterial({ roughness: 0.85 }), 'stem', u, {
    vPars, vert: { begin_vertex: v }, fPars: `varying vec3 vObj; varying float vB; uniform vec3 uA,uB; ${NOISE}`,
    frag: { color_fragment: 'diffuseColor.rgb=mix(mix(uA,uB,fbm(vObj*vec3(30.,7.,30.))),vec3(.24,.30,.10),smoothstep(.3,.75,vB)*.7);' },
  })
  const depth = patch(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }), 'stem-depth', u, { vPars, vert: { begin_vertex: v } })
  return { mat, depth }
}
