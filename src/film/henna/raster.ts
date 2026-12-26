import type { Design } from './designs'

const buf = new ArrayBuffer(4)
const f32 = new Float32Array(buf), u32 = new Uint32Array(buf)
export function toHalf(v: number) {
  f32[0] = v
  const x = u32[0], e = ((x >> 23) & 0xff) - 112
  if (e <= 0) return 0
  return ((x >> 16) & 0x8000) | (e << 10) | ((x >> 13) & 0x3ff)
}

export interface HennaRaster { width: number; height: number; data: Uint16Array }

/** Height (R) and time-of-drawing (G) of every point on the skin, as half floats. */
export function rasterise(d: Design, width: number, height: number): HennaRaster {
  const { x0, x1, y0 } = d.plane
  const s = width / (x1 - x0)
  const H = new Float32Array(width * height), T = new Float32Array(width * height).fill(1)
  const near = new Float32Array(width * height).fill(1e9)
  let seed = 1
  const noise = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 }
  for (const st of d.strokes) {
    const p = st.p
    let L = 0
    for (let i = 1; i < p.length; i++) L += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])
    L ||= 1
    const phase = noise() * 9
    let acc = 0
    for (let i = 1; i < p.length; i++) {
      const ax = (p[i - 1][0] - x0) * s, ay = (p[i - 1][1] - y0) * s, bx = (p[i][0] - x0) * s, by = (p[i][1] - y0) * s
      const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy || 1e-9
      const seg = Math.sqrt(l2) / s
      const pad = (st.w / 2) * s * 1.15 + 3
      const X0 = Math.max(0, Math.floor(Math.min(ax, bx) - pad)), X1 = Math.min(width - 1, Math.ceil(Math.max(ax, bx) + pad))
      const Y0 = Math.max(0, Math.floor(Math.min(ay, by) - pad)), Y1 = Math.min(height - 1, Math.ceil(Math.max(ay, by) + pad))
      for (let y = Y0; y <= Y1; y++) for (let x = X0; x <= X1; x++) {
        let k = ((x - ax) * dx + (y - ay) * dy) / l2
        k = k < 0 ? 0 : k > 1 ? 1 : k
        const u = (acc + k * seg) / L
        let w = (st.w / 2) * s * (1 + 0.1 * Math.sin((acc + k * seg) * 9 + phase))
        if (st.taper) w *= Math.min(1, (1 - u) * 3 + 0.25)
        if (st.taper === 2) w *= Math.min(1, u * 3 + 0.25)
        const dist = Math.hypot(x - ax - dx * k, y - ay - dy * k)
        if (dist > w + 2.5) continue
        const o = y * width + x
        const e = dist / (w + 0.5)
        const h = e < 1 ? Math.sqrt(1 - e * e) : 0
        const t = st.t0 + (st.t1 - st.t0) * u
        if (h > 0) {
          T[o] = H[o] > 0.02 ? Math.min(T[o], t) : t
          near[o] = 0
          if (h > H[o]) H[o] = h
        } else if (dist < near[o]) { near[o] = dist; T[o] = t }
      }
      acc += seg
    }
  }
  const data = new Uint16Array(width * height * 2)
  for (let i = 0; i < H.length; i++) { data[i * 2] = toHalf(H[i]); data[i * 2 + 1] = toHalf(T[i]) }
  return { width, height, data }
}

export function rasterise8(d: Design, width: number, height: number) {
  const r = rasterise(d, width, height)
  const out = new Uint8Array(width * height)
  for (let i = 0; i < out.length; i++) { const h = r.data[i * 2]; const e = h >> 10; out[i] = h ? Math.round(255 * Math.pow(2, e - 15) * (1 + (h & 1023) / 1024)) : 0 }
  // soften into skin folds
  const tmp = new Float32Array(out)
  for (let pass = 0; pass < 2; pass++) for (let y = 1; y < height - 1; y++) for (let x = 1; x < width - 1; x++) {
    const o = y * width + x
    tmp[o] = (tmp[o] * 2 + tmp[o - 1] + tmp[o + 1] + tmp[o - width] + tmp[o + width]) / 6
  }
  return { width, height, data: Uint8Array.from(tmp) }
}
