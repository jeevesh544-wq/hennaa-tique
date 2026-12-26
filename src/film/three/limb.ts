import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
const base = '/film/'
const cache = new Map<string, Promise<THREE.BufferGeometry>>()

function floats(a: THREE.BufferAttribute | THREE.InterleavedBufferAttribute, n: number) {
  const out = new Float32Array(a.count * n)
  for (let i = 0; i < a.count; i++) for (let k = 0; k < n; k++) out[i * n + k] = a.getComponent(i, k)
  return out
}

async function loadModel(name: 'hand' | 'foot') {
  return loader.loadAsync(`${base}models/${name}.glb`)
}

/** Load a limb and undo the quantisation transform so geometry is in decimetres. */
export function loadLimb(name: 'hand' | 'foot') {
  if (!cache.has(name)) cache.set(name, loadModel(name).then((g) => {
    let mesh!: THREE.Mesh
    g.scene.updateMatrixWorld(true)
    g.scene.traverse((o) => { if ((o as THREE.Mesh).isMesh) mesh = o as THREE.Mesh })
    const s = mesh.geometry, m = mesh.matrixWorld
    const out = new THREE.BufferGeometry()
    out.setIndex(s.index)
    const pos = new THREE.BufferAttribute(floats(s.attributes.position, 3), 3).applyMatrix4(m)
    out.setAttribute('position', pos)
    out.setAttribute('normal', new THREE.BufferAttribute(floats(s.attributes.normal, 3), 3))
    out.setAttribute('uv', new THREE.BufferAttribute(floats(s.attributes.uv, 2), 2))
    out.setAttribute('aPlane', new THREE.BufferAttribute(floats(s.attributes.uv1, 2), 2))
    out.setAttribute('aBake', new THREE.BufferAttribute(floats(s.attributes.color, 2), 2))
    if (s.morphAttributes.position) {
      const linear = new THREE.Matrix4().extractRotation(m).scale(new THREE.Vector3().setFromMatrixScale(m))
      out.morphAttributes.position = [new THREE.BufferAttribute(floats(s.morphAttributes.position[0], 3), 3).applyMatrix4(linear)]
      out.morphAttributes.normal = [new THREE.BufferAttribute(floats(s.morphAttributes.normal![0], 3), 3)]
      out.morphTargetsRelative = true
    }
    out.computeBoundingSphere()
    return out
  }))
  return cache.get(name)!
}

export function loadSkin(name: 'hand' | 'foot') {
  return new THREE.TextureLoader().loadAsync(`${base}textures/${name}-skin.webp`).then((t) => {
    t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.anisotropy = 8
    return t
  })
}

/** Palm-side depth lookup so the cone tip can sit exactly on the skin. */
export function heightfield(g: THREE.BufferGeometry, plane: { x0: number; x1: number; y0: number; y1: number }) {
  const W = 160, H = Math.round((W * (plane.y1 - plane.y0)) / (plane.x1 - plane.x0))
  const z = new Float32Array(W * H).fill(-9)
  const p = g.attributes.position, idx = g.index!
  const X = (i: number) => ((p.getX(i) - plane.x0) / (plane.x1 - plane.x0)) * W
  const Y = (i: number) => ((p.getY(i) - plane.y0) / (plane.y1 - plane.y0)) * H
  for (let t = 0; t < idx.count; t += 3) {
    const [a, b, c] = [idx.getX(t), idx.getX(t + 1), idx.getX(t + 2)]
    const [ax, ay, bx, by, cx, cy] = [X(a), Y(a), X(b), Y(b), X(c), Y(c)]
    const d = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy)
    if (Math.abs(d) < 1e-9) continue
    for (let y = Math.max(0, Math.floor(Math.min(ay, by, cy))); y <= Math.min(H - 1, Math.ceil(Math.max(ay, by, cy))); y++)
      for (let x = Math.max(0, Math.floor(Math.min(ax, bx, cx))); x <= Math.min(W - 1, Math.ceil(Math.max(ax, bx, cx))); x++) {
        const u = ((by - cy) * (x - cx) + (cx - bx) * (y - cy)) / d, v = ((cy - ay) * (x - cx) + (ax - cx) * (y - cy)) / d
        if (u < -0.05 || v < -0.05 || u + v > 1.05) continue
        const k = u * p.getZ(a) + v * p.getZ(b) + (1 - u - v) * p.getZ(c)
        if (k > z[y * W + x]) z[y * W + x] = k
      }
  }
  return (x: number, y: number) => {
    const fx = ((x - plane.x0) / (plane.x1 - plane.x0)) * W, fy = ((y - plane.y0) / (plane.y1 - plane.y0)) * H
    const x0 = Math.max(0, Math.min(W - 2, Math.floor(fx))), y0 = Math.max(0, Math.min(H - 2, Math.floor(fy)))
    const s = (i: number, j: number) => z[j * W + i]
    const c = [s(x0, y0), s(x0 + 1, y0), s(x0, y0 + 1), s(x0 + 1, y0 + 1)]
    const lo = Math.max(...c)
    const [a, b, e, f] = c.map((v) => (v < -8 ? lo : v))
    const u = fx - x0, v = fy - y0
    return lo < -8 ? 0 : (a * (1 - u) + b * u) * (1 - v) + (e * (1 - u) + f * u) * v
  }
}
