import { useFrame, useThree } from '@react-three/fiber'
import { useMemo } from 'react'
import * as THREE from 'three'
import type { Quality } from '../lib/device'
import { lin, mix, ramp, story } from '../lib/story'
import { CONE, conePrint, coneSheet, nameYaw, shapeCone } from './geometry'
import { gold, patch, time } from './materials'
import { BOWL_Y, pasteMaterial } from './Prep'
import { CUT, SETS, live } from './sets'

const HOME = new THREE.Vector3(1.0, 1.02, 0.1)

export function foilMaterial(width?: number) {
  const print = conePrint(width)
  const u = { uPrint: { value: 0 }, uMap: { value: print.map }, uOpen: { value: 0 } }
  const mat = patch(new THREE.MeshPhysicalMaterial({ color: '#7a1450', metalness: 0.25, roughness: 0.36, envMapIntensity: 1.7, emissive: '#3a0726', emissiveIntensity: 0.25, clearcoat: 0.8, clearcoatRoughness: 0.18, side: THREE.DoubleSide, transparent: true }), 'foil', u, {
    vPars: 'varying vec2 vU;', vert: { begin_vertex: 'vU=uv;' },
    fPars: 'varying vec2 vU; uniform sampler2D uMap; uniform float uPrint; float gP;',
    frag: {
      map_fragment: `float edge=uPrint*1.25-.12; float front=smoothstep(edge,edge-.09,vU.y);
        gP=texture2D(uMap,vec2(vU.x*1.0,vU.y)).r*front; float glow=smoothstep(.08,0.,abs(vU.y-edge+.04))*step(.001,uPrint)*step(uPrint,.999);
        diffuseColor.rgb=mix(diffuseColor.rgb*(.8+.35*vU.y),vec3(1.,.62,.46),smoothstep(.15,.6,gP)); diffuseColor.rgb+=vec3(1.,.5,.6)*glow*texture2D(uMap,vU).r;`,
      roughnessmap_fragment: 'roughnessFactor=mix(roughnessFactor,.22,gP);',
      metalnessmap_fragment: 'metalnessFactor=mix(metalnessFactor,.7,gP);',
      emissivemap_fragment: 'totalEmissiveRadiance=mix(totalEmissiveRadiance,vec3(.46,.23,.15),smoothstep(.15,.6,gP));',
    },
  })
  return { mat, u, ready: print.ready }
}

/** One cone travels through three scenes: rolled in the workshop, carried through mist, drawn with on the palm. */
export function Cone({ q }: { q: Quality }) {

  const { camera } = useThree()
  const it = useMemo(() => {
    const root = new THREE.Group()
    const geo = coneSheet(), foil = foilMaterial(q.tier === 'high' ? 4096 : 2048)
    const sheet = new THREE.Mesh(geo, foil.mat); sheet.castShadow = sheet.receiveShadow = true; sheet.renderOrder = 1002; sheet.frustumCulled = false
    const paste = pasteMaterial(); paste.mat.transparent = true
    const fill = new THREE.Mesh(new THREE.ConeGeometry(1, 1, 40, 1), paste.mat); fill.geometry.rotateX(Math.PI); fill.geometry.translate(0, 0.5, 0); fill.renderOrder = 1001
    const thread = new THREE.Mesh(new THREE.TorusGeometry(1, 0.05, 10, 60), gold('#e3a083', 0.25)); thread.rotation.x = Math.PI / 2; thread.material.transparent = true; thread.renderOrder = 1003
    const drop = new THREE.Mesh(new THREE.SphereGeometry(0.011, 16, 12), paste.mat); drop.renderOrder = 1003
    root.add(sheet, fill, thread, drop)
    // ribbon of paste from mortar to cone
    const curve = new THREE.CatmullRomCurve3([[0.05, BOWL_Y - 0.12, 0.1], [0.02, 1.05, 0.16], [0.12, 1.75, 0.3], [0.4, 2.45, 0.34], [0.78, 2.78, 0.22], [1.0, 2.62, 0.11], [1.0, 2.2, 0.1], [1.0, 1.72, 0.1]].map((p) => new THREE.Vector3(...(p as [number, number, number]))))
    const rg = new THREE.TubeGeometry(curve, 160, 1, 18, false)
    const c = new Float32Array(rg.attributes.position.count * 3)
    for (let i = 0; i <= 160; i++) { const p = curve.getPointAt(i / 160); for (let j = 0; j <= 18; j++) c.set([p.x, p.y, p.z], (i * 19 + j) * 3) }
    rg.setAttribute('aCentre', new THREE.BufferAttribute(c, 3))
    const flow = { uHead: { value: 0 }, uTail: { value: 0 }, uTime: time }
    const rm = patch(new THREE.MeshPhysicalMaterial({ color: '#5d6325', roughness: 0.27, clearcoat: 0.6, clearcoatRoughness: 0.2 }), 'ribbon', flow, {
      vPars: 'attribute vec3 aCentre; uniform float uHead,uTail,uTime;',
      vert: { begin_vertex: `{ float s=uv.x; float r=.062+.02*sin(s*24.-uTime*3.)+.012*sin(s*61.-uTime*5.+uv.y*6.28);
        r*=1.+.9*smoothstep(.10,.0,s); r*=mix(1.,.55,smoothstep(.62,1.,s));
        r*=smoothstep(uHead,uHead-.05,s)*smoothstep(uTail,uTail+.05,s);
        r+=.03*smoothstep(.05,.0,abs(s-uHead+.05))*step(.03,uHead)*step(uHead,1.0);
        transformed=aCentre+(position-aCentre)*r+vec3(sin(s*9.+uTime*1.1),0.,cos(s*7.+uTime))*.025*s*(1.-s)*4.; }` },
    })
    const ribbon = new THREE.Mesh(rg, rm); ribbon.castShadow = true; ribbon.frustumCulled = false; ribbon.position.copy(SETS.prep)
    return { root, geo, foil, fill, paste, thread, drop, ribbon, flow, last: [-1, -1] }
  }, [])
  const s = useMemo(() => ({ q0: new THREE.Quaternion(), q1: new THREE.Quaternion(), p0: new THREE.Vector3(), p1: new THREE.Vector3(), e: new THREE.Euler(), up: new THREE.Vector3(0, 1, 0), d: new THREE.Vector3(), v: new THREE.Vector3(), spin: new THREE.Quaternion() }), [])

  useFrame(() => {
    const t = story.t
    const on = story.inStory && t > 2.96 && t < 5.12
    it.root.visible = on; it.ribbon.visible = on && t < 3.62
    if (!on) return
    const roll = ramp(3.02, 3.24, t), pinch = ramp(3.52, 3.64, t)
    if (it.last[0] !== roll || it.last[1] !== pinch) { shapeCone(it.geo, roll, pinch); it.last = [roll, pinch] }
    it.foil.mat.emissiveIntensity = mix(2.4, 0.25, ramp(3.2, 3.5, t))
    it.flow.uHead.value = lin(3.08, 3.34, t) * 1.06; it.flow.uTail.value = lin(3.36, 3.56, t) * 1.06
    const level = (0.03 + 0.8 * lin(3.32, 3.5, t)) * (1 - 0.2 * ramp(3.49, 3.53, t))
    const h = CONE.L * 0.983 * level, r = h * (CONE.sin / 0.983) * 0.955
    it.fill.scale.set(r, h, r); it.fill.visible = t > 3.3 && pinch < 0.98
    it.thread.visible = pinch > 0.02
    const ty = CONE.L * 0.72; it.thread.position.y = ty * 0.983
    const tr = ty * CONE.sin * 1.05 * mix(1.7, 1, pinch); it.thread.scale.set(tr, tr, 0.4)
    it.foil.u.uPrint.value = ramp(3.54, 3.8, t)
    it.drop.visible = t > 4
    const face = () => { s.spin.setFromAxisAngle(s.up, nameYaw(s.v.copy(camera.position).sub(s.p1).applyQuaternion(s.spin.copy(s.q1).invert()))); s.q1.multiply(s.spin) }
    // workshop pose
    s.p0.copy(HOME).add(SETS.prep); s.p0.y += (1 - ramp(2.98, 3.14, t)) * 0.7 + Math.sin(time.value * 0.9) * 0.012
    // it spins while rolling, then settles with the printed name towards us
    const x = t - 3.76, spin = (5.5 * x * Math.abs(x)) / (Math.abs(x) + 0.16) + Math.sin(time.value * 0.4) * 0.08
    s.q0.setFromEuler(s.e.set(0.06 * Math.sin(time.value * 0.7), nameYaw(s.v.copy(camera.position).sub(s.p0)) + spin, mix(0.5, 0, roll)))
    // carried in front of the lens
    const c0 = ramp(3.8, 3.93, t), c1 = ramp(3.99, 4.12, t)
    s.p1.set(0.12, -0.22, -3.1).applyMatrix4(camera.matrixWorld)
    s.q1.setFromEuler(s.e.set(0.35, 0, -0.75)).premultiply(camera.quaternion); face()
    let scale = 1
    s.p0.lerp(s.p1, c0); s.q0.slerp(s.q1, c0)
    if (t >= CUT.hand && live.tipReady) {
      const away = ramp(4.9, 5.08, t)
      // body leans back toward the artist, to the lower right of the line being drawn
      s.d.set(0.62, 0.2, 0.86).normalize()
      s.d.x += Math.sin(time.value * 1.3) * 0.02
      s.q1.setFromUnitVectors(s.up, s.d.normalize())
      s.p1.copy(live.tip).addScaledVector(live.tipNormal, 0.012).addScaledVector(s.d, away * 3.5); face()
      s.p0.lerp(s.p1, c1); s.q0.slerp(s.q1, c1)
      scale = mix(1, 0.62, c1)
    }
    it.root.position.copy(s.p0); it.root.quaternion.copy(s.q0); it.root.scale.setScalar(scale)
  }, -1)
  return <><primitive object={it.root} /><primitive object={it.ribbon} /></>
}
