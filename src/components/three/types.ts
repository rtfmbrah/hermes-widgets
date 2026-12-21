import type * as THREE from 'three'
import type { OrbitControls } from 'three/addons/controls/OrbitControls.js'

export interface ThreeFrameInfo {
  dt: number
  elapsed: number
}

export interface ThreeApi {
  scene: THREE.Scene
  camera: THREE.PerspectiveCamera
  renderer: THREE.WebGLRenderer
  controls: OrbitControls | null
  element: HTMLElement
  onFrame: (cb: (info: ThreeFrameInfo) => void) => () => void
  invalidate: () => void
  setAutoRotate: (on: boolean) => void
  dispose: () => void
}
