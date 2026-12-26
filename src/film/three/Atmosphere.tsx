import { useFrame, useThree } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import type { Quality } from '../lib/device'
import { ramp, story } from '../lib/story'
import { rng } from '../henna/pen'
import { fogColor } from './Backdrop'
import { NOISE } from './glsl'
import { leafInstances, leafMaterial } from './foliage'
import { leafGeometry, type Plant } from './geometry'
import { sunDir, time } from './materials'
import { CUT } from './sets'

const bell = (c: number, a: number, b: number, t: number) => ramp(c - a, c - 0.012, t) * (1 - ramp(c + 0.012, c + b, t))
export const mistAt = (t: number) => Math.max(bell(CUT.prep, 0.16, 0.16, t), bell(CUT.hand, 0.13, 0.13, t))

/** Drifting pollen, light shafts, lens-close leaves and the mist that hides each cut. */
export function Atmosphere({ q }: { q: Quality }) {
  const { camera, gl } = useThree()
  const rig = useRef<THREE.Group>(null!)
  const it = useMemo(() => {
    const r = rng(77)
    const n = q.tier === 'high' ? 420 : 180
    const g = new THREE.BufferGeometry(), p = new Float32Array(n * 3), s = new Float32Array(n)
    for (let i = 0; i < n; i++) { p.set([r() * 8, r() * 6, r() * 8], i * 3); s[i] = r() }
    g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aS', new THREE.BufferAttribute(s, 1))
    const dust = new THREE.Points(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { uTime: time, uCam: { value: new THREE.Vector3() }, uPx: { value: 1 }, uSun: sunDir, uGain: { value: 1 } },
      vertexShader: `attribute float aS; uniform float uTime,uPx; uniform vec3 uCam; varying float vA;
        void main(){ vec3 b=vec3(8.,6.,8.); vec3 p=position+vec3(sin(uTime*.2+aS*40.)*.3+uTime*.05,uTime*(.02+aS*.05)+sin(uTime*.3+aS*20.)*.12,cos(uTime*.17+aS*30.)*.3);
          p=mod(p-uCam,b)-b*.5+uCam; vec4 m=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*m;
          gl_PointSize=min(uPx*(5.+aS*16.)/max(.35,-m.z),uPx*22.); vA=(.25+.75*aS)*smoothstep(4.,2.,-m.z)*smoothstep(.2,.9,-m.z)*(.55+.45*sin(uTime*(.6+aS)+aS*50.)); }`,
      fragmentShader: `varying float vA; uniform float uGain; void main(){ float d=length(gl_PointCoord-.5)*2.; float a=smoothstep(1.,.0,d); gl_FragColor=vec4(vec3(1.,.78,.76)*a*a*vA*.62*uGain,1.); }`,
    }))
    dust.frustumCulled = false
    // shafts of light
    const shaftMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      uniforms: { uTime: time, uGain: { value: 1 } },
      vertexShader: 'varying vec2 u;varying vec3 w;void main(){u=uv;w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',
      fragmentShader: `varying vec2 u;varying vec3 w;uniform float uTime,uGain;${NOISE}
        void main(){ float n=smoothstep(.35,.8,vnoise(vec3(u.x*9.,uTime*.06,w.z)))*.7+smoothstep(.4,.8,vnoise(vec3(u.x*23.,uTime*.09,3.)))*.3;
          float e=smoothstep(0.,.3,u.x)*smoothstep(1.,.7,u.x)*smoothstep(0.,.45,u.y)*smoothstep(1.,.75,u.y);
          gl_FragColor=vec4(vec3(1.,.74,.70)*n*e*.17*uGain,1.);}`,
    })
    const shafts = new THREE.Group()
    for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 8), shaftMat); m.position.set(-1.6 + i * 1.5, 2.3, -1.2 - i * 0.8); m.rotation.set(0, 0.25 * (i - 1.5), -0.52); shafts.add(m) }
    // leaves that pass the lens
    const lm = leafMaterial({ wind: 0.4 }); lm.mat.transparent = true
    const N = q.tier === 'high' ? 54 : 30
    const items: Plant['leaves'] = Array.from({ length: N }, () => ({ m: new THREE.Matrix4(), birth: 0, phase: r() * 6.28, sel: 1 }))
    const leaves = leafInstances(leafGeometry(10, 4), lm, items); leaves.castShadow = false; leaves.renderOrder = 1001
    const seeds = items.map(() => [r(), r(), r(), r()])
    const mist = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
      transparent: true, depthTest: false, depthWrite: false,
      uniforms: { uA: { value: 0 }, uC: { value: fogColor }, uTime: time, uAspect: { value: 1 }, uSunC: { value: new THREE.Color('#f3b3c4') } },
      vertexShader: 'varying vec2 u;void main(){u=position.xy;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: `varying vec2 u;uniform float uA,uTime,uAspect;uniform vec3 uC,uSunC;${NOISE}
        void main(){ vec2 p=u*vec2(uAspect,1.); float n=fbm(vec3(p*1.6+uTime*.05,uTime*.08+uA*1.5)); float a=smoothstep(0.,1.,uA*2.1-1.05+n*(1.-uA)*1.6); a=mix(a,1.,smoothstep(.93,1.,uA));
          vec3 c=uC*(.8+n*.9)+uSunC*.10*smoothstep(1.5,.0,length(p-vec2(.5,.7))); gl_FragColor=vec4(c,a);}`,
    }))
    mist.frustumCulled = false; mist.renderOrder = 999
    return { dust, shafts, shaftMat, leaves, lm, seeds, mist }
  }, [q])
  const o = useMemo(() => new THREE.Object3D(), [])

  useFrame(({ size }) => {
    const t = story.t, film = story.inStory
    const d = it.dust.material as THREE.ShaderMaterial
    d.uniforms.uCam.value.copy(camera.position); d.uniforms.uPx.value = gl.getPixelRatio() * size.height / 900
    d.uniforms.uGain.value = film ? 1 : 0.6
    it.shafts.visible = film && t < CUT.prep
    it.shafts.position.z = t > 0.8 ? -8.4 : 0; it.shaftMat.uniforms.uGain.value = 1 - 0.7 * ramp(0.6, 0.8, t) * (1 - ramp(0.95, 1.2, t))
    const m = film ? mistAt(t) : 0
    const mm = it.mist.material as THREE.ShaderMaterial
    it.mist.visible = m > 0.002; mm.uniforms.uA.value = m; mm.uniforms.uAspect.value = size.width / size.height
    // camera-space leaf stream: a few adrift in the hero, a rush at the first cut
    const calm = film ? 1 - ramp(0.35, 0.6, t) : 0
    const rush = film ? ramp(1.72, 1.98, t) * (1 - ramp(2.1, 2.3, t)) : 0
    it.leaves.visible = calm + rush > 0.01
    if (it.leaves.visible) {
      rig.current.position.copy(camera.position); rig.current.quaternion.copy(camera.quaternion)
      it.seeds.forEach(([a, b, c, e], i) => {
        const inCalm = i < 13
        const amt = Math.max(inCalm ? calm : 0, rush)
        const flow = ((rush > 0.01 ? (t - 1.7) * 2.2 : 0) + time.value * (0.018 + c * 0.02) + a) % 1
        const ang = b * 6.28 + flow * 2.4 * (e > 0.5 ? 1 : -1), rad = rush > 0.01 ? 0.35 + c * 1.5 + flow * 0.5 : 1.0 + c * 1.6
        const z = rush > 0.01 ? THREE.MathUtils.lerp(-7.5, -0.7, flow) : -2.6 - e * 3
        const x = inCalm && rush < 0.01 ? (((b + time.value * 0.008 * (0.5 + c)) % 1) - 0.5) * 7.5 : Math.cos(ang) * rad
        const y = inCalm && rush < 0.01 ? 2.4 - ((a + time.value * 0.014 * (0.6 + e)) % 1) * 4.8 : Math.sin(ang) * rad * 0.7
        o.position.set(x, y, z)
        o.rotation.set(a * 9 + time.value * 0.35 * (c + 0.3) + flow * 5, b * 9 + time.value * 0.3, e * 9 + flow * 3)
        o.scale.setScalar((0.26 + 0.2 * c) * amt * Math.min(1, flow * 8, (1 - flow) * 9))
        o.updateMatrix(); it.leaves.setMatrixAt(i, o.matrix)
      })
      it.leaves.instanceMatrix.needsUpdate = true
    }
  }, -1)
  return <><primitive object={it.dust} /><primitive object={it.shafts} /><primitive object={it.mist} /><group ref={rig}><primitive object={it.leaves} /></group></>
}
