import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import type { Quality } from '../lib/device'
import { lin, mix, ramp, story } from '../lib/story'
import { rng } from '../henna/pen'
import { leafInstances, leafMaterial } from './foliage'
import { lathe, leafGeometry, growPlant, type Plant } from './geometry'
import { buildShrub } from './Garden'
import { NOISE, BUMP } from './glsl'
import { gold, patch, surface, time } from './materials'
import { CUT, SETS } from './sets'

/** Fresh henna: coarse torn leaf that grinds down into a glossy paste. */
export function pasteMaterial() {
  const u = { uTime: time, uMix: { value: 1 }, uSpin: { value: 0 }, uStir: { value: new THREE.Vector3(0, 0, 0) } }
  const mat = patch(new THREE.MeshPhysicalMaterial({ roughness: 0.34, clearcoat: 0.5, clearcoatRoughness: 0.28 }), 'paste', u, {
    vPars: 'varying vec3 vObj;', vert: { begin_vertex: 'vObj=position;' },
    fPars: `varying vec3 vObj; uniform float uMix,uSpin; uniform vec3 uStir; ${NOISE} ${BUMP} float gH;`,
    frag: {
      map_fragment: /* glsl */ `
        vec2 q=vObj.xz; float r=length(q), a=atan(q.y,q.x);
        float sw=sin(r*26.-a*2.+uSpin+fbm(vec3(q*4.,uSpin*.05))*4.);
        float fold=smoothstep(-.6,1.,sw)*.5;
        float dent=smoothstep(.34,.05,length(q-uStir.xy))*uStir.z, lip=smoothstep(.12,.0,abs(length(q-uStir.xy)-.36))*uStir.z;
        float chop=vnoise(vec3(q*34.,1.)), chop2=vnoise(vec3(q*70.,5.));
        gH=mix(chop*1.1+chop2*.5,fold*.75+fbm(vec3(q*9.,2.))*.35+chop2*.05,uMix)-dent*.9+lip*.55;
        vec3 leafy=mix(vec3(.05,.10,.015),vec3(.24,.36,.06),chop*.7+chop2*.4);
        vec3 smooth_=mix(vec3(.085,.092,.018),vec3(.165,.165,.036),fold*.8+chop2*.15);
        diffuseColor.rgb=mix(leafy,smooth_,uMix);`,
      roughnessmap_fragment: 'roughnessFactor=mix(.62,.3,uMix);',
      normal_fragment_maps: 'normal=bumpN(normal,-vViewPosition,gH*.045,faceDirection);',
    },
  })
  return { mat, u }
}

export const BOWL_Y = 0.62
export function Prep({ q }: { q: Quality }) {
  const root = useRef<THREE.Group>(null!)
  const it = useMemo(() => {
    const g = new THREE.Group()
    const shade = (m: THREE.Mesh) => { m.castShadow = m.receiveShadow = true; return m }
    const table = shade(new THREE.Mesh(lathe([[0, -0.34], [3.7, -0.34], [3.95, -0.28], [4, -0.14], [3.93, -0.02], [3.7, 0], [2, 0.0], [0, 0]], 96, 0.012), surface('wood', '#1d100a', '#6b4426', { scale: 0.9, bump: 1.6, rough: 0.62, extra: 'diffuseColor.rgb*=.75+.25*smoothstep(1.,1.6,length(vObj.xz));' })))
    const stone = surface('stone', '#25241f', '#8b8574', { scale: 1.7, bump: 1.5, rough: 0.82, extra: 'float inn=smoothstep(.92,.7,length(vObj.xz))*step(.2,vObj.y); diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.55,.62,.36),inn*.75);' })
    const mortar = shade(new THREE.Mesh(lathe([[0, 0.005], [0.5, 0.005], [0.66, 0.02], [0.68, 0.09], [0.6, 0.17], [0.66, 0.32], [0.86, 0.58], [0.985, 0.86], [0.99, 0.95], [0.93, 0.985], [0.85, 0.95], [0.79, 0.8], [0.66, 0.52], [0.42, 0.32], [0, 0.26]], 96, 0.012, 3), stone))
    const pestle = shade(new THREE.Mesh(lathe([[0, 0], [0.13, 0.015], [0.205, 0.09], [0.205, 0.2], [0.14, 0.4], [0.105, 0.75], [0.115, 1.2], [0.15, 1.42], [0.13, 1.55], [0, 1.6]], 48, 0.01, 8), stone))
    const paste = pasteMaterial()
    const disc = new THREE.Mesh(new THREE.CircleGeometry(1, 64), paste.mat); disc.geometry.rotateX(-Math.PI / 2); disc.receiveShadow = true
    // brass bowl of dried leaf
    const brass = gold('#b98a42', 0.32)
    const bowl = shade(new THREE.Mesh(lathe([[0, 0.02], [0.28, 0.02], [0.3, 0.06], [0.42, 0.16], [0.56, 0.36], [0.6, 0.42], [0.57, 0.42], [0.5, 0.33], [0.36, 0.17], [0, 0.12]], 64, 0.004), brass))
    bowl.position.set(-1.85, 0, -0.95)
    const cup = shade(new THREE.Mesh(lathe([[0, 0.02], [0.2, 0.02], [0.22, 0.1], [0.3, 0.3], [0.28, 0.46], [0.31, 0.52], [0.285, 0.52], [0.25, 0.44], [0.26, 0.3], [0, 0.1]], 48, 0.004), brass))
    cup.position.set(1.75, 0, -1.3)
    g.add(table, mortar, pestle, disc, bowl, cup)

    const r = rng(12), o = new THREE.Object3D(), lg = leafGeometry(8, 4)
    const still: Plant['leaves'] = []
    const put = (x: number, y: number, z: number, s: number, tilt = 0.5) => { o.position.set(x, y, z); o.rotation.set((r() - 0.5) * tilt, r() * 6.28, (r() - 0.5) * tilt); o.scale.setScalar(s); o.updateMatrix(); still.push({ m: o.matrix.clone(), birth: 0, phase: r() * 6, sel: 1 }) }
    for (let i = 0; i < 90; i++) { const a = r() * 6.28, d = 1.15 + r() ** 1.6 * 2.3; put(Math.cos(a) * d, 0.035 + r() * 0.03, Math.sin(a) * d, 0.24 + r() * 0.16) }
    for (let i = 0; i < 60; i++) { const a = r() * 6.28, d = r() * 0.42; put(-1.85 + Math.cos(a) * d, 0.3 + r() * 0.2 - d * 0.1, -0.95 + Math.sin(a) * d, 0.26 + r() * 0.1, 1.1) }
    const lm = leafMaterial({ wind: 0 })
    g.add(leafInstances(lg, lm, still))
    // the falling harvest
    const N = Math.round(110 * q.leaves)
    const fall = leafInstances(lg, leafMaterial({ wind: 0, young: '#9ab34e', old: '#3c6029' }), Array.from({ length: N }, () => ({ m: new THREE.Matrix4(), birth: 0, phase: r() * 6, sel: 1 })))
    const seeds = Array.from({ length: N }, () => { const a = r() * 6.28, d = Math.sqrt(r()) * 0.56; return { s: r(), x: Math.cos(a) * d, z: Math.sin(a) * d, y: 0.42 + r() * 0.36 + d * 0.24, r: [r() * 6.28, r() * 6.28, r() * 6.28], z0: 0.27 + r() * 0.14, c: r(), dx: (r() - 0.5) * 2.4, dz: (r() - 0.5) * 2.4 } })
    g.add(fall)
    // grove behind the table
    if (q.tier === 'high') for (const [x, z, s, a] of [[-3.8, -5.5, 1.5, 1], [3.6, -6.2, 1.7, 2.4], [0.2, -8, 1.8, 4]]) { const b = buildShrub(growPlant(41, 0.6), { young: '#5d7836', old: '#1c3018' }); b.g.position.set(x, -1.6, z); b.g.scale.setScalar(s); b.g.rotation.y = a; g.add(b.g) }
    return { g, pestle, disc, paste, fall, seeds }
  }, [q])
  const o = useMemo(() => new THREE.Object3D(), [])

  useFrame(() => {
    const t = story.t
    const on = story.inStory && t >= CUT.prep && t < CUT.hand
    root.current.visible = on
    if (!on) return
    const work = ramp(2.4, 2.5, t) * (1 - ramp(2.88, 2.99, t))
    const phase = (t - 2.4) * 34 + time.value * 0.8 * work
    // pestle: pounding first, then round and round, then at rest on the rim
    const pound = work * (1 - ramp(2.55, 2.68, t)), rest = 1 - ramp(2.36, 2.46, t) + ramp(2.88, 2.98, t)
    const rad = 0.24 * ramp(2.5, 2.65, t), ang = phase * 0.55
    const level = mix(0.34, BOWL_Y, ramp(2.42, 2.82, t)) - 0.05 * ramp(3.05, 3.5, t)
    const px = Math.cos(ang) * rad, pz = Math.sin(ang) * rad
    it.pestle.position.set(mix(px, 0.36, rest), mix(level - 0.16 + pound * (0.5 + 0.5 * Math.sin(phase * 1.1)) * 0.5, 0.36, rest), mix(pz, -0.3, rest))
    it.pestle.rotation.set(mix(0.12 + pz * 0.7, -0.5, rest), 0, mix(-0.34 - px * 0.6, -0.62, rest))
    if (t < 2.3) it.pestle.position.y += (1 - ramp(2.06, 2.3, t)) * 0.0
    const radius = mix(0.46, 0.725, ramp(0.3, 0.66, level))
    it.disc.position.y = level; it.disc.scale.set(radius, 1, radius); it.disc.visible = t > 2.4
    const u = it.paste.u
    u.uMix.value = ramp(2.55, 2.86, t); u.uSpin.value = ang * 2; u.uStir.value.set(it.pestle.position.x / radius, it.pestle.position.z / radius, work + rest * 0)
    it.seeds.forEach((s, i) => {
      const f = lin(CUT.prep - 0.06 + s.s * 0.27, CUT.prep + 0.1 + s.s * 0.27, t), e = 1 - f
      const eat = ramp(2.42 + s.c * 0.3, 2.5 + s.c * 0.3, t)
      o.position.set(s.x + s.dx * e * e + Math.sin(f * 7 + s.r[0]) * 0.3 * e, mix(s.y, 4.6, e) - eat * 0.25, s.z + s.dz * e * e)
      const jig = work * 0.12 * Math.sin(phase + s.r[1] * 4)
      o.rotation.set(s.r[0] * 0.25 + e * 6 + jig, s.r[1] + e * 3, s.r[2] * 0.25 + e * 4 + jig)
      o.scale.setScalar(f <= 0 ? 0 : s.z0 * (1 - eat))
      o.updateMatrix(); it.fall.setMatrixAt(i, o.matrix)
    })
    it.fall.instanceMatrix.needsUpdate = true
  })
  return <group ref={root} position={SETS.prep}><primitive object={it.g} /></group>
}
