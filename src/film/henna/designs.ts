import hand from './anatomy.hand.json'
import foot from './anatomy.foot.json'
import { Pen, lerp, rng, spline, type Pt, type Stroke, type LeadStroke } from './pen'

export type DesignName = 'bridal' | 'arabic' | 'indian' | 'engagement' | 'baby' | 'custom' | 'floral' | 'mandala' | 'full' | 'feet' | 'medallion'
export interface Design { strokes: Stroke[]; lead: LeadStroke[]; plane: { x0: number; x1: number; y0: number; y1: number } }

const PI = Math.PI

/** Bend straight ornament along a finger: x = across, y = distance from the knuckle. */
function digit(joints: number[][]) {
  const j = joints.map((p) => [p[0], p[1]] as Pt)
  const seg = j.slice(1).map((p, i) => ({ a: j[i], d: Math.atan2(p[1] - j[i][1], p[0] - j[i][0]), l: Math.hypot(p[0] - j[i][0], p[1] - j[i][1]) }))
  const len = seg.reduce((s, q) => s + q.l, 0)
  const warp = ([u, v]: Pt): Pt => {
    let acc = 0, i = 0
    while (i < seg.length - 1 && v > acc + seg[i].l) { acc += seg[i].l; i++ }
    const s = seg[i], k = (v - acc) / s.l
    const nxt = seg[i + 1]?.d ?? s.d, prv = seg[i - 1]?.d ?? s.d
    const d = k > 0.5 ? lerp(s.d, (s.d + nxt) / 2, Math.min(1, k * 2 - 1)) : lerp((s.d + prv) / 2, s.d, Math.max(0, k * 2))
    return [s.a[0] + Math.cos(s.d) * (v - acc) + Math.sin(d) * u, s.a[1] + Math.sin(s.d) * (v - acc) - Math.cos(d) * u]
  }
  return { warp, len }
}
const fingers = hand.fingers.map(digit)
const toes = foot.toes.map(digit)
const HW = [0.95, 0.82, 0.82, 0.78, 0.68]

type FingerFn = (len: number, hw: number, i: number) => void
function eachFinger(p: Pen, t0: number, t1: number, pens: number, order: number[], fn: FingerFn, lead = false) {
  const span = (t1 - t0) / (order.length * 0.55 + 0.45)
  order.forEach((f, k) => {
    const a = t0 + k * span * 0.55
    p.group(a, a + span, pens, () => p.within(fingers[f].warp, () => fn(fingers[f].len, HW[f], f)),
      lead ? (g) => g.filter((s) => s.p.length > 24).sort((x, y) => x.t0 - y.t0).filter((_, i) => i % 3 === 0).slice(0, 3) : undefined)
  })
}

const S = (p: Pen) => ({
  tip(len: number, hw: number, h = 1.5) { p.strip('bold', len - h / 2 + 0.3, hw * 1.15, h) },
  cuff(y: number, hw: number, h = 0.42, kind: 'zig' | 'lattice' | 'dots' | 'arches' | 'waves' = 'lattice') {
    p.strip('rule', y - h / 2 - 0.08, hw, 0, 0.08); p.strip(kind, y, hw, h, 0.06); p.strip('rule', y + h / 2 + 0.08, hw, 0, 0.08)
  },
})

function bridalFinger(p: Pen): FingerFn {
  const k = S(p)
  return (len, hw, i) => {
    const b = i === 0 ? 2.9 : 2.35
    const top = len - 1.25
    p.strip('petals', b + 0.1, hw, 0.5, 0.055)
    k.cuff(b + 0.72, hw, 0.36, i % 2 ? 'lattice' : 'waves')
    const a = b + 1.1, z = top - 0.95, room = z - a
    const bloom = (y: number, r: number) => p.at(0, y, y, () => { p.flower(8, r, { w: 0.065, hatch: 0 }); p.dots(8, r * 1.24, 0.038, 0.5) })
    const leafy = (y: number, l: number, d: 1 | -1) => {
      p.at(0, y, (d * PI) / 2, () => p.leaf(l, hw * 0.44, 0.07, 4, 0))
      for (const s of [1, -1]) for (let q = 1; q < 4; q++) p.dot(s * hw * 0.62, y + d * l * q * 0.22, 0.042)
    }
    if (i % 2) {
      leafy(a, room * 0.42, 1)
      bloom(a + room * 0.62, Math.min(hw * 0.6, room * 0.17))
      leafy(z, room * 0.2, -1)
    } else {
      bloom(a + room * 0.2, Math.min(hw * 0.62, room * 0.18))
      k.cuff(a + room * 0.46, hw, 0.26, 'dots')
      leafy(a + room * 0.56, room * 0.44, 1)
    }
    k.cuff(z + 0.28, hw, 0.28, 'zig')
    p.strip('arches', z + 0.68, hw, 0.26, 0.055)
    k.tip(len, hw, 1.05)
  }
}

function mandala(p: Pen, R: number, rich = true) {
  const u = R / 3
  p.flower(8, 1.02 * u, { core: 0.3, hatch: 3, w: 0.09 })
  p.circle(1.16 * u, 0.09)
  p.scallops(16, 1.2 * u, 0.2 * u, 0.07, 0.05 * u)
  p.circle(1.66 * u, 0.08)
  p.circle(1.76 * u, 0.06)
  p.ring(16, () => { p.petal(1.8 * u, 2.5 * u, 0.32 * u, 0.08); if (rich) p.hatch(1.8 * u, 2.5 * u, 0.3 * u, 3, 0.045) })
  p.ring(16, () => p.dot(2.56 * u, 0, 0.05 * u), 0.5)
  if (rich) {
    p.scallops(16, 2.6 * u, 0.22 * u, 0.08)
    p.dots(16, 2.95 * u, 0.055 * u, 0.5)
  }
}

/** Forearm / wrist jewellery work, mirrored about the arm axis. */
function cuffWork(p: Pen, top: number, hw: number) {
  p.strip('petals', top, hw, 0.8, 0.08)
  p.strip('rule', top - 0.5, hw, 0, 0.1)
  p.strip('lattice', top - 0.92, hw, 0.6, 0.065)
  p.strip('rule', top - 1.34, hw, 0, 0.1)
  p.strip('dots', top - 1.6, hw, 0.3)
  p.strip('rule', top - 1.86, hw, 0, 0.08)
  p.strip('arches', top - 2.2, hw, 0.46, 0.075)
}

function forearm(p: Pen, y0: number, y1: number, hw: number) {
  const mid = (y0 + y1) / 2
  p.at(0, mid + 0.2, 0, () => {
    mandala(p, 1.75, false)
    p.ring(8, () => { p.petal(1.6, 2.45, 0.42, 0.09); p.hatch(1.6, 2.4, 0.4, 3) }, 0.5)
  })
  for (const s of [1, -1]) {
    p.at(s * 2.35, mid + 2.65, s * -0.35, () => p.paisley(1.75, { fill: 'scales' }), -s, 1)
    p.at(s * 2.35, mid - 2.5, PI + s * 0.35, () => p.paisley(1.75, { fill: 'jaal' }), s, 1)
  }
  p.at(0, mid + 3.3, PI / 2, () => p.leaf(1.3, 0.5, 0.09, 4, 0))
  p.at(0, mid - 2.9, -PI / 2, () => p.leaf(1.3, 0.5, 0.09, 4, 0))
  p.strip('rule', y1 + 0.95, hw, 0, 0.1)
  p.strip('lattice', y1 + 0.5, hw, 0.7, 0.065)
  p.strip('rule', y1 + 0.05, hw, 0, 0.1)
  p.at(0, y1 - 0.5, PI, () => p.strip('petals', 0, hw, 0.85, 0.085))
  p.strip('dots', y1 - 1.15, hw, 0.28)
}

function palmCorners(p: Pen) {
  // heel of the hand and outer edge
  p.at(-1.75, 1.0, 0.5, () => p.paisley(1.55, { fill: 'flower' }), -1, 1)
  p.at(2.0, 1.15, -0.4, () => p.paisley(1.6, { fill: 'flower' }))
  p.at(0.12, 0.35, PI / 2, () => p.leaf(1.6, 0.42, 0.085, 4, 0))
}
function palmCrown(p: Pen) {
  // arches rising between the finger roots
  const roots: Pt[] = [[-3.35, 9.3], [-1.05, 9.75], [1.0, 9.45], [2.95, 8.7]]
  roots.forEach(([x, y], i) => {
    const a = Math.atan2(y - 5.3, x - 0.05)
    p.at(x - Math.cos(a) * 1.05, y - Math.sin(a) * 1.05, a, () => {
      p.petal(0, 1.95, 0.72, 0.1); p.petal(0.12, 1.5, 0.45, 0.065); p.hatch(0.15, 1.25, 0.34, 4)
      p.dot(2.15, 0, 0.075)
    })
    if (i < 3) p.at((x + roots[i + 1][0]) / 2, (y + roots[i + 1][1]) / 2 - 0.2, PI / 2, () => { p.leaf(0.95, 0.2, 0.07, 0, 0); p.dot(1.15, 0, 0.055) })
  })
}

const byLength = (n: number) => (g: Stroke[]) => {
  const big = [...g].sort((a, b) => b.p.length - a.p.length).slice(0, n * 2).sort((a, b) => a.t0 - b.t0)
  return big.filter((_, i) => i % 2 === 0)
}

function bridal(p: Pen, arm = true) {
  p.at(0.05, 5.3, 0.2, () => {
    // opening beat: one flower, one pen, drawn slowly under the macro lens
    p.group(0, 0.17, 1, () => {
      p.spiral(0.01, 0.24, 2.4, 0.09)
      p.circle(0.34, 0.09)
      p.ring(8, () => p.petal(0.34, 1.12, 0.3, 0.09))
    }, (g) => g)
    p.group(0.15, 0.24, 4, () => { p.ring(8, () => p.hatch(0.36, 1.08, 0.28, 3, 0.05)) })
    p.group(0.17, 0.27, 2, () => { p.circle(1.26, 0.09); p.scallops(16, 1.3, 0.2, 0.075, 0.05) }, byLength(5))
    p.group(0.25, 0.4, 3, () => {
      p.circle(1.76, 0.085); p.circle(1.88, 0.06)
      p.ring(16, () => { p.petal(1.92, 2.62, 0.34, 0.085); p.hatch(1.92, 2.6, 0.32, 3, 0.045) })
      p.scallops(16, 2.68, 0.2, 0.075, 0.045)
    }, byLength(9))
  })
  p.group(0.36, 0.52, 3, () => palmCrown(p), byLength(5))
  p.group(0.4, 0.58, 3, () => palmCorners(p), byLength(3))
  p.group(0.44, 0.6, 3, () => {
    p.at(-2.95, 5.4, 2.6, () => p.leaf(1.1, 0.34, 0.08, 3, 0.1))
    p.at(-2.75, 6.7, 2.3, () => p.leaf(1.1, 0.3, 0.08, 3, 0.1))
    p.at(3.2, 5.9, 0.3, () => p.leaf(0.9, 0.3, 0.08, 3, 0.1))
    p.at(3.1, 4.4, -0.2, () => p.leaf(1.0, 0.32, 0.08, 3, 0.1))
    p.at(3.05, 7.2, 0.7, () => p.leaf(0.8, 0.26, 0.08, 3, 0.1))
  })
  eachFinger(p, 0.5, 0.8, 3, [1, 2, 3, 4, 0], bridalFinger(p), true)
  p.group(0.62, 0.8, 4, () => cuffWork(p, -0.75, 3.1))
  p.group(0.66, 0.92, 8, () => p.filler((x, y) => Math.abs(x) < 4.2 && y < 10.6 && y > -0.2, [-4.2, 4.2, -0.2, 10.6], 0.17))
  if (arm) p.group(0.74, 1, 7, () => { forearm(p, -3.6, -13.2, 3.9); p.filler((x, y) => Math.abs(x) < 3.9 && y < -3.2 && y > -12.2, [-3.9, 3.9, -12.2, -3.2], 0.18, 9) }, byLength(4))
}

function arabicFlower(p: Pen, r: number) {
  p.flower(6, r, { core: 0.24, hatch: 4, w: 0.11, fat: 1.25 })
  p.ring(6, () => { p.petal(r * 0.75, r * 1.32, r * 0.34, 0.1); p.hatch(r * 0.85, r * 1.28, r * 0.3, 4, 0.05) }, 0.5)
}
function arabic(p: Pen) {
  p.group(0, 0.6, 2, () => {
    p.vine([[2.6, -8.2], [1.6, -5.4], [2.3, -2.6], [1.7, 0.4], [0.4, 3], [-0.9, 5.6], [-2.4, 8], [-3.45, 10.6]], { leaf: 1.0, every: 1.05, solid: true, w: 0.12 })
    p.at(1.5, -4.1, 0.2, () => arabicFlower(p, 1.15))
    p.at(1.35, 1.35, 0.4, () => arabicFlower(p, 1.5))
    p.at(-1.35, 6.2, 0.1, () => arabicFlower(p, 1.25))
    p.at(2.6, -7.9, 1.1, () => p.paisley(1.5, { fill: 'scales' }))
  })
  const f = (len: number, hw: number, i: number) => {
    if (i === 1) {
      p.vine([[0.1, 2.2], [-0.25, 3.8], [0.2, 5.2], [0, len - 0.4]], { leaf: 0.6, every: 0.75, solid: true, w: 0.09, curls: false })
    } else {
      p.at(0, len - 2.6, 0, () => p.flower(5, 0.5, { w: 0.08, hatch: 3 }))
      p.at(0, len - 1.9, PI / 2, () => p.drop(1.5, 0.26))
      p.dot(0, len - 3.35, 0.08); p.dot(0, len - 3.65, 0.06); p.dot(0, len - 3.88, 0.045)
    }
    void hw
  }
  eachFinger(p, 0.5, 1, 2, [1, 2, 3, 4, 0], f)
}
function indian(p: Pen) {
  p.group(0, 0.4, 2, () => p.at(0.05, 5.3, 0.2, () => mandala(p, 2.95)))
  p.group(0.3, 0.6, 3, () => palmCrown(p))
  eachFinger(p, 0.4, 0.9, 3, [1, 2, 3, 4, 0], (len, hw, i) => {
    const k = S(p)
    k.tip(len, hw, 2.1); k.cuff(len - 2.25, hw, 0.3, 'zig')
    k.cuff(3.0, hw, 0.36, i % 2 ? 'arches' : 'lattice')
    p.at(0, 3.45, PI / 2, () => p.leaf(Math.max(0.6, len - 6.2), 0.36, 0.08, 3, 0))
  })
  p.group(0.6, 1, 4, () => {
    p.strip('petals', 0.2, 3.1, 0.7, 0.08); cuffWork(p, -0.8, 3.1)
    p.at(0, -3.6, PI, () => p.strip('petals', 0, 3.2, 1.1, 0.09))
    p.strip('dots', -4.35, 3.2, 0.36)
  })
}
function engagement(p: Pen) {
  // light trails framing the ring finger
  p.group(0, 0.6, 2, () => {
    p.vine([[-1.9, -3.4], [-0.9, -0.8], [0.4, 2.2], [0.9, 5.4], [1.05, 8.6]], { leaf: 0.72, every: 0.85, w: 0.085 })
    p.at(0.5, 4.2, 0.2, () => { p.flower(10, 1.25, { hatch: 3, w: 0.08, double: true }) })
    p.at(-1.05, -1.1, 0.3, () => p.flower(8, 0.8, { hatch: 3, w: 0.075 }))
    for (let i = 0; i < 7; i++) p.dot(lerp(-2.5, -0.9, i / 6), lerp(1.2, 6.4, i / 6) + Math.sin(i) * 0.12, 0.05 + 0.02 * Math.sin(i * 2))
  })
  eachFinger(p, 0.4, 1, 2, [3, 2, 1, 4, 0], (len, hw, i) => {
    if (i === 3) p.vine([[0, 4.1], [0.2, 5.3], [-0.1, 6.4], [0, len - 0.1]], { leaf: 0.5, every: 0.6, w: 0.07, curls: false })
    else {
      p.at(0, len - 1.8, PI / 2, () => p.leaf(1.35, 0.28, 0.07, 4, 0))
      p.dot(0, len - 2.1, 0.065); p.dot(0, len - 2.4, 0.05)
      p.strip('rule', len - 2.75, hw, 0, 0.07); p.strip('arches', len - 2.95, hw, 0.26, 0.055)
    }
  })
}
function baby(p: Pen) {
  // soft, airy, open skin: a lotus, small leaves and falling dots
  p.group(0, 0.7, 2, () => p.at(0.05, 4.6, 0, () => {
    for (const [a, h, w] of [[0, 2.5, 0.62], [0.5, 2.2, 0.56], [-0.5, 2.2, 0.56], [0.98, 1.85, 0.46], [-0.98, 1.85, 0.46]] as const)
      p.at(0, 0, PI / 2 + a, () => { p.petal(0.25, h, w, 0.09); p.hatch(0.3, h, w * 0.8, 5, 0.045) })
    p.circle(0.22, 0.08)
    p.at(0, -0.35, -PI / 2, () => p.leaf(1.3, 0.3, 0.075, 3, 0))
    for (const s of [1, -1]) p.at(0, -0.25, s > 0 ? -0.35 : PI + 0.35, () => { p.leaf(1.5, 0.32, 0.075, 4, s * 0.12) })
    for (let i = 0; i < 4; i++) p.dot(0, 2.85 + i * 0.32, 0.085 - i * 0.014)
    for (const s of [1, -1]) for (let i = 0; i < 3; i++) p.dot(s * (1.55 + i * 0.22), 2.0 + i * 0.28, 0.07 - i * 0.014)
  }))
  p.group(0.4, 0.8, 2, () => { p.strip('waves', -0.9, 3, 0.4, 0.07); p.strip('dots', -1.35, 3, 0.22); p.at(0, -0.35, 0, () => p.strip('petals', 0, 3, 0.6, 0.07)) })
  eachFinger(p, 0.5, 1, 2, [2, 1, 3, 4, 0], (len) => {
    p.at(0, len - 1.35, PI / 2, () => p.leaf(1.2, 0.3, 0.07, 3, 0))
    for (let i = 0; i < 3; i++) p.dot(0, len - 1.65 - i * 0.28, 0.075 - i * 0.016)
  })
}
function floral(p: Pen) {
  const r = rng(11)
  p.group(0, 0.7, 3, () => {
    const at: [number, number, number, number][] = [[-0.4, 5.0, 1.75, 9], [2.0, 7.3, 1.05, 7], [-2.4, 8.1, 0.95, 7], [1.9, 2.4, 1.2, 8], [-1.5, 1.5, 0.95, 7], [0.3, -1.1, 1.35, 9], [-1.6, -3.6, 1.0, 7], [1.5, -4.0, 1.15, 8], [0, -6.4, 1.3, 9]]
    for (const [x, y, s, n] of at) p.at(x, y, r() * 3, () => p.flower(n, s, { hatch: 4, w: 0.09, double: s > 1.2 }))
    for (let i = 0; i < 40; i++) {
      const [x, y, s] = at[Math.floor(r() * at.length)], a = r() * 6.28, d = s * 1.38
      const X = x + Math.cos(a) * d, Y = y + Math.sin(a) * d
      if (at.some(([u, v, q]) => Math.hypot(X + Math.cos(a) * 0.5 - u, Y + Math.sin(a) * 0.5 - v) < q * 1.25)) continue
      p.at(X, Y, a, () => p.leaf(0.8, 0.24, 0.075, 3, 0.1))
    }
  })
  eachFinger(p, 0.5, 1, 2, [1, 2, 3, 4, 0], (len, _hw, i) => {
    p.at(0, len - 1.0, i, () => p.flower(6, 0.55, { hatch: 3, w: 0.07 }))
    p.at(0, len - 1.75, -PI / 2, () => p.leaf(0.9, 0.24, 0.07, 3, 0))
    p.at(0, len - 3.3, i * 2, () => p.flower(6, 0.5, { hatch: 3, w: 0.07 }))
    p.at(0, len - 3.95, -PI / 2, () => p.leaf(0.8, 0.22, 0.07, 3, 0))
  })
}
function mandalaOnly(p: Pen) {
  p.group(0, 0.6, 2, () => p.at(0.05, 5.0, 0, () => {
    mandala(p, 3.1)
    p.ring(8, () => { p.petal(3.1, 4.0, 0.5, 0.09); p.hatch(3.1, 3.95, 0.45, 4); p.dot(4.25, 0, 0.08) }, 0.5)
  }))
  eachFinger(p, 0.5, 1, 2, [1, 2, 3, 4, 0], (len, hw) => {
    const k = S(p); k.tip(len, hw, 1.7)
    p.strip('arches', len - 1.62, hw, 0.3, 0.06); p.strip('dots', len - 1.95, hw, 0.22)
  })
}
function custom(p: Pen) {
  // a crescent, two birds' worth of vine and an unfinished edge: a design in progress
  p.group(0, 1, 1, () => {
    p.at(0.1, 5.2, 0.4, () => {
      p.line(Array.from({ length: 40 }, (_, i) => [Math.cos(0.7 + (i / 39) * 4.9) * 2.3, Math.sin(0.7 + (i / 39) * 4.9) * 2.3] as Pt), 0.1)
      p.line(Array.from({ length: 40 }, (_, i) => [0.55 + Math.cos(0.9 + (i / 39) * 4.5) * 1.75, Math.sin(0.9 + (i / 39) * 4.5) * 1.75] as Pt), 0.1)
      for (let i = 0; i < 9; i++) p.at(Math.cos(1.3 + i * 0.46) * 1.98 + 0.02, Math.sin(1.3 + i * 0.46) * 1.98, 1.3 + i * 0.46, () => p.flower(6, 0.2 + 0.08 * Math.sin((i / 8) * PI), { w: 0.05 }))
      p.at(0.75, 0, 0, () => p.flower(8, 0.95, { hatch: 3, w: 0.085 }))
    })
    p.vine([[1.4, 2.4], [0.8, 0.6], [1.3, -1.4], [0.5, -3.6]], { leaf: 0.8, every: 0.9, w: 0.09 })
  })
  eachFinger(p, 0.6, 1, 2, [1, 2, 3], (len) => {
    p.at(0, len - 1.5, PI / 2, () => p.leaf(1.3, 0.3, 0.07, 4, 0)); p.dot(0, len - 1.8, 0.07); p.dot(0, len - 2.05, 0.05)
  })
}
function full(p: Pen) {
  bridal(p, false)
  p.group(0.7, 1, 6, () => {
    const hw = 3.8
    p.jaal((x, y) => Math.abs(x) < hw && y < -3.4 && y > -8.0, 10, 0.95, 0.07)
    p.strip('rule', -3.35, hw, 0, 0.12); p.strip('rule', -8.05, hw, 0, 0.12)
    p.strip('petals', -8.6, hw, 0.9, 0.085); p.strip('rule', -9.1, hw, 0, 0.1)
    for (const s of [1, -1]) p.at(s * 1.6, -11.2, s * 0.3, () => p.paisley(2.3, { fill: 'scales' }), -s, 1)
    p.strip('rule', -13.1, hw, 0, 0.1); p.strip('lattice', -13.6, hw, 0.75, 0.065); p.strip('rule', -14.1, hw, 0, 0.1)
    p.at(0, -14.7, PI, () => p.strip('petals', 0, hw, 0.9, 0.085))
  })
}
function feet(p: Pen) {
  p.group(0, 0.6, 3, () => {
    p.at(0.2, 7.2, 0, () => { mandala(p, 2.4); p.ring(8, () => { p.petal(2.4, 3.15, 0.42, 0.09); p.hatch(2.4, 3.1, 0.38, 3) }, 0.5) })
    for (const s of [1, -1]) p.at(0.2 + s * 1.7, 11.3, s * -0.5, () => p.paisley(1.35, { fill: 'flower' }), -s, 1)
    p.at(0.2, 10.6, PI / 2, () => p.leaf(2.1, 0.55, 0.09, 5, 0))
    p.strip('petals', 3.4, 4.6, 0.8, 0.09); p.strip('rule', 2.9, 4.6, 0, 0.1); p.strip('lattice', 2.45, 4.6, 0.65, 0.07); p.strip('rule', 2.0, 4.6, 0, 0.1)
    p.strip('arches', 1.6, 4.6, 0.5, 0.08); p.strip('dots', 1.1, 4.6, 0.3)
  })
  toes.forEach((t, i) => p.group(0.5 + i * 0.08, 0.7 + i * 0.07, 2, () => p.within(t.warp, () => {
    const hw = i === 0 ? 1.4 : 0.85, l = t.len
    p.strip('rule', l * 0.12, hw, 0, 0.09); p.strip('zig', l * 0.12 + 0.3, hw, 0.32, 0.07); p.strip('rule', l * 0.12 + 0.6, hw, 0, 0.09)
    p.at(0, l * 0.12 + 0.75, PI / 2, () => p.leaf(l * 0.42, hw * 0.42, 0.08, 3, 0))
  })))
  void spline
}

function medallion(p: Pen) {
  p.weight = 1.15
  p.group(0, 1, 6, () => {
    mandala(p, 3.2)
    p.circle(3.6, 0.1); p.circle(3.74, 0.06)
    p.ring(24, () => { p.petal(3.8, 4.75, 0.46, 0.1); p.hatch(3.8, 4.7, 0.42, 4) })
    p.scallops(24, 4.85, 0.3, 0.09, 0.07)
    p.circle(5.6, 0.1)
    p.ring(12, (i) => p.at(6.75, 0, -PI / 2, () => p.paisley(1.75, { fill: i % 2 ? 'scales' : 'flower' }), i % 2 ? 1 : -1, 1))
    p.ring(12, () => p.at(5.8, 0, 0, () => p.leaf(1.5, 0.36, 0.09, 4, 0)), 0.5)
    p.circle(8.35, 0.1); p.circle(8.5, 0.06)
    p.ring(36, () => { p.petal(8.6, 9.6, 0.62, 0.1); p.hatch(8.6, 9.5, 0.55, 4) })
    p.scallops(36, 9.75, 0.35, 0.09, 0.08)
  })
}

const all: Record<DesignName, (p: Pen) => void> = { bridal, arabic, indian, engagement, baby, custom, floral, mandala: mandalaOnly, full, feet, medallion }

export function makeDesign(name: DesignName): Design {
  const p = new Pen()
  all[name](p)
  const src = name === 'medallion' ? { x0: -1.08, x1: 1.08, y0: -1.08, y1: 1.08 } : name === 'feet' ? foot.plane : hand.plane
  const plane = { x0: src.x0 * 10, x1: src.x1 * 10, y0: src.y0 * 10, y1: src.y1 * 10 }
  p.lead.sort((a, b) => a.t0 - b.t0)
  return { strokes: p.strokes, lead: p.lead, plane }
}

/** Natural skin creases of an open palm, rasterised with the same engine. */
export function makeCreases(): Design {
  const p = new Pen()
  const s = (c: Pt[], w: number) => p.line(spline(c, false, 12), w, 2)
  s([[-3.4, 7.7], [-2.2, 7.3], [-1.2, 5.9], [-0.7, 4], [-0.8, 2], [-1.3, 0.3]], 0.1) // life
  s([[-3.5, 7.6], [-1.6, 7.1], [0.6, 5.9], [2.6, 4.2], [3.3, 3.2]], 0.08) // head
  s([[3.9, 6.9], [2.4, 7.5], [0.2, 8.1], [-1.4, 9.2], [-2.0, 10.2]], 0.09) // heart
  s([[0.4, 0.4], [0.5, 2.6], [0.1, 5]], 0.06)
  for (let i = 0; i < 4; i++) s([[-2.8, 0.1 - i * 0.22], [0, -0.1 - i * 0.25], [2.8, 0.15 - i * 0.2]], 0.055 - i * 0.01)
  fingers.forEach((f, i) => p.within(f.warp, () => {
    const h = HW[i]
    const J = hand.fingers[i].map((q) => q as number[])
    let acc = 0
    const seg = J.slice(1).map((q, k) => Math.hypot(q[0] - J[k][0], q[1] - J[k][1]))
    seg.slice(0, 2).forEach((l) => {
      acc += l
      s([[-h * 0.8, acc], [0, acc - 0.05], [h * 0.8, acc]], 0.075); s([[-h * 0.6, acc + 0.14], [0, acc + 0.1], [h * 0.55, acc + 0.15]], 0.045)
    })
    if (i) s([[-h * 0.85, 2.3], [0, 2.2], [h * 0.85, 2.3]], 0.075)
  }))
  const src = hand.plane
  return { strokes: p.strokes, lead: [], plane: { x0: src.x0 * 10, x1: src.x1 * 10, y0: src.y0 * 10, y1: src.y1 * 10 } }
}
