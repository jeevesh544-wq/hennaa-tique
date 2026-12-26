import * as THREE from 'three'
import type { DesignName } from './designs'
import type { HennaRaster } from './raster'
import type { LeadStroke } from './pen'

export interface HennaMaps { henna: THREE.DataTexture; creases: THREE.DataTexture | null; lead: LeadStroke[] }
const cache = new Map<string, Promise<HennaMaps>>()

export function loadHenna(design: DesignName, height: number): Promise<HennaMaps> {
  const key = design + height
  if (!cache.has(key)) cache.set(key, new Promise((ok, fail) => {
    const w = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' })
    w.onerror = fail
    w.onmessage = (e: MessageEvent<{ henna: HennaRaster; creases: { width: number; height: number; data: Uint8Array } | null; lead: LeadStroke[] }>) => {
      const { henna, creases, lead } = e.data
      const tex = (data: Uint16Array | Uint8Array, width: number, h: number, fmt: THREE.PixelFormat, type: THREE.TextureDataType) => {
        const t = new THREE.DataTexture(data as unknown as BufferSource & ArrayBufferView as never, width, h, fmt, type)
        t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter
        t.generateMipmaps = true; t.anisotropy = 8; t.unpackAlignment = 1; t.needsUpdate = true
        return t
      }
      ok({
        henna: tex(henna.data, henna.width, henna.height, THREE.RGFormat, THREE.HalfFloatType),
        creases: creases && tex(creases.data, creases.width, creases.height, THREE.RedFormat, THREE.UnsignedByteType),
        lead,
      })
      w.terminate()
    }
    w.postMessage({ design, height })
  }))
  return cache.get(key)!
}
