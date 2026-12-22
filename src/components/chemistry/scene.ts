import * as THREE from 'three'
import { getElement } from './elements'
import type { Atom } from './types'

const up = new THREE.Vector3(0, 1, 0)
const bondDirection = new THREE.Vector3(0.55, 0.45, 1).normalize()
const bondNeutral = new THREE.Color('#5f6875')

export function createAtomMaterial(atom: Atom, element = getElement(atom.element)): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color: atom.color ?? element.color,
    roughness: 0.34,
    metalness: 0.06,
  })
}

export interface AtomMeshOptions {
  radius: number
  position: THREE.Vector3
  widthSegments?: number
  heightSegments?: number
  atomId?: string
}

export function makeAtomMesh(atom: Atom, options: AtomMeshOptions): THREE.Mesh {
  const element = getElement(atom.element)
  const mesh = new THREE.Mesh(
    new THREE.SphereGeometry(
      options.radius,
      options.widthSegments ?? 28,
      options.heightSegments ?? 20,
    ),
    createAtomMaterial(atom, element),
  )
  mesh.position.copy(options.position)
  if (options.atomId !== undefined) mesh.userData.atomId = options.atomId
  return mesh
}

export interface BondOptions {
  order?: 1 | 2 | 3
  anchor?: THREE.Vector3
}

export function buildBond(
  target: THREE.Group,
  atomA: Atom,
  atomB: Atom,
  options: BondOptions = {},
): void {
  const pointA = new THREE.Vector3(...atomA.position)
  const pointB = new THREE.Vector3(...atomB.position)
  if (options.anchor) {
    pointA.add(options.anchor)
    pointB.add(options.anchor)
  }
  const delta = pointB.clone().sub(pointA)
  const length = delta.length()
  if (length < 1e-4) return
  const direction = delta.clone().normalize()
  const perpendicular = new THREE.Vector3().crossVectors(direction, bondDirection)
  if (perpendicular.lengthSq() < 1e-4) perpendicular.crossVectors(direction, up)
  if (perpendicular.lengthSq() < 1e-4) perpendicular.crossVectors(direction, new THREE.Vector3(1, 0, 0))
  perpendicular.normalize()

  const order = options.order ?? 1
  const offsets = order === 1 ? [0] : order === 2 ? [-0.105, 0.105] : [-0.13, 0, 0.13]
  const radius = order === 1 ? 0.07 : order === 2 ? 0.05 : 0.044
  const colorA = new THREE.Color(atomA.color ?? getElement(atomA.element).color).lerp(bondNeutral, 0.45)
  const colorB = new THREE.Color(atomB.color ?? getElement(atomB.element).color).lerp(bondNeutral, 0.45)

  for (const offset of offsets) {
    const shift = perpendicular.clone().multiplyScalar(offset)
    const shiftedA = pointA.clone().add(shift)
    const shiftedB = pointB.clone().add(shift)
    const startMid = shiftedA.clone().addScaledVector(direction, length / 4)
    const endMid = shiftedB.clone().addScaledVector(direction, -length / 4)
    for (const [position, color] of [[startMid, colorA], [endMid, colorB]] as const) {
      const mesh = new THREE.Mesh(
        new THREE.CylinderGeometry(radius, radius, length / 2, 12, 1, false),
        new THREE.MeshStandardMaterial({ color, roughness: 0.46, metalness: 0.08 }),
      )
      mesh.position.copy(position)
      mesh.quaternion.setFromUnitVectors(up, direction)
      target.add(mesh)
    }
  }
}

function disposeMaterial(material: THREE.Material): void {
  const withMap = material as THREE.Material & { map?: THREE.Texture | null }
  withMap.map?.dispose()
  material.dispose()
}

export function disposeGroup(group: THREE.Group): void {
  group.traverse((node) => {
    const mesh = node as THREE.Mesh
    if (mesh.geometry) mesh.geometry.dispose()
    const material = mesh.material as THREE.Material | THREE.Material[] | undefined
    if (Array.isArray(material)) {
      for (const item of material) disposeMaterial(item)
    } else if (material) {
      disposeMaterial(material)
    }
  })
}
