import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { DepthOfField, EffectComposer, Bloom, Noise, ToneMapping, Vignette } from '@react-three/postprocessing'
import { BlendFunction, ToneMappingMode, type DepthOfFieldEffect } from 'postprocessing'
import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import type { Quality } from '../lib/device'
import { mix, ramp, story } from '../lib/story'
import { Atmosphere } from './Atmosphere'
import { Backdrop } from './Backdrop'
import { CameraRig } from './CameraRig'
import { Cone } from './Cone'
import { makeEnvironment } from './env'
import { Garden } from './Garden'
import { Hand } from './Hand'
import { Prep } from './Prep'
import { CUT, live } from './sets'

function Stage({ q }: { q: Quality }) {
  const { gl, scene } = useThree()
  useEffect(() => {
    const env = makeEnvironment(gl)
    scene.environment = env; scene.fog = new THREE.FogExp2('#3a1a2e', 0.05)
    return () => env.dispose()
  }, [gl, scene])
  useFrame(() => {
    const t = story.t, b = story.inBooking && !story.inStory
    ;(scene.fog as THREE.FogExp2 | null)!.density = b ? 0.02 : t < CUT.prep ? 0.062 : 0.05
    scene.environmentIntensity = b ? 0.35 : t < CUT.prep ? 0.5 : t < CUT.hand ? 0.55 : mix(0.62, 0.5, ramp(5, 5.5, t))
  }, -1)
  return <><CameraRig /><Backdrop /><Garden q={q} /><Atmosphere q={q} /></>
}

function Effects({ q }: { q: Quality }) {
  const dof = useRef<DepthOfFieldEffect>(null)
  useFrame(({ camera }) => {
    const e = dof.current
    if (!e) return
    const t = story.t, d = camera.position.distanceTo(live.focus)
    const m = e.cocMaterial
    m.worldFocusDistance = d
    const macro = ramp(4.06, 4.2, t) * (1 - ramp(4.34, 4.5, t))
    m.worldFocusRange = story.inBooking && !story.inStory ? 9 : t < CUT.prep ? d * 0.72 : t < CUT.hand ? d * 0.62 : mix(d * 0.55, d * 0.42, macro)
    e.bokehScale = story.inBooking && !story.inStory ? 0.5 : mix(3.6, 4.4, macro)
  })
  const common = [
    <Bloom key="b" mipmapBlur intensity={0.42} luminanceThreshold={0.86} luminanceSmoothing={0.3} />,
    <ToneMapping key="t" mode={ToneMappingMode.ACES_FILMIC} />,
    <Vignette key="v" offset={0.22} darkness={0.62} />,
  ]
  if (!q.dof) return <EffectComposer multisampling={q.msaa}>{common}</EffectComposer>
  return (
    <EffectComposer multisampling={q.msaa}>
      <DepthOfField ref={dof} focusDistance={0.02} focalLength={0.05} bokehScale={3.6} resolutionScale={0.5} />
      {[...common, <Noise key="n" premultiply blendFunction={BlendFunction.SOFT_LIGHT} opacity={0.35} />]}
    </EffectComposer>
  )
}

/** Drops resolution if a device cannot hold a comfortable frame rate. */
function Governor({ q }: { q: Quality }) {
  const { setDpr } = useThree()
  const s = useRef({ acc: 0, n: 0, dpr: q.dpr, warm: 0 })
  useFrame((_, dt) => {
    const g = s.current
    if (story.frozen || dt > 0.25 || (g.warm += dt) < 4) return
    g.acc += dt; g.n++
    if (g.n < 70) return
    const avg = g.acc / g.n; g.acc = g.n = 0
    if (avg > 1 / 38 && g.dpr > 0.75) { g.dpr = Math.max(0.75, g.dpr * 0.82); setDpr(g.dpr) }
  })
  return null
}

export default function World({ q, active, onReady }: { q: Quality; active: boolean; onReady: () => void }) {
  const [late, setLate] = useState(false)
  const first = useRef(false)
  return (
    <Canvas
      className="world" dpr={q.dpr} shadows frameloop={active ? 'always' : 'never'}
      gl={{ antialias: false, powerPreference: 'high-performance', stencil: false }}
      camera={{ fov: 32, near: 0.08, far: 120, position: [0, 1, 6] }}
      onCreated={({ gl }) => {
        gl.shadowMap.type = THREE.PCFShadowMap
        // hero first; the other film sets are built once the opening is on screen
        requestAnimationFrame(() => requestAnimationFrame(() => { if (!first.current) { first.current = true; onReady(); window.setTimeout(() => setLate(true), story.frozen ? 0 : 350) } }))
      }}
    >
      <Stage q={q} />
      {late && <><Prep q={q} /><Hand q={q} /><Cone q={q} /></>}
      <Effects q={q} />
      <Governor q={q} />
    </Canvas>
  )
}
