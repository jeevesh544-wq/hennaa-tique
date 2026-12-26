export interface Quality { tier: 'high' | 'low'; dpr: number; henna: number; shadow: number; leaves: number; dof: boolean; msaa: number }

export const prefersReducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches

export function hasWebGL2() {
  try {
    const gl = document.createElement('canvas').getContext('webgl2', { failIfMajorPerformanceCaveat: true })
    if (!gl) return false
    gl.getExtension('WEBGL_lose_context')?.loseContext()
    return true
  } catch { return false }
}

export function quality(): Quality {
  const nav = navigator as Navigator & { deviceMemory?: number }
  const small = Math.min(innerWidth, innerHeight) < 700
  const touch = matchMedia('(pointer: coarse)').matches
  const weak = (nav.deviceMemory ?? 8) <= 4 || (navigator.hardwareConcurrency ?? 8) <= 4
  if (small || touch || weak) return { tier: 'low', dpr: Math.min(devicePixelRatio, 1.5), henna: 2048, shadow: 1024, leaves: 0.55, dof: false, msaa: 2 }
  return { tier: 'high', dpr: Math.min(devicePixelRatio, 1.6), henna: 2560, shadow: 2048, leaves: 1, dof: true, msaa: 4 }
}
