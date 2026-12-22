import * as THREE from 'three'

export function damping(dt: number, rate: number): number {
  return 1 - Math.exp(-dt * rate)
}

export function damp(current: number, target: number, dt: number, rate: number): number {
  return current + (target - current) * damping(dt, rate)
}

export interface RootScaleOptions {
  fallbackRadius: number
  fallbackAspect: number
  divisor: number
  min: number
  max: number
}

export function createRootScaling(
  camera: THREE.PerspectiveCamera,
  root: THREE.Object3D,
  options: RootScaleOptions,
): () => void {
  const initialRadius = camera.position.length() || options.fallbackRadius
  const halfFov = THREE.MathUtils.degToRad(camera.fov / 2)
  return () => {
    const visibleWidth = 2 * initialRadius * Math.tan(halfFov) * (camera.aspect || options.fallbackAspect)
    root.scale.setScalar(THREE.MathUtils.clamp(visibleWidth / options.divisor, options.min, options.max))
  }
}
