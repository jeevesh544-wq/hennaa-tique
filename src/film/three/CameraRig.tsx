import { useFrame, useThree } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { clamp, mix, ramp, story } from '../lib/story'
import { sunDir, time } from './materials'
import { CUT, SETS, live } from './sets'

type V3 = [number, number, number]
/** t, position, target, fov, [shiftX, shiftY] desktop, portrait pull-back */
type Key = [number, V3, V3, number, [number, number], number]
const G: Key[] = [
  [0, [-0.35, 0.95, 5.3], [0, 1.52, 0], 34, [0.42, 0], 1.25],
  [0.45, [0.35, 1.25, 3.6], [0.1, 1.7, 0], 33, [0.26, 0], 1.15],
  [0.8, [1.35, 1.1, 0.6], [0.3, 0.9, -5], 36, [0.1, 0], 1],
  [1.0, [0.95, 0.42, -5.6], [0, 0.22, -9], 34, [0.3, 0], 1.1],
  [1.3, [0.5, 0.95, -4.7], [0, 0.95, -9], 34, [0.34, 0], 1.25],
  [1.6, [-0.1, 1.5, -5.0], [0, 1.5, -9], 32, [0.3, 0], 1.2],
  [1.88, [0.1, 1.95, -7.0], [0.1, 1.9, -9], 32, [0.1, 0], 1],
  [CUT.prep, [0.1, 2.05, -7.5], [0.1, 2.0, -9], 32, [0, 0], 1],
]
const P: Key[] = [
  [CUT.prep, [0.3, 3.2, 5.2], [0, 1.25, 0], 32, [-0.36, 0], 1.25],
  [2.3, [0.9, 2.5, 4.3], [0, 0.85, 0], 32, [-0.42, 0], 1.25],
  [2.55, [-0.35, 2.5, 3.9], [0, 0.66, 0], 31, [-0.48, 0], 1.25],
  [2.8, [-0.75, 2.15, 1.95], [0, 0.56, 0], 31, [-0.28, 0], 1.2],
  [3.0, [-0.2, 1.95, 2.3], [0.1, 0.72, 0], 31, [0.34, 0], 1.25],
  [3.2, [0.5, 1.95, 5.0], [0.62, 1.55, 0], 32, [0.3, 0], 1.2],
  [3.5, [1.7, 1.9, 4.1], [0.98, 1.72, 0], 31, [0.32, 0], 1.2],
  [3.75, [0.4, 1.8, 3.9], [1.0, 1.8, 0], 31, [0.26, 0], 1.15],
  [CUT.hand, [-0.4, 1.9, 3.9], [0.9, 1.8, 0], 32, [0.12, 0], 1.1],
]
const H: Key[] = [
  [CUT.hand, [0.7, 0.8, 5.2], [0, 0.55, 0], 32, [0.2, 0], 1.1],
  [4.1, [0.42, 0.32, 2.5], [0, 0.55, 0], 30, [0.42, 0], 1.0],
  [4.2, [0.3, 0.16, 1.3], [0, 0.53, 0.1], 28, [0.4, 0], 1.05],
  [4.32, [0.05, 0.28, 1.5], [0, 0.53, 0.1], 28, [0.2, 0], 1.25],
  [4.48, [-0.35, 0.6, 2.3], [0, 0.66, 0], 30, [0.08, 0], 1.25],
  [4.64, [0.15, 1.35, 2.5], [-0.08, 1.12, 0.05], 30, [0.06, 0], 1.2],
  [4.8, [0.75, 0.3, 3.9], [0, 0.42, 0], 31, [0.12, 0], 1.15],
  [5.0, [0.25, 0.45, 4.9], [0, 0.42, 0], 31, [0.3, 0], 1.12],
  [5.25, [-1.75, 0.6, 4.75], [0, 0.42, 0], 31, [0.3, 0], 1.15],
  [5.5, [0.3, 0.55, 5.0], [0, 0.4, 0], 31, [0.3, 0], 1.12],
  [5.8, [2.0, 0.6, 4.6], [0, 0.4, 0], 31, [0.3, 0], 1.15],
]
const track = (keys: Key[]) => {
  const row = (k: Key) => [...k[1], ...k[2], k[3], ...k[4], k[5]]
  const R = keys.map(row), T = keys.map((k) => k[0])
  return (t: number) => {
    t = clamp(t, T[0], T[T.length - 1])
    let i = 0
    while (i < T.length - 2 && t > T[i + 1]) i++
    const h = T[i + 1] - T[i], u = (t - T[i]) / h
    const u2 = u * u, u3 = u2 * u
    const slope = (j: number, c: number) => {
      if (j <= 0 || j >= T.length - 1) return 0
      const a = (R[j][c] - R[j - 1][c]) / (T[j] - T[j - 1]), b = (R[j + 1][c] - R[j][c]) / (T[j + 1] - T[j])
      return a * b <= 0 ? 0 : (2 * a * b) / (a + b) // monotone: no overshoot
    }
    return R[i].map((v, c) => (2 * u3 - 3 * u2 + 1) * v + (u3 - 2 * u2 + u) * h * slope(i, c) + (-2 * u3 + 3 * u2) * R[i + 1][c] + (u3 - u2) * h * slope(i + 1, c))
  }
}
const tracks = { garden: track(G), prep: track(P), hand: track(H) }

export function CameraRig() {
  const { camera, size } = useThree()
  const sun = useRef<THREE.DirectionalLight>(null!)
  const v = useMemo(() => ({ pos: new THREE.Vector3(), tgt: new THREE.Vector3(), off: new THREE.Vector3(), ptr: new THREE.Vector2() }), [])

  useFrame((_, dt) => {
    dt = Math.min(dt, 0.05)
    if (!story.frozen) time.value += dt
    const k = story.frozen ? 1 : 1 - Math.exp(-dt * 7)
    // long jumps (menu links) snap instead of racing through the film
    story.t = Math.abs(story.target - story.t) > 1.6 ? story.target : mix(story.t, story.target, k)
    v.ptr.x = mix(v.ptr.x, story.pointer.x, 1 - Math.exp(-dt * 2.5)); v.ptr.y = mix(v.ptr.y, story.pointer.y, 1 - Math.exp(-dt * 2.5))
    const cam = camera as THREE.PerspectiveCamera
    const portrait = size.width / size.height < 0.9
    const t = story.t
    if (story.inBooking && !story.inStory) {
      v.pos.set(180 + v.ptr.x * 0.5, 0.2 + v.ptr.y * 0.3, 7.6 - story.booking * 1.6); v.tgt.set(180, 0, 0)
      cam.fov = portrait ? 46 : 34; cam.clearViewOffset(); live.focus.copy(v.tgt)
      sunDir.value.set(-0.75 + v.ptr.x * 0.6, 0.45 + v.ptr.y * 0.3, 0.42).normalize()
    } else {
      const set = t < CUT.prep ? 'garden' : t < CUT.hand ? 'prep' : 'hand'
      const c = tracks[set](t), o = SETS[set]
      v.pos.set(c[0], c[1], c[2]); v.tgt.set(c[3], c[4], c[5])
      if (set === 'hand' && live.tipReady) {
        const w = ramp(4.06, 4.16, t) * (1 - ramp(4.26, 4.42, t)) * 0.55
        const dx = (live.tip.x - o.x - v.tgt.x) * w, dy = (live.tip.y - o.y - v.tgt.y) * w
        v.tgt.x += dx; v.tgt.y += dy; v.pos.x += dx * 0.6; v.pos.y += dy * 0.6
      }
      v.off.copy(v.pos).sub(v.tgt)
      if (portrait) v.off.multiplyScalar(c[9])
      const dist = v.off.length()
      v.off.x += v.ptr.x * 0.045 * dist; v.off.y += v.ptr.y * 0.03 * dist
      if (!story.frozen) { v.off.x += Math.sin(time.value * 0.31) * 0.006 * dist; v.off.y += Math.sin(time.value * 0.43 + 1) * 0.005 * dist }
      v.pos.copy(v.tgt).add(v.off).add(o); v.tgt.add(o)
      cam.fov = c[6] * (portrait ? 1.12 : 1)
      const sx = portrait ? 0 : c[7] * clamp((size.width / size.height - 0.9) / 0.6), sy = portrait ? 0.24 : c[8]
      cam.setViewOffset(size.width, size.height, -sx * size.width * 0.5, sy * size.height * 0.5, size.width, size.height)
      live.focus.copy(v.tgt)
      const e = set === 'garden' ? [0.55, 0.75, -0.25] : set === 'prep' ? [-0.6, 0.85, 0.35] : [mix(0.62, -0.5, ramp(5, 5.7, t)), 0.62, mix(0.5, 0.55, ramp(5, 6, t))]
      sunDir.value.set(e[0], e[1], e[2]).normalize()
    }
    cam.position.copy(v.pos); cam.lookAt(v.tgt); cam.updateProjectionMatrix(); cam.updateMatrixWorld()
    const s = sun.current
    s.target.position.copy(live.focus); s.position.copy(live.focus).addScaledVector(sunDir.value, 9); s.target.updateMatrixWorld()
    s.intensity = story.inBooking && !story.inStory ? 4 : t < CUT.prep ? 4.4 : t < CUT.hand ? 3.4 : mix(2.7, 3.1, ramp(5, 5.6, t))
    s.color.set(t > 5 ? '#ffdcc0' : '#ffe6d0')
  }, -3)

  return (
    <directionalLight ref={sun} castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0004} shadow-normalBias={0.02} shadow-radius={5}>
      <orthographicCamera attach="shadow-camera" args={[-3.6, 3.6, 3.6, -3.6, 0.5, 22]} />
    </directionalLight>
  )
}
