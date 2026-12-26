import * as THREE from 'three'

/** Small softbox studio inside a green clearing, rendered once to a PMREM. */
export function makeEnvironment(gl: THREE.WebGLRenderer) {
  const s = new THREE.Scene()
  const add = (c: string, k: number, p: [number, number, number], sc: [number, number]) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(...sc), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide }))
    m.position.set(...p); m.lookAt(0, 0, 0); s.add(m)
  }
  const dome = new THREE.Mesh(new THREE.SphereGeometry(20, 24, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide,
    vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'varying vec3 d;void main(){float y=normalize(d).y;vec3 c=mix(vec3(.085,.05,.07),vec3(.24,.16,.20),smoothstep(-.5,.1,y));c=mix(c,vec3(.95,.82,.80),smoothstep(.05,.95,y));gl_FragColor=vec4(c*.75,1.);}',
  }))
  s.add(dome)
  add('#ffe2b0', 9, [7, 8, 6], [5, 5])
  add('#fff3dc', 3.2, [-9, 5, 4], [3, 8])
  add('#ffbe78', 5, [-3, 3, -9], [7, 2.4])
  add('#f4c6d6', 1.6, [9, 0, -4], [3, 7])
  const p = new THREE.PMREMGenerator(gl)
  const t = p.fromScene(s, 0.03).texture
  p.dispose()
  return t
}
