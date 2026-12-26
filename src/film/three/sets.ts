import * as THREE from 'three'
/** World origins of each film set; mist hides the cuts between them. */
export const SETS = {
  garden: new THREE.Vector3(0, 0, 0),
  prep: new THREE.Vector3(60, 0, 0),
  hand: new THREE.Vector3(120, 0, 0),
  medallion: new THREE.Vector3(180, 0, 0),
}
/** Cuts, in story time. */
export const CUT = { prep: 2.04, hand: 3.97 }
export const HAND_TILT = new THREE.Euler(-0.16, 0.0, 0.1)
/** Shared live values written by one component and read by another in the same frame. */
export const live = {
  tip: new THREE.Vector3(), tipNormal: new THREE.Vector3(0, 0, 1), tipReady: false, focus: new THREE.Vector3(),
}
