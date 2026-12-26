import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { gold, surface } from './materials'

/** Half-widths and centre of the arm at a given height, read from the real mesh. */
export function armProfile(g: THREE.BufferGeometry, y: number, band = 0.05) {
  const p = g.attributes.position
  let x0 = 9, x1 = -9, z0 = 9, z1 = -9
  for (let i = 0; i < p.count; i++) if (Math.abs(p.getY(i) - y) < band) { const x = p.getX(i), z = p.getZ(i); x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z) }
  return { cx: (x0 + x1) / 2, cz: (z0 + z1) / 2, rx: (x1 - x0) / 2, rz: (z1 - z0) / 2 }
}

function ring(r: number, tube: number, carve = 0, n = 48) {
  const g = new THREE.TorusGeometry(r, tube, 14, 160); g.rotateX(Math.PI / 2)
  if (carve) {
    const p = g.attributes.position
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x), R = Math.hypot(x, z)
      const k = 1 + carve * (0.5 + 0.5 * Math.cos(a * n)) * Math.max(0, (R - r) / tube)
      p.setXYZ(i, x * k, y * (1 + carve * 3 * Math.cos(a * n)), z * k)
    }
    g.computeVertexNormals()
  }
  return g
}
const beads = (r: number, size: number, n: number, y = 0) => mergeGeometries(Array.from({ length: n }, (_, i) => { const s = new THREE.SphereGeometry(size, 10, 8); const a = (i / n) * Math.PI * 2; s.translate(Math.cos(a) * r, y, Math.sin(a) * r); return s }))!

export interface Bangle { g: THREE.Group; y: number; order: number }
export function bangles(limb: THREE.BufferGeometry): Bangle[] {
  const au = gold('#e0aa4a', 0.2), deep = gold('#c98d36', 0.3)
  const glass = new THREE.MeshPhysicalMaterial({ color: '#6a0f45', roughness: 0.1, clearcoat: 1, envMapIntensity: 1.6 })
  const green = new THREE.MeshPhysicalMaterial({ color: '#c2497f', roughness: 0.1, clearcoat: 1, envMapIntensity: 1.6 })
  const ruby = new THREE.MeshPhysicalMaterial({ color: '#a3125f', roughness: 0.05, clearcoat: 1, emissive: '#360020', envMapIntensity: 2 })
  const plan: ('kada' | 'thin' | 'glass' | 'green' | 'bead')[] = ['kada', 'glass', 'thin', 'glass', 'green', 'thin', 'green', 'glass', 'bead', 'glass', 'thin', 'glass', 'kada']
  let y = -0.36
  return plan.map((k, i) => {
    const h = k === 'kada' ? 0.1 : k === 'bead' ? 0.066 : 0.043
    y -= h / 2
    const a = armProfile(limb, y), r = Math.max(a.rx, a.rz) + 0.045
    const g = new THREE.Group(), add = (geo: THREE.BufferGeometry, m: THREE.Material) => { const q = new THREE.Mesh(geo, m); q.castShadow = q.receiveShadow = true; g.add(q) }
    if (k === 'kada') {
      add(ring(r + 0.012, 0.034, 0.05, 36), deep)
      for (const s of [1, -1]) { add(ring(r + 0.01, 0.0085), au); const e = ring(r + 0.016, 0.0095); e.translate(0, s * 0.042, 0); add(e, au) }
      add(beads(r + 0.052, 0.0135, 22), ruby); add(beads(r + 0.05, 0.007, 44, 0.022), au); add(beads(r + 0.05, 0.007, 44, -0.022), au)
    } else if (k === 'bead') { add(ring(r, 0.012), deep); add(beads(r + 0.012, 0.021, 46), au) }
    else add(ring(r, 0.0165, k === 'thin' ? 0.06 : 0, 70), k === 'thin' ? au : k === 'glass' ? glass : green)
    g.scale.set(1, 1, (a.rz + 0.075) / (a.rx + 0.075) < 0.86 ? 0.88 : 1)
    g.position.set(a.cx, y, a.cz)
    g.rotation.set(Math.sin(i * 2.1) * 0.035, i * 0.7, Math.cos(i * 1.7) * 0.03)
    const out = { g, y, order: i }
    y -= h / 2
    return out
  })
}

/** Cocktail ring sitting on a finger bone between two joints (decimetres). */
export function fingerRing(a: number[], b: number[], t: number, r: number, stone: string, big: boolean) {
  const g = new THREE.Group(), au = gold('#e6b352', 0.17)
  const A = new THREE.Vector3(a[0], a[1], a[2]).multiplyScalar(0.1), B = new THREE.Vector3(b[0], b[1], b[2]).multiplyScalar(0.1)
  const m = (geo: THREE.BufferGeometry, mat: THREE.Material) => { const q = new THREE.Mesh(geo, mat); q.castShadow = true; g.add(q); return q }
  m(ring(r, 0.0095, 0.05, 30), au); { const e = ring(r, 0.005); e.translate(0, 0.013, 0); m(e, au) } { const e = ring(r, 0.005); e.translate(0, -0.013, 0); m(e, au) }
  // the stone faces the back of the hand; a small crest shows on the palm side
  const gem = new THREE.MeshPhysicalMaterial({ color: stone, roughness: 0.04, clearcoat: 1, metalness: 0.1, envMapIntensity: 2.4, flatShading: true })
  for (const s of big ? [1, -1] : [1]) {
    const k = s === 1 ? 1 : 0.6
    const st = m(new THREE.IcosahedronGeometry(0.034 * k, 1), gem); st.scale.z = 0.6; st.position.z = s * (r + 0.02 * k)
    const p = beads(0.047 * k, 0.0085 * k, 12); p.rotateX(Math.PI / 2); m(p, au).position.z = s * (r + 0.008)
  }
  g.position.copy(A).lerp(B, t); g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize())
  return g
}

/** Silk sleeve with a woven zari border. */
export function sleeve(limb: THREE.BufferGeometry, color: [string, string] = ['#360a26', '#7a1450']) {
  const geo = new THREE.CylinderGeometry(1, 1, 1, 140, 60, true), p = geo.attributes.position
  const top = -1.28, a = armProfile(limb, top)
  for (let i = 0; i < p.count; i++) {
    const v = 0.5 - p.getY(i), an = Math.atan2(p.getZ(i), p.getX(i))
    const fold = (Math.sin(an * 9 + v * 3) * 0.018 + Math.sin(an * 17 - v * 5) * 0.008) * (0.25 + v * 2.2)
    const R = 1 + v * 0.5
    p.setXYZ(i, a.cx + Math.cos(an) * ((a.rx + 0.06) * R + fold), top - v * 1.7, a.cz + Math.sin(an) * ((a.rz + 0.06) * R + fold))
  }
  geo.computeVertexNormals()
  const mat = surface('silk', color[0], color[1], {
    rough: 0.42, bump: 0.6,
    extra: `float yy=(${top.toFixed(2)}-vObj.y); float an=atan(vObj.z,vObj.x);
      float band=step(yy,.17), edge=step(yy,.018)+step(.152,yy)*band+step(.19,yy)*step(yy,.2);
      float w=sin(an*34.), z=abs(fract(yy*13.)-.5)*2.; float mot=smoothstep(.1,.3,w*.5+.5-z*.55)*band; float butti=smoothstep(.9,.96,sin(an*16.)*.5+.5)*smoothstep(.86,.95,sin(yy*44.)*.5+.5)*step(.24,yy);
      float zari=clamp(edge+mot+butti,0.,1.); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.82,.52,.18),zari); gZ=zari;`,
  })
  const old = mat.onBeforeCompile
  mat.onBeforeCompile = (s, r) => { old.call(mat, s, r); s.fragmentShader = 'float gZ;\n' + s.fragmentShader.replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor=mix(0.,.92,gZ); roughnessFactor=mix(roughnessFactor,.3,gZ);') }
  mat.customProgramCacheKey = () => 'sleeve'
  mat.side = THREE.DoubleSide
  const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true
  return m
}
