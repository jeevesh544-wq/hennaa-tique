import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import type { Quality } from '../lib/device'
import { mix, ramp, story } from '../lib/story'
import { rng } from '../henna/pen'
import { leafInstances, leafMaterial, stemMaterial } from './foliage'
import { blossomGeometry, grassGeometry, growPlant, leafGeometry, type Plant } from './geometry'
import { surface } from './materials'
import { CUT, live } from './sets'

export function buildShrub(plant: Plant, o: { wind?: number; young?: string; old?: string } = {}) {
  const g = new THREE.Group()
  const leaf = leafMaterial(o), stem = stemMaterial(leaf.u.uGrow)
  g.add(leafInstances(leafGeometry(7, 4), leaf, plant.leaves))
  const s = new THREE.Mesh(plant.stems, stem.mat); s.castShadow = s.receiveShadow = true; s.customDepthMaterial = stem.depth; s.frustumCulled = false; g.add(s)
  const fm = new THREE.MeshStandardMaterial({ color: '#f6cbd9', roughness: 0.7, side: THREE.DoubleSide, emissive: '#6b3048', emissiveIntensity: 0.35 })
  const fl = new THREE.InstancedMesh(blossomGeometry(), fm, plant.blossoms.length)
  plant.blossoms.forEach((b, i) => fl.setMatrixAt(i, b.m)); fl.castShadow = true; fl.frustumCulled = false; g.add(fl)
  return { g, leaf, bloom: fl, plant }
}

export function Garden({ q }: { q: Quality }) {
  const root = useRef<THREE.Group>(null!)
  const it = useMemo(() => {
    const group = new THREE.Group()
    const hero = buildShrub(growPlant(7, q.leaves + 0.1))
    const seed = buildShrub(growPlant(23, q.leaves + 0.1)); seed.g.position.set(0, 0, -9)
    group.add(hero.g, seed.g)
    // surrounding shrubs share geometry with one material
    const bg = growPlant(41, q.leaves * 0.7), bgl = leafMaterial({ young: '#5d7836', old: '#1c3018', wind: 0.8 }), bgs = stemMaterial(bgl.u.uGrow)
    const lg = leafGeometry(4, 2)
    const spots: [number, number, number, number][] = [[-3.6, -3, 1.3, 0.4], [3.8, -2.4, 1.2, 2], [-3.3, -10.5, 1.35, 1], [3.6, -11.2, 1.4, 4], [0.6, -14, 1.5, 3], [-5.6, -7, 1.6, 5], [5.8, -6.6, 1.5, 0.7]]
    for (const [x, z, s, r] of q.tier === 'high' ? spots : spots.slice(0, 5)) {
      const l = leafInstances(lg, bgl, bg.leaves); l.castShadow = false
      const st = new THREE.Mesh(bg.stems, bgs.mat)
      for (const m of [l, st]) { m.position.set(x, 0, z); m.scale.setScalar(s); m.rotation.y = r; group.add(m) }
    }
    const ground = new THREE.Mesh(new THREE.CircleGeometry(24, 72, 0, Math.PI * 2), surface('soil', '#17120b', '#5c4a30', { scale: 1.1, bump: 2.6, rough: 0.96, extra: 'diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.07,.10,.03)*(.5+k),smoothstep(.42,.62,fbm(p*.9+9.)));' }))
    ground.geometry.rotateX(-Math.PI / 2); ground.position.z = -5; ground.receiveShadow = true; group.add(ground)
    const r = rng(3), n = Math.round(2600 * q.leaves)
    const grass = leafMaterial({ young: '#7f9444', old: '#2c4420', wind: 1.4, veins: false }), items: Plant['leaves'] = []
    const o = new THREE.Object3D()
    while (items.length < n) {
      const x = (r() - 0.5) * 13, z = 4 - r() * 18
      const clear = Math.min(Math.hypot(x, z), Math.hypot(x, z + 9))
      if (r() > Math.min(1, clear * 0.5) * (0.35 + 0.65 * Math.abs(Math.sin(x * 1.7) * Math.cos(z * 1.3)))) continue
      o.position.set(x, -0.01, z); o.rotation.set((r() - 0.5) * 0.5, r() * 6.28, (r() - 0.5) * 0.5); o.scale.setScalar(0.1 + r() * 0.24); o.updateMatrix()
      items.push({ m: o.matrix.clone(), birth: 0, phase: r() * 6.28, sel: 1 })
    }
    const gm = leafInstances(grassGeometry(), grass, items); gm.castShadow = false; group.add(gm)
    // leaf litter
    const litter = leafMaterial({ young: '#8d8a45', old: '#4d4a22', wind: 0 }), fallen: Plant['leaves'] = []
    for (let i = 0; i < 150 * q.leaves; i++) { const a = r() * 6.28, d = 0.25 + r() * 2.8; o.position.set(Math.cos(a) * d, 0.035, Math.sin(a) * d - (i % 2) * 9); o.rotation.set((r() - 0.5) * 0.5, r() * 6.28, (r() - 0.5) * 0.4); o.scale.setScalar(0.16 + r() * 0.14); o.updateMatrix(); fallen.push({ m: o.matrix.clone(), birth: 0, phase: r(), sel: 1 }) }
    group.add(leafInstances(leafGeometry(6, 2), litter, fallen))
    return { group, seed }
  }, [q])

  useFrame(({ camera }) => {
    const t = story.t, on = story.inStory && t < CUT.prep
    root.current.visible = on
    if (!on) return
    const u = it.seed.leaf.u
    u.uGrow.value = mix(0.015, 1.15, ramp(0.96, 1.56, t))
    u.uDetach.value = ramp(1.6, 2.1, t) * 1.7
    u.uTo.value.copy(camera.position).sub(it.seed.g.position)
    const b = ramp(1.45, 1.62, t)
    it.seed.bloom.visible = b > 0.01
    it.seed.bloom.scale.setScalar(1)
    ;(it.seed.bloom.material as THREE.MeshStandardMaterial).opacity = b
    ;(it.seed.bloom.material as THREE.MeshStandardMaterial).transparent = b < 1
    void live
  })
  return <group ref={root}><primitive object={it.group} /></group>
}
