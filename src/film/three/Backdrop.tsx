import { useFrame, useThree } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { mix, ramp, story } from '../lib/story'
import { NOISE } from './glsl'
import { sunDir, time } from './materials'

/** Out-of-focus grove that surrounds the camera; its light changes with the story. */
const LOOKS: [number, string, string, string, number][] = [
  // t, low, high, light, bokeh strength
  [0, '#1f0c1a', '#8a4a6c', '#ffcdc4', 1],
  [1, '#220d1c', '#7a4061', '#ffc8c0', 0.8],
  [2.15, '#1a0a15', '#5a2a47', '#ffc3c0', 0.55],
  [3.6, '#1f0b19', '#6b3154', '#ffbcc6', 0.7],
  [4.2, '#2b1021', '#a35c80', '#ffd3d6', 0.85],
  [5.0, '#320f24', '#a04c75', '#ffc6cc', 1],
  [5.3, '#360c26', '#a03c6d', '#ffb3c4', 1.35],
  [6, '#2f0a21', '#8c2f5e', '#ffa9bf', 1.4],
]
export const fogColor = new THREE.Color()

export const backdropMaterial = () => new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { uLow: { value: new THREE.Color() }, uHigh: { value: new THREE.Color() }, uGlow: { value: new THREE.Color() }, uBokeh: { value: 1 }, uTime: time, uSun: sunDir },
    vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position.z=gl_Position.w*.99999;}',
    fragmentShader: /* glsl */ `varying vec3 d; uniform vec3 uLow,uHigh,uGlow,uSun; uniform float uBokeh,uTime;
#define saturate(a) clamp(a,0.,1.)
${NOISE}
      vec3 discs(vec2 p,float s,float amt){ vec2 q=p*s,i=floor(q); vec3 c=vec3(0.);
        for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++){ vec2 g=i+vec2(x,y),h=hash22(g); float on=step(1.-amt,hash12(g+3.1));
          vec2 o=g+.5+(h-.5)*.7+vec2(sin(uTime*.12+h.x*6.),cos(uTime*.1+h.y*6.))*.1; float r=.2+.26*h.y,l=length(q-o);
          float e=smoothstep(r,r-.07,l)*(.55+.45*smoothstep(r*.55,r,l)); c+=e*on*(.35+.65*h.x)*(.7+.3*sin(uTime*.5+h.y*20.)); }
        return c; }
      void main(){ vec3 n=normalize(d); float y=n.y;
        float f=fbm(n*3.2+vec3(uTime*.01,0.,0.)), f2=fbm(n*7.5+4.);
        vec3 c=mix(uLow,uHigh,smoothstep(-.28,.55,y+(f-.5)*.55));
        c*=.55+.9*smoothstep(.28,.75,f*.7+f2*.35);
        float s=saturate(dot(n,normalize(uSun*vec3(1.,.7,-1.)))); c+=uGlow*(pow(s,4.)*.55+pow(s,26.)*.6);
        vec2 p=vec2(atan(n.x,-n.z),asin(clamp(y,-1.,1.)));
        float zone=smoothstep(-.12,.3,y+(f-.5)*.4);
        c+=uGlow*mix(uHigh*2.,vec3(1.),.4)*(discs(p,5.,.42)*.3+discs(p+7.,9.,.3)*.26)*zone*uBokeh;
        gl_FragColor=vec4(c,1.); }`,
  })

export function Backdrop() {
  const ref = useRef<THREE.Mesh>(null!)
  const { camera, scene } = useThree()
  const mat = useMemo(backdropMaterial, [])
  const a = useMemo(() => new THREE.Color(), [])
  useFrame(() => {
    ref.current.position.copy(camera.position)
    const t = story.inBooking && !story.inStory ? 6 : story.t
    let i = 0
    while (i < LOOKS.length - 2 && t > LOOKS[i + 1][0]) i++
    const [A, B] = [LOOKS[i], LOOKS[i + 1]], k = ramp(A[0], B[0], t), u = mat.uniforms
    u.uLow.value.set(A[1]).lerp(a.set(B[1]), k); u.uHigh.value.set(A[2]).lerp(a.set(B[2]), k); u.uGlow.value.set(A[3]).lerp(a.set(B[3]), k)
    u.uBokeh.value = mix(A[4], B[4], k)
    fogColor.copy(u.uLow.value).lerp(u.uHigh.value, 0.3)
    if (scene.fog) (scene.fog as THREE.FogExp2).color.copy(fogColor)
  })
  return <mesh ref={ref} material={mat} renderOrder={-10} frustumCulled={false}><sphereGeometry args={[50, 40, 24]} /></mesh>
}
