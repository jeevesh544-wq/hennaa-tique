/**
 * A henna "pen": every design is a list of real strokes (centimetres on the skin)
 * with a start and end time, so paste can be laid down in drawing order.
 */
export type Pt = [number, number]
export interface Stroke {
  p: Pt[]
  /** line width in cm */
  w: number
  /** 0 = blunt, 1 = tapered at the end, 2 = tapered at both ends */
  taper: 0 | 1 | 2
  t0: number
  t1: number
}
export interface LeadStroke { p: Pt[]; t0: number; t1: number }

const TAU = Math.PI * 2
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t
export const rng = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}
export const pathLength = (p: Pt[]) => {
  let l = 0
  for (let i = 1; i < p.length; i++) l += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])
  return l
}

/** Catmull-Rom through the control points. */
export function spline(c: Pt[], closed = false, seg = 10): Pt[] {
  const n = c.length
  const at = (i: number): Pt => (closed ? c[((i % n) + n) % n] : c[Math.max(0, Math.min(n - 1, i))])
  const out: Pt[] = []
  const last = closed ? n : n - 1
  for (let i = 0; i < last; i++) {
    const [a, b, d, e] = [at(i - 1), at(i), at(i + 1), at(i + 2)]
    for (let k = 0; k < seg; k++) {
      const t = k / seg, t2 = t * t, t3 = t2 * t
      const f = (j: 0 | 1) => 0.5 * (2 * b[j] + (d[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * d[j] - e[j]) * t2 + (3 * b[j] - a[j] - 3 * d[j] + e[j]) * t3)
      out.push([f(0), f(1)])
    }
  }
  out.push(closed ? out[0] : c[n - 1])
  return out
}

export function resample(p: Pt[], step: number): { p: Pt; a: number }[] {
  const L = pathLength(p)
  const n = Math.max(1, Math.round(L / step))
  const out: { p: Pt; a: number }[] = []
  let i = 1, acc = 0
  for (let k = 0; k <= n; k++) {
    const target = (L * k) / n
    while (i < p.length - 1 && acc + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]) < target) {
      acc += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); i++
    }
    const d = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]) || 1
    const f = Math.min(1, (target - acc) / d)
    out.push({ p: [lerp(p[i - 1][0], p[i][0], f), lerp(p[i - 1][1], p[i][1], f)], a: Math.atan2(p[i][1] - p[i - 1][1], p[i][0] - p[i - 1][0]) })
  }
  return out
}

type Mat = [number, number, number, number, number, number]

export class Pen {
  strokes: Stroke[] = []
  lead: LeadStroke[] = []
  private m: Mat = [1, 0, 0, 1, 0, 0]
  private warp: ((p: Pt) => Pt) | null = null
  /** global line weight multiplier */
  weight = 1

  private map([x, y]: Pt): Pt {
    const [a, b, c, d, e, f] = this.m
    const q: Pt = [a * x + c * y + e, b * x + d * y + f]
    return this.warp ? this.warp(q) : q
  }
  at(x: number, y: number, rot: number, fn: () => void, sx = 1, sy = sx) {
    const s = this.m
    const c = Math.cos(rot), n = Math.sin(rot)
    const l: Mat = [c * sx, n * sx, -n * sy, c * sy, x, y]
    this.m = [s[0] * l[0] + s[2] * l[1], s[1] * l[0] + s[3] * l[1], s[0] * l[2] + s[2] * l[3], s[1] * l[2] + s[3] * l[3], s[0] * l[4] + s[2] * l[5] + s[4], s[1] * l[4] + s[3] * l[5] + s[5]]
    fn()
    this.m = s
  }
  /** Draw inside a curved coordinate system (finger or forearm). */
  within(warp: (p: Pt) => Pt, fn: () => void) {
    const m = this.m, w = this.warp
    this.m = [1, 0, 0, 1, 0, 0]; this.warp = warp
    fn()
    this.m = m; this.warp = w
  }
  line(p: Pt[], w = 0.09, taper: 0 | 1 | 2 = 0) {
    this.strokes.push({ p: p.map((q) => this.map(q)), w: w * this.weight, taper, t0: 0, t1: 1 })
  }
  dot(x: number, y: number, r = 0.08) {
    const q = this.map([x, y])
    this.strokes.push({ p: [q, [q[0] + 0.001, q[1]]], w: r * 2 * this.weight, taper: 0, t0: 0, t1: 1 })
  }
  /** Time-window a set of strokes. `pens` = how many strokes are in progress together. */
  group(t0: number, t1: number, pens: number, fn: () => void, lead?: (s: Stroke[]) => Stroke[]) {
    const from = this.strokes.length
    fn()
    const g = this.strokes.slice(from)
    const L = g.map((s) => pathLength(s.p) + 0.12)
    const total = L.reduce((a, b) => a + b, 0) || 1
    let acc = 0
    g.forEach((s, i) => {
      const dur = Math.min(1, (L[i] / total) * pens)
      const start = (acc / total) * (1 - dur)
      s.t0 = lerp(t0, t1, start); s.t1 = lerp(t0, t1, start + dur)
      acc += L[i]
    })
    if (lead) for (const s of lead(g)) this.lead.push({ p: s.p, t0: s.t0, t1: s.t1 })
  }

  /* ---- motifs, all in local coordinates ---- */
  circle(r: number, w?: number, from = 0) {
    const n = Math.max(14, Math.round(r * 34))
    this.line(Array.from({ length: n + 1 }, (_, i) => [Math.cos(from + (i / n) * TAU) * r, Math.sin(from + (i / n) * TAU) * r] as Pt), w)
  }
  spiral(r0: number, r1: number, turns: number, w?: number, dir = 1, start = 0) {
    const n = Math.round(turns * 26)
    this.line(Array.from({ length: n + 1 }, (_, i) => {
      const k = i / n, a = start + dir * k * turns * TAU, r = lerp(r0, r1, k)
      return [Math.cos(a) * r, Math.sin(a) * r] as Pt
    }), w)
  }
  ring(n: number, fn: (i: number) => void, off = 0) {
    for (let i = 0; i < n; i++) this.at(0, 0, ((i + off) / n) * TAU, () => fn(i))
  }
  dots(n: number, r: number, size: number, off = 0) { this.ring(n, () => this.dot(r, 0, size), off) }
  /** Pointed petal growing along +x from r0 to r1. */
  petal(r0: number, r1: number, hw: number, w = 0.09, point = 0.75) {
    const L = r1 - r0
    const side = (s: number): Pt[] => spline([[r0, 0], [r0 + L * 0.28, s * hw * 0.86], [r0 + L * 0.58, s * hw], [r0 + L * (0.72 + point * 0.14), s * hw * 0.55], [r1, 0]], false, 7)
    this.line([...side(1), ...side(-1).reverse()], w)
  }
  /** Fine shading strokes from the base of a petal, the signature of Rajasthani work. */
  hatch(r0: number, r1: number, hw: number, n: number, w = 0.045) {
    for (let i = 0; i < n; i++) {
      const u = (i / (n - 1)) * 2 - 1
      const len = (r1 - r0) * (0.62 - 0.34 * u * u)
      this.line(spline([[r0, u * hw * 0.25], [r0 + len * 0.5, u * hw * 0.62], [r0 + len, u * hw * 0.6]], false, 5), w, 1)
    }
  }
  flower(n: number, r: number, o: { core?: number; hatch?: number; w?: number; double?: boolean; fat?: number } = {}) {
    const { core = 0.26, hatch = 0, w = 0.09, double = false, fat = 1 } = o
    const c = r * core
    this.spiral(0.01, c * 0.72, 2.2, w)
    this.circle(c, w)
    const hw = Math.tan(Math.PI / n) * r * 0.62 * fat
    this.ring(n, () => {
      this.petal(c, r, hw, w)
      if (hatch) this.hatch(c, r, hw, hatch, w * 0.55)
    })
    if (double) this.ring(n, () => this.petal(c + (r - c) * 0.6, r * 1.28, hw * 0.8, w * 0.85), 0.5)
  }
  scallops(n: number, r: number, h: number, w = 0.08, tips = 0) {
    this.ring(n, () => {
      const a = Math.PI / n
      const p: Pt[] = Array.from({ length: 11 }, (_, i) => {
        const u = (i / 10) * 2 - 1, rr = r + h * Math.sqrt(Math.max(0, 1 - u * u))
        return [Math.cos(u * a) * rr, Math.sin(u * a) * rr]
      })
      this.line(p, w)
      if (tips) this.dot(r + h + tips * 1.7, 0, tips)
    })
  }
  /** Leaf from the origin along +x. */
  leaf(len: number, hw: number, w = 0.08, veins = 4, bend = 0.12) {
    const c = (t: number): Pt => [t * len, Math.sin(t * Math.PI) * bend * len]
    const side = (s: number) => Array.from({ length: 13 }, (_, i) => {
      const t = i / 12, q = c(t)
      return [q[0], q[1] + s * hw * Math.sin(Math.PI * Math.pow(t, 0.8)) ** 0.9] as Pt
    })
    this.line([...side(1), ...side(-1).reverse()], w)
    if (!veins) return
    this.line(Array.from({ length: 8 }, (_, i) => c((i / 7) * 0.86)), w * 0.6)
    for (let i = 1; i <= veins; i++) {
      const t = i / (veins + 1.6), q = c(t), k = hw * Math.sin(Math.PI * Math.pow(t, 0.8)) * 0.78
      for (const s of [1, -1]) this.line([q, [q[0] + len * 0.11, q[1] + s * k]], w * 0.5, 1)
    }
  }
  /** A leaf laid as one solid pressed drop, as in bold Khaleeji work. */
  drop(len: number, hw: number) {
    const n = Math.ceil(hw / 0.05)
    for (let i = -n; i <= n; i++) {
      const u = i / n
      this.line(spline([[0, 0], [len * 0.45, u * hw], [len * (1 - 0.12 * u * u), u * hw * 0.12]], false, 6), 0.085, 2)
    }
  }
  static paisleyPath(k = 1): Pt[] {
    const c: Pt[] = [[-0.02, -0.5], [0.3, -0.42], [0.47, -0.12], [0.42, 0.2], [0.22, 0.46], [0.08, 0.7], [-0.12, 0.88], [-0.38, 0.88], [-0.5, 0.7], [-0.4, 0.56], [-0.29, 0.64]]
    const d: Pt[] = [[-0.29, 0.64], [-0.2, 0.52], [-0.3, 0.3], [-0.45, 0.06], [-0.47, -0.2], [-0.3, -0.42], [-0.02, -0.5]]
    const s = (p: Pt): Pt => [p[0] * k, (p[1] + 0.08) * k - 0.08]
    return [...spline(c, false, 8), ...spline(d, false, 8)].map(s)
  }
  /** Mango / paisley. Unit height about 1.4 * size. */
  paisley(size: number, o: { fill?: 'flower' | 'jaal' | 'scales'; edge?: boolean; w?: number; dots?: boolean } = {}) {
    const { fill = 'flower', edge = true, w = 0.095, dots = true } = o
    const S = (p: Pt[]): Pt[] => p.map(([x, y]) => [x * size, y * size])
    const outer = S(Pen.paisleyPath())
    this.line(outer, w * 1.25)
    // inner contour follows the body only
    const inner: Pt[] = spline([[-0.02, -0.38], [0.22, -0.32], [0.35, -0.1], [0.3, 0.17], [0.1, 0.42], [-0.1, 0.66], [-0.2, 0.3], [-0.34, 0.04], [-0.35, -0.18], [-0.22, -0.33]], true, 6)
    this.line(S(inner), w * 0.7)
    if (fill === 'flower') {
      this.at(0, -0.1 * size, 0.3, () => this.flower(7, size * 0.2, { w: w * 0.75, core: 0.32 }))
      this.at(-0.02 * size, 0.2 * size, 1.75, () => this.leaf(size * 0.3, size * 0.07, w * 0.7, 0, 0.08))
    } else if (fill === 'scales') {
      for (let r = 0; r < 6; r++) for (let i = -2; i <= 2; i++) {
        const x = (i + (r % 2) * 0.5) * 0.12, y = -0.26 + r * 0.1
        if (Math.abs(x) > 0.25 - Math.max(0, r - 2) * 0.05) continue
        this.at(x * size, y * size, 0, () => this.line(Array.from({ length: 7 }, (_, k) => [Math.cos((k / 6) * Math.PI) * 0.06 * size, Math.sin((k / 6) * Math.PI) * 0.075 * size] as Pt), w * 0.6))
      }
    } else {
      this.jaal((x, y) => { const ex = x / size, ey = y / size + 0.06; return ex * ex / 0.075 + ey * ey / 0.075 < 1 }, size * 0.4, size * 0.13, w * 0.5)
    }
    if (edge) for (const q of resample(outer.slice(0, 74), size * 0.115).slice(0, -1)) {
      this.at(q.p[0], q.p[1], q.a - Math.PI / 2, () => {
        this.line(Array.from({ length: 7 }, (_, k) => [Math.sin((k / 6) * Math.PI) * size * 0.075 + w * 0.6, (k / 6) * size * 0.115] as Pt), w * 0.7)
        if (dots) this.dot(size * 0.13 + w * 0.5, size * 0.057, w * 0.42)
      })
    }
  }
  /** Diagonal lattice clipped to a region, a dot in every cell. */
  jaal(inside: (x: number, y: number) => boolean, R: number, step: number, w = 0.05, dot = true) {
    for (const s of [1, -1]) for (let c = -R * 2; c <= R * 2; c += step) {
      let run: Pt[] = []
      const N = Math.ceil((R * 4) / 0.06)
      for (let i = 0; i <= N; i++) {
        const x = -R * 2 + (i / N) * R * 4, y = s * x + c * Math.SQRT2
        if (inside(x, y)) run.push([x, y])
        else { if (run.length > 2) this.line(run, w); run = [] }
      }
      if (run.length > 2) this.line(run, w)
    }
    if (!dot) return
    const g = step * Math.SQRT2
    for (let i = -Math.ceil((R * 2) / g) * 2; i <= Math.ceil((R * 2) / g) * 2; i++) for (let j = -Math.ceil((R * 2) / g) * 2; j <= Math.ceil((R * 2) / g) * 2; j++) {
      if ((i + j) % 2 === 0) continue
      const x = (i * g) / 2, y = (j * g) / 2
      if (inside(x, y) && inside(x + g * 0.3, y) && inside(x - g * 0.3, y)) this.dot(x, y, w * 0.75)
    }
  }
  /** Curling vine with alternating leaves. */
  vine(c: Pt[], o: { leaf?: number; every?: number; curls?: boolean; w?: number; solid?: boolean; berries?: boolean } = {}) {
    const { leaf = 0.7, every = 0.7, curls = true, w = 0.1, solid = false, berries = true } = o
    const p = spline(c, false, 12)
    this.line(p, w)
    resample(p, every).slice(1, -1).forEach((q, i) => {
      const s = i % 2 ? 1 : -1
      this.at(q.p[0], q.p[1], q.a + s * 0.85, () => {
        if (solid) this.drop(leaf, leaf * 0.26)
        else this.leaf(leaf, leaf * 0.27, w * 0.8, 3, -0.1 * s)
      })
      if (curls) this.at(q.p[0], q.p[1], q.a - s * 0.7, () => {
        this.line(Array.from({ length: 22 }, (_, k) => {
          const t = k / 21, a = t * 5.2, r = leaf * 0.24 * (1 - t * 0.8)
          return [leaf * 0.5 - Math.cos(a) * r - leaf * 0.24 * (1 - t), -s * Math.sin(a) * r + t * 0] as Pt
        }), w * 0.6, 1)
        if (berries) this.dot(leaf * 0.86, 0, w * 0.55)
      })
    })
  }
  /** Straight ornamental strip across x, centred at y. */
  strip(kind: 'rule' | 'bold' | 'zig' | 'dots' | 'arches' | 'lattice' | 'petals' | 'waves', y: number, hw: number, h: number, w = 0.075) {
    const L = (a: number, b: number, yy: number, ww = w) => this.line(Array.from({ length: 13 }, (_, i) => [lerp(a, b, i / 12), yy] as Pt), ww)
    const n = Math.max(3, Math.round((hw * 2) / (h * 0.95)))
    const cx = (i: number) => -hw + ((i + 0.5) / n) * hw * 2
    const cw = hw / n
    if (kind === 'rule') L(-hw, hw, y)
    else if (kind === 'bold') for (let k = 0; k * 0.07 < h; k++) L(k % 2 ? hw : -hw, k % 2 ? -hw : hw, y - h / 2 + k * 0.07 + 0.035, 0.1)
    else if (kind === 'zig') this.line(Array.from({ length: n * 2 + 1 }, (_, i) => [-hw + (i / (n * 2)) * hw * 2, y + (i % 2 ? h / 2 : -h / 2)] as Pt), w)
    else if (kind === 'waves') this.line(Array.from({ length: n * 12 + 1 }, (_, i) => [-hw + (i / (n * 12)) * hw * 2, y + Math.sin((i / 12) * TAU) * h * 0.42] as Pt), w)
    else if (kind === 'dots') for (let i = 0; i < n; i++) this.dot(cx(i), y, h * 0.3)
    else if (kind === 'arches') for (let i = 0; i < n; i++) {
      this.line(Array.from({ length: 9 }, (_, k) => [cx(i) - Math.cos((k / 8) * Math.PI) * cw, y - h / 2 + Math.sin((k / 8) * Math.PI) * h] as Pt), w)
      this.dot(cx(i), y - h * 0.18, w * 0.6)
    } else if (kind === 'petals') for (let i = 0; i < n; i++) this.at(cx(i), y - h / 2, Math.PI / 2, () => { this.petal(0, h, cw * 0.92, w); this.line([[0.02, 0], [h * 0.55, 0]], w * 0.7, 1) })
    else {
      for (let i = 0; i < n; i++) this.line([[cx(i) - cw, y - h / 2], [cx(i) + cw, y + h / 2]], w * 0.75)
      for (let i = 0; i < n; i++) this.line([[cx(i) + cw, y - h / 2], [cx(i) - cw, y + h / 2]], w * 0.75)
      for (let i = 0; i <= n; i++) this.dot(-hw + i * cw * 2, y, w * 0.6)
    }
  }

  /** Fill open skin with tiny seeds and buds, keeping clear of everything already drawn. */
  filler(inside: (x: number, y: number) => boolean, box: [number, number, number, number], gap: number, seed = 5) {
    const r = rng(seed), cell = 0.25, grid = new Map<string, Pt[]>()
    const put = (q: Pt) => { const k = Math.floor(q[0] / cell) + '_' + Math.floor(q[1] / cell); if (!grid.has(k)) grid.set(k, []); grid.get(k)!.push(q) }
    for (const st of this.strokes) for (const q of resample(st.p, 0.08)) put(q.p)
    const room = (x: number, y: number, d: number) => {
      const n = Math.ceil(d / cell), cx = Math.floor(x / cell), cy = Math.floor(y / cell)
      for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) for (const q of grid.get(cx + i + '_' + (cy + j)) ?? []) if (Math.hypot(q[0] - x, q[1] - y) < d) return false
      return true
    }
    for (const size of [0.42, 0.3, gap]) for (let i = 0; i < 1600; i++) {
      const x = lerp(box[0], box[1], r()), y = lerp(box[2], box[3], r())
      if (!inside(x, y) || !room(x, y, size + 0.05)) continue
      const from = this.strokes.length
      this.at(x, y, r() * TAU, () => {
        if (size > 0.4) { this.flower(5, size * 0.8, { w: 0.06, core: 0.3 }) }
        else if (size > 0.25) { for (let k = 0; k < 3; k++) this.at(0, 0, (k * TAU) / 3, () => this.line([[0.03, 0], [size * 0.62, 0]], 0.09, 1)) }
        else this.dot(0, 0, 0.045)
      })
      for (const st of this.strokes.slice(from)) for (const q of resample(st.p, 0.08)) put(q.p)
    }
  }
}
