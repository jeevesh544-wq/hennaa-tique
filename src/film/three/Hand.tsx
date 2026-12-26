import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import anatomy from '../henna/anatomy.hand.json'
import { loadHenna, type HennaMaps } from '../henna/load'
import { rng } from '../henna/pen'
import type { LeadStroke } from '../henna/pen'
import type { Quality } from '../lib/device'
import { clamp, lin, mix, ramp, story } from '../lib/story'
import { buildShrub } from './Garden'
import { growPlant, petalGeometry } from './geometry'
import { bangles, fingerRing, sleeve } from './jewellery'
import { heightfield, loadLimb, loadSkin } from './limb'
import { makeSkin, time } from './materials'
import { HAND_TILT, SETS, live } from './sets'

/** story time -> drawing progress: a slow first flower, then the design blooms outward */
export const drawAt = (t: number) => {
  const K: [number, number][] = [[4.12, 0], [4.3, 0.17], [4.48, 0.42], [4.7, 0.78], [4.9, 1.01]]
  if (t <= K[0][0]) return 0
  for (let i = 1; i < K.length; i++) if (t < K[i][0]) return mix(K[i - 1][1], K[i][1], (t - K[i - 1][0]) / (K[i][0] - K[i - 1][0]))
  return 1.01
}

function leadPoint(lead: LeadStroke[], p: number, out: THREE.Vector2) {
  let cur = -1
  for (let i = 0; i < lead.length; i++) if (lead[i].t0 <= p) cur = i
  if (cur < 0) { out.set(...lead[0].p[0]); return 0.12 }
  const s = lead[cur]
  const at = (st: LeadStroke, k: number) => { const f = clamp(k) * (st.p.length - 1), i = Math.min(st.p.length - 2, Math.floor(f)); out.set(mix(st.p[i][0], st.p[i + 1][0], f - i), mix(st.p[i][1], st.p[i + 1][1], f - i)) }
  if (p <= s.t1 || cur === lead.length - 1) { at(s, (p - s.t0) / Math.max(1e-6, s.t1 - s.t0)); return 0 }
  const n = lead[cur + 1], k = (p - s.t1) / Math.max(1e-6, n.t0 - s.t1), a = s.p[s.p.length - 1], b = n.p[0]
  out.set(mix(a[0], b[0], k), mix(a[1], b[1], k))
  return Math.sin(k * Math.PI) * 0.1
}

export function Hand({ q, onReady }: { q: Quality; onReady?: () => void }) {
  const root = useRef<THREE.Group>(null!)
  const { gl } = useThree()
  const [a, setA] = useState<{ geo: THREE.BufferGeometry; skin: THREE.Texture; maps: HennaMaps } | null>(null)
  useEffect(() => {
    let live = true
    Promise.all([loadLimb('hand'), loadSkin('hand'), loadHenna('bridal', q.henna)]).then(([geo, skin, maps]) => {
      if (!live) return
      gl.initTexture(maps.henna); gl.initTexture(skin)
      setA({ geo, skin, maps }); onReady?.()
    }).catch((e) => console.error('hand assets failed', e))
    return () => { live = false }
  }, [q, gl, onReady])

  const it = useMemo(() => {
    if (!a) return null
    const g = new THREE.Group(); g.rotation.copy(HAND_TILT); g.updateMatrix()
    const { mat, u } = makeSkin(a.skin, a.maps, anatomy.plane)
    const mesh = new THREE.Mesh(a.geo, mat); mesh.castShadow = mesh.receiveShadow = true; mesh.morphTargetInfluences = [0]
    g.add(mesh)
    const sl = sleeve(a.geo); g.add(sl)
    const bs = bangles(a.geo); bs.forEach((b) => g.add(b.g))
    const f = anatomy.grace, rings = [fingerRing(f[3][0], f[3][1], 0.78, 0.086, '#a3125f', true), fingerRing(f[1][1], f[1][2], 0.3, 0.078, '#d9688f', false)]
    rings.forEach((r) => g.add(r))
    // rose petals
    const r = rng(9), N = Math.round(120 * q.leaves)
    const pm = new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.6, sheen: 1, sheenColor: new THREE.Color('#ff9cc4'), sheenRoughness: 0.4, side: THREE.DoubleSide })
    const petals = new THREE.InstancedMesh(petalGeometry(), pm, N)
    const seeds = Array.from({ length: N }, () => ({ x: (r() - 0.5) * 6.4, z: (r() - 0.62) * 4.6, s: r(), v: 0.6 + r() * 0.8, k: 0.075 + r() * 0.085, a: r() * 6.28, b: r() * 6.28 }))
    const cols = ['#7a1450', '#a81f69', '#cf4f86', '#eda3bf', '#5c0d3c'].map((c) => new THREE.Color(c))
    seeds.forEach((_, i) => petals.setColorAt(i, cols[Math.floor(r() * cols.length)])); petals.frustumCulled = false; petals.castShadow = true
    // garden around the hand
    const grove = new THREE.Group()
    for (const [x, y, z, s, an] of [[-2.9, -2.4, -3.4, 1.35, 0.4], [2.7, -2.7, -3.9, 1.45, 2], [-0.4, -3.2, -6, 1.8, 4]].slice(0, q.tier === 'high' ? 3 : 1)) { const b = buildShrub(growPlant(41, q.leaves * 0.7), { young: '#6d8a3e', old: '#23391c' }); b.g.position.set(x, y, z); b.g.scale.setScalar(s); b.g.rotation.y = an; b.g.traverse((o) => { o.castShadow = false }); grove.add(b.g) }
    const field = heightfield(a.geo, anatomy.plane)
    return { g, mesh, u, bs, rings, petals, seeds, grove, field }
  }, [a, q])
  const o = useMemo(() => new THREE.Object3D(), [])
  const v = useMemo(() => new THREE.Vector2(), [])

  useFrame(() => {
    if (!it || !a) return
    const t = story.t, on = story.inStory && t > 3.9
    root.current.visible = on
    if (!on) return
    const p = drawAt(t), u = it.u
    u.uProgress.value = p
    u.uDry.value = ramp(4.86, 5.08, t); u.uStain.value = ramp(4.98, 5.24, t)
    const grace = ramp(5.0, 5.4, t)
    it.mesh.morphTargetInfluences![0] = grace
    const lift = leadPoint(a.maps.lead, p, v)
    live.tip.set(v.x * 0.1, v.y * 0.1, it.field(v.x * 0.1, v.y * 0.1) + lift).applyEuler(HAND_TILT).add(SETS.hand)
    live.tipNormal.set(0, 0, 1).applyEuler(HAND_TILT); live.tipReady = true
    it.bs.forEach((b) => { const k = ramp(5.1 + b.order * 0.012, 5.26 + b.order * 0.012, t); b.g.visible = k > 0.002; b.g.position.y = b.y - (1 - k) * (1.75 + b.order * 0.05); b.g.rotation.y = b.order * 0.7 + (1 - k) * 2.5 })
    it.rings.forEach((r, i) => { const k = ramp(5.28 + i * 0.04, 5.38 + i * 0.04, t); r.visible = k > 0.01; r.scale.setScalar(mix(1.5, 1, k)) })
    const amt = ramp(5.08, 5.36, t)
    it.petals.visible = amt > 0.01
    if (it.petals.visible) {
      it.seeds.forEach((s, i) => {
        const y = 2.7 - ((s.s + time.value * 0.028 * s.v + t * 0.35) % 1) * 5
        o.position.set(s.x + Math.sin(time.value * 0.5 * s.v + s.a) * 0.22, y, s.z)
        o.rotation.set(s.a + time.value * 0.5 * s.v, s.b + time.value * 0.32, s.a * 2 + Math.sin(time.value * 0.6 + s.b) * 0.6)
        // keep a clear pocket around the hand itself
        const near = clamp((Math.hypot(o.position.x, s.z * 1.2) - 0.8) / 0.35)
        const lens = s.z > 0.2 ? clamp((Math.abs(o.position.x) - 0.75) / 0.4) : 1
        o.scale.setScalar(lens * s.k * clamp(amt * 1.6 - s.s * 0.6) * near)
        o.updateMatrix(); it.petals.setMatrixAt(i, o.matrix)
      })
      it.petals.instanceMatrix.needsUpdate = true
    }
    void lin
  }, -2)
  if (!it) return <group ref={root} />
  return <group ref={root} position={SETS.hand}><primitive object={it.g} /><primitive object={it.petals} /><primitive object={it.grove} /></group>
}
