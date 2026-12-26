import { makeCreases, makeDesign, type DesignName } from './designs'
import { rasterise, rasterise8 } from './raster'

export interface HennaJob { design: DesignName; height: number }
self.onmessage = (e: MessageEvent<HennaJob>) => {
  const { design, height } = e.data
  const d = makeDesign(design)
  const width = Math.round((height * (d.plane.x1 - d.plane.x0)) / (d.plane.y1 - d.plane.y0))
  const henna = rasterise(d, width, height)
  const creases = design === 'feet' || design === 'medallion' ? null : rasterise8(makeCreases(), width >> 1, height >> 1)
  const lead = d.lead.map((l) => ({ t0: l.t0, t1: l.t1, p: l.p }))
  const post = self.postMessage.bind(self) as (m: unknown, t: Transferable[]) => void
  post({ henna, creases, lead }, creases ? [henna.data.buffer, creases.data.buffer] : [henna.data.buffer])
}
