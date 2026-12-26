/** Scroll state shared between the DOM (writer) and the 3D world (reader). No React re-renders. */
export const CHAPTERS = ['Nature', 'Origin', 'Craft', 'Cone', 'Mehendi', 'Reveal'] as const
/** scroll distance per chapter, in viewport heights */
export const LENGTHS = [1.3, 2.2, 2.4, 2.4, 4.6, 3.4]

export const story = {
  /** 0..6, chapter index + progress inside the chapter */
  target: 0,
  t: 0,
  /** 0..1 as the booking section passes */
  booking: 0,
  inStory: true,
  inBooking: false,
  pointer: { x: 0, y: 0 },
  /** dev only: freeze time and jump */
  frozen: false,
}
export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
export const mix = (a: number, b: number, t: number) => a + (b - a) * t
export const ramp = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t) }
export const lin = (a: number, b: number, v: number) => clamp((v - a) / (b - a))
