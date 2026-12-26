import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { rng } from '../henna/pen'

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)

/** Lawsonia leaf: narrow ellipse, folded on the midrib. Unit length along +X, up +Y. */
export function leafGeometry(nu = 8, nv = 4) {
  const pos: number[] = [], uv: number[] = [], idx: number[] = []
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) {
    const u = i / nu, v = (j / nv) * 2 - 1
    const w = 0.19 * Math.pow(Math.sin(Math.PI * Math.pow(u * 0.985 + 0.008, 0.88)), 0.82)
    pos.push(u, Math.abs(v) * w * 0.42 - 0.16 * u * u + 0.05 * Math.sin(u * 3.1), v * w)
    uv.push(u, v * 0.5 + 0.5)
  }
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
    const a = i * (nv + 1) + j, b = a + nv + 1
    idx.push(a, a + 1, b, b, a + 1, b + 1)
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  g.setIndex(idx); g.computeVertexNormals()
  return g
}

export interface Plant { stems: THREE.BufferGeometry; leaves: { m: THREE.Matrix4; birth: number; phase: number; sel: number }[]; blossoms: { m: THREE.Matrix4; birth: number }[] }

function tube(pts: THREE.Vector3[], r0: number, r1: number, b0: number, b1: number, sides = 6) {
  const curve = new THREE.CatmullRomCurve3(pts), n = Math.max(4, pts.length * 3)
  const f = curve.computeFrenetFrames(n)
  const pos: number[] = [], nor: number[] = [], birth: number[] = [], ctr: number[] = [], idx: number[] = []
  for (let i = 0; i <= n; i++) {
    const t = i / n, c = curve.getPointAt(t), r = THREE.MathUtils.lerp(r0, r1, t)
    for (let j = 0; j <= sides; j++) {
      const a = (j / sides) * Math.PI * 2
      const d = f.normals[i].clone().multiplyScalar(Math.cos(a)).addScaledVector(f.binormals[i], Math.sin(a))
      pos.push(c.x + d.x * r, c.y + d.y * r, c.z + d.z * r); nor.push(d.x, d.y, d.z); ctr.push(c.x, c.y, c.z)
      birth.push(THREE.MathUtils.lerp(b0, b1, t))
    }
  }
  for (let i = 0; i < n; i++) for (let j = 0; j < sides; j++) { const a = i * (sides + 1) + j, b = a + sides + 1; idx.push(a, b, a + 1, b, b + 1, a + 1) }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3))
  g.setAttribute('aCentre', new THREE.Float32BufferAttribute(ctr, 3)); g.setAttribute('aBirth', new THREE.Float32BufferAttribute(birth, 1))
  g.setIndex(idx)
  return { g, curve }
}

/** Procedural henna shrub: opposite branching, paired leaves, cream panicles at the tips. */
export function growPlant(seed: number, density = 1): Plant {
  const r = rng(seed), R = (a: number, b: number) => a + (b - a) * r()
  const stems: THREE.BufferGeometry[] = [], leaves: Plant['leaves'] = [], blossoms: Plant['blossoms'] = []
  const up = V(0, 1, 0)
  const addLeaf = (p: THREE.Vector3, dir: THREE.Vector3, size: number, birth: number) => {
    const x = dir.clone().normalize()
    const y = up.clone().addScaledVector(x, -up.dot(x)).normalize().applyAxisAngle(x, R(-0.5, 0.5))
    const m = new THREE.Matrix4().makeBasis(x, y, x.clone().cross(y)).scale(V(size, size, size)).setPosition(p)
    leaves.push({ m, birth, phase: r() * 6.28, sel: r() })
  }
  const pairs = (c: THREE.CatmullRomCurve3, from: number, step: number, size: number, b0: number, b1: number) => {
    const L = c.getLength(), n = Math.floor((L * (1 - from)) / (step / density))
    for (let i = 0; i <= n; i++) {
      const t = from + (1 - from) * (i / Math.max(1, n)), p = c.getPointAt(t), T = c.getTangentAt(t)
      const side = V(T.z, 0, -T.x).normalize(); if (side.lengthSq() < 0.1) side.set(1, 0, 0)
      side.applyAxisAngle(T, (i % 2) * Math.PI / 2 + R(-0.3, 0.3))
      const s = size * (1 - 0.45 * t) * R(0.8, 1.15)
      for (const k of [1, -1]) addLeaf(p, side.clone().multiplyScalar(k).addScaledVector(T, 0.7 + 0.5 * t), s, THREE.MathUtils.lerp(b0, b1, t) + 0.04)
    }
    addLeaf(c.getPointAt(1), c.getTangentAt(1), size * 0.5, b1 + 0.04)
  }
  const mains = 7
  for (let s = 0; s < mains; s++) {
    const a = (s / mains) * Math.PI * 2 + R(-0.3, 0.3), H = s === 0 ? 2.7 : R(1.7, 2.45), lean = s === 0 ? 0.12 : R(0.35, 0.95)
    const pts = [0, 0.3, 0.62, 1].map((t) => V(Math.cos(a) * (0.05 + lean * t ** 1.35) + (t && R(-0.06, 0.06)), H * t * (1 - 0.06 * t), Math.sin(a) * (0.05 + lean * t ** 1.35) + (t && R(-0.06, 0.06))))
    const { g, curve } = tube(pts, 0.036, 0.008, 0, 0.62, 7); stems.push(g)
    pairs(curve, 0.55, 0.15, 0.3, 0.38, 0.64)
    const nodes = Math.round(H * 4.2)
    for (let i = 2; i < nodes; i++) {
      const t = i / nodes, p = curve.getPointAt(t), T = curve.getTangentAt(t)
      const ax = i * 1.57 + R(-0.4, 0.4)
      for (const k of [0, Math.PI]) {
        if (r() > 0.86 * Math.min(1, density + 0.25)) continue
        const d = V(Math.cos(ax + k), 0, Math.sin(ax + k)).addScaledVector(T, 0.75).normalize()
        const L = R(0.35, 0.75) * (1.12 - 0.6 * t), b = 0.1 + t * 0.55
        const q = [p, p.clone().addScaledVector(d, L * 0.5).add(V(0, 0.03, 0)), p.clone().addScaledVector(d, L).add(V(0, R(0.04, 0.16), 0))]
        const br = tube(q, 0.011, 0.004, b, b + 0.18, 5); stems.push(br.g)
        pairs(br.curve, 0.22, 0.115, 0.27, b + 0.05, b + 0.2)
        if (t > 0.72 && r() < 0.4) for (let f = 0; f < 16; f++) {
          const e = br.curve.getPointAt(1).add(V(R(-0.07, 0.07), R(0, 0.24), R(-0.07, 0.07)))
          blossoms.push({ m: new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(R(-1.2, 1.2), R(0, 6), R(-1, 1))).scale(V(1, 1, 1).multiplyScalar(R(0.022, 0.036))).setPosition(e), birth: 0.86 + r() * 0.1 })
        }
      }
    }
  }
  return { stems: mergeGeometries(stems)!, leaves, blossoms }
}

export function blossomGeometry() {
  const parts: THREE.BufferGeometry[] = []
  for (let i = 0; i < 4; i++) { const g = new THREE.CircleGeometry(0.55, 6); g.scale(1, 0.7, 1); g.translate(0.6, 0, 0); g.rotateY(-0.35); g.rotateZ((i * Math.PI) / 2); parts.push(g) }
  const c = new THREE.SphereGeometry(0.24, 6, 5); parts.push(c)
  return mergeGeometries(parts)!
}

export function grassGeometry() {
  const pos: number[] = [], uv: number[] = [], idx: number[] = []
  for (let i = 0; i <= 4; i++) { const t = i / 4, w = 0.016 * (1 - t ** 1.6); for (const s of [-1, 1]) { pos.push(s * w, t, 0.32 * t * t); uv.push(t, s * 0.5 + 0.5) } }
  for (let i = 0; i < 4; i++) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3)
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals()
  return g
}

/** Lathe with a little hand-cut irregularity, so nothing looks machine perfect. */
export function lathe(profile: [number, number][], seg: number, wobble: number, seed = 1) {
  const curve = new THREE.SplineCurve(profile.map(([x, y]) => new THREE.Vector2(x, y)))
  const g = new THREE.LatheGeometry(curve.getPoints(90), seg)
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x)
    const k = 1 + wobble * (Math.sin(a * 3 + y * 4 + seed) * 0.5 + Math.sin(a * 7 - y * 9 + seed * 2) * 0.3)
    p.setXYZ(i, x * k, y, z * k)
  }
  g.computeVertexNormals()
  return g
}

/** Rose petal: cupped, with a rolled lip. */
export function petalGeometry() {
  const g = new THREE.PlaneGeometry(1, 1, 8, 8), p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) * 2, v = p.getY(i) + 0.5
    const w = Math.sin(Math.PI * Math.min(1, 0.16 + v * 0.76)) ** 0.75
    p.setXYZ(i, u * w * 0.46, v * (1 - 0.1 * u * u) - 0.5 + 0.04 * (v > 0.9 ? -Math.abs(Math.sin(u * 4)) : 0), 0.32 * u * u * w + 0.42 * (v - 0.45) ** 2 - (v > 0.85 ? (v - 0.85) * 0.9 : 0))
  }
  g.computeVertexNormals()
  return g
}

/* ----- the cone: a flat fan of foil that really rolls up (isometric map) ----- */
export const CONE = { L: 1.45, fan: 2.72, sin: 0.182 }
export function coneSheet(nr = 40, na = 96) {
  const g = new THREE.PlaneGeometry(1, 1, na, nr)
  return g
}
/** roll 0 = open sheet, 1 = rolled cone; pinch folds the mouth shut. Tip at origin, axis +Y. */
export function shapeCone(g: THREE.BufferGeometry, roll: number, pinch: number) {
  const p = g.attributes.position, uv = g.attributes.uv
  const sa = THREE.MathUtils.lerp(0.995, CONE.sin, roll), ca = Math.sqrt(1 - sa * sa)
  for (let i = 0; i < p.count; i++) {
    const a = (uv.getX(i) - 0.5) * CONE.fan, k = 0.012 + uv.getY(i) * 0.988
    let r = CONE.L * k
    const az = a / sa + Math.PI / 2
    const layer = 1 + 0.012 * roll * (az / Math.PI)
    let x = Math.cos(az) * r * sa * layer, z = Math.sin(az) * r * sa * layer, y = r * ca
    // the open sheet is a gently curled piece of foil
    y += (1 - roll) * 0.1 * Math.sin(a * 2.2) * k
    const s = THREE.MathUtils.smoothstep(k, 0.7, 0.97) * pinch
    x *= 1 + 0.42 * s; z *= 1 - 0.93 * s
    if (k > 0.93) z += pinch * (k - 0.93) * 1.2
    r = 0
    p.setXYZ(i, x, y, z)
  }
  p.needsUpdate = true
  g.computeVertexNormals()
}

/** The name is printed lengthwise on both sides of the outermost turn of foil (fan angles, radians). */
const NAMES = [0.5, 1.074], NAME = { from: 0.47, len: 0.52 }
/** Turn about the cone's axis that brings a printed name round to face `dir` (in the cone's own frame). */
export const nameYaw = (dir: THREE.Vector3) => NAMES[1] / CONE.sin + Math.PI / 2 - Math.PI * 2 - Math.atan2(dir.z, dir.x)

/** Gold print for the foil: the brand name, paisleys and dots. White on black, one channel. */
export function conePrint(W = 4096) {
  const c = document.createElement('canvas'), H = W / 2, q = W / 1024; c.width = W; c.height = H
  const x = c.getContext('2d', { willReadFrequently: true })!
  x.fillStyle = '#000'; x.fillRect(0, 0, W, H); x.scale(q, q); x.strokeStyle = '#fff'; x.fillStyle = '#fff'; x.lineCap = 'round'
  // a rolled cone unrolls flat without distortion, so print positions are plain polar coordinates
  const nearName = (px: number, py: number) => NAMES.some((n) => { const a = (px / 1024 - 0.5) * CONE.fan - n; return Math.abs(CONE.L * (1 - py / 512) * Math.sin(a)) < 0.135 && Math.abs(a) < 1 })
  const paisley = (px: number, py: number, s: number, f: number) => {
    if (nearName(px, py)) return
    x.save(); x.translate(px, py); x.scale(s * f, s); x.lineWidth = 0.07
    for (const k of [1, 0.66]) { x.save(); x.scale(k, k); x.beginPath(); x.moveTo(0, 0.55); x.bezierCurveTo(-0.65, 0.5, -0.6, -0.25, -0.12, -0.55); x.bezierCurveTo(0.1, -0.75, 0.4, -0.75, 0.42, -0.5); x.bezierCurveTo(0.3, -0.62, 0.12, -0.45, 0.28, -0.2); x.bezierCurveTo(0.7, 0.2, 0.45, 0.6, 0, 0.55); x.stroke(); x.restore() }
    for (let i = 0; i < 6; i++) { x.beginPath(); x.arc(Math.cos(i * 1.047) * 0.16 - 0.03, 0.12 + Math.sin(i * 1.047) * 0.16, 0.05, 0, 7); x.fill() }
    x.restore()
  }
  for (let r = 0; r < 4; r++) for (let i = 0; i < 12; i++) paisley((i + (r % 2) * 0.5 + 0.25) * 85.3, 512 - (190 + r * 78), 38, i % 2 ? 1 : -1)
  x.lineWidth = 3
  for (const y of [120, 132, 452, 464]) { x.beginPath(); x.moveTo(0, 512 - y); x.lineTo(1024, 512 - y); x.stroke() }
  for (let i = 0; i < 64; i++) { x.beginPath(); x.arc(i * 16 + 8, 512 - 146, 3.4, 0, 7); x.fill(); x.beginPath(); x.arc(i * 16 + 8, 512 - 438, 3.4, 0, 7); x.fill() }
  for (let i = 0; i < 40; i++) { x.beginPath(); x.ellipse(i * 25.6 + 12, 512 - 90, 4, 15, 0, 0, 7); x.fill() }
  const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; t.anisotropy = 8; t.format = THREE.RedFormat

  const ready = document.fonts.load("74px 'Sacramento'", 'Hennaatique').then(() => {
    // same lettering as the logo, in its 268 x 112 box
    const S = 4, w = 268 * S, h = 112 * S, n = document.createElement('canvas'); n.width = w; n.height = h
    const y = n.getContext('2d', { willReadFrequently: true })!; y.scale(S, S); y.translate(-14, -36); y.strokeStyle = y.fillStyle = '#fff'; y.lineCap = y.lineJoin = 'round'
    y.lineWidth = 6; y.stroke(new Path2D('M49 58C48 80 49 102 50 120M78 50C78 78 79 104 78 128')); y.lineWidth = 4.8; y.stroke(new Path2D('M22 103C44 98 70 92 96 92'))
    y.font = "74px 'Sacramento'"; y.lineWidth = 2.8; const fit = Math.min(1, 184 / y.measureText('ennaatique').width); y.translate(93, 108); y.scale(fit, 1); y.strokeText('ennaatique', 0, 0); y.fillText('ennaatique', 0, 0)
    const src = y.getImageData(0, 0, w, h).data, px = w / NAME.len, y0 = Math.floor(H * 0.2), hh = Math.floor(H * 0.52)
    for (const n0 of NAMES) {
      const x0 = Math.floor((n0 / CONE.fan + 0.5 - 0.11) * W), ww = Math.min(W - x0, Math.floor(0.22 * W)), out = x.getImageData(x0, y0, ww, hh)
      for (let j = 0; j < hh; j++) for (let i = 0; i < ww; i++) {
        const a = ((x0 + i) / W - 0.5) * CONE.fan - n0, R = CONE.L * (1 - (y0 + j) / H)
        const sx = Math.round((R * Math.cos(a) - NAME.from) * px), sy = Math.round(h * 0.52 - R * Math.sin(a) * px)
        if (sx < 0 || sy < 0 || sx >= w || sy >= h) continue
        const v = src[(sy * w + sx) * 4 + 3], o = (j * ww + i) * 4; if (v > out.data[o]) out.data[o] = out.data[o + 1] = out.data[o + 2] = v
      }
      x.putImageData(out, x0, y0)
    }
    t.needsUpdate = true
  })
  return { map: t, ready }
}
