<script setup lang="ts">
import { onBeforeUnmount, shallowRef, watch } from 'vue'
import * as THREE from 'three'
import ThreeScene from '@/components/three/ThreeScene.vue'
import SceneHint from '@/components/three/SceneHint.vue'
import type { ThreeApi, ThreeFrameInfo } from '@/components/three/types'
import { resolveCssColor } from '@/lib/color'
import { getElement } from './elements'
import type { Atom, ReactionElectronTransfer, ReactionSpec, ReactionStep } from './types'

const props = withDefaults(defineProps<{
  reaction: ReactionSpec
  step?: number
  height?: number | string
  showHint?: boolean
  hint?: string
  label?: string
  bare?: boolean
}>(), {
  step: 0,
  height: 250,
  showHint: true,
  hint: 'Drag to rotate · Scroll to zoom',
  label: 'Reaction viewer',
  bare: false,
})

const api = shallowRef<ThreeApi | null>(null)

let group: THREE.Group | null = null
let labelGroup: THREE.Group | null = null
let electronGroup: THREE.Group | null = null
let electronMaterial: THREE.MeshStandardMaterial | null = null
let electrons: THREE.Mesh[] = []
let curve: THREE.QuadraticBezierCurve3 | null = null
let frameCleanup: (() => void) | null = null
let resizeObserver: ResizeObserver | null = null
let userMoved = false
let labelColor = '#1c1d21'
let displayProgress = 0
let targetProgress = 0
let electronOpacity = 0
let targetOpacity = 0

const up = new THREE.Vector3(0, 1, 0)

function clampStep(index: number): number {
  return Math.min(Math.max(index, 0), Math.max(0, props.reaction.steps.length - 1))
}

function currentStep(): ReactionStep {
  return props.reaction.steps[clampStep(props.step)] ?? props.reaction.steps[0]!
}

function electronSpec(): ReactionElectronTransfer | null {
  return props.reaction.steps.map(step => step.electrons).find(Boolean) ?? null
}

function clearLabels() {
  if (!labelGroup) return
  for (const child of [...labelGroup.children]) {
    labelGroup.remove(child)
    const sprite = child as THREE.Sprite
    const material = sprite.material as THREE.SpriteMaterial
    material.map?.dispose()
    material.dispose()
  }
}

function clearGroup() {
  if (group) {
    api.value?.scene.remove(group)
    group.traverse((node) => {
      const mesh = node as THREE.Mesh
      if (mesh.geometry) mesh.geometry.dispose()
      const material = mesh.material as THREE.Material | THREE.Material[] | undefined
      if (Array.isArray(material)) {
        material.forEach((item) => {
          const simple = item as THREE.Material & { map?: THREE.Texture | null }
          simple.map?.dispose()
          item.dispose()
        })
      } else {
        const simple = material as (THREE.Material & { map?: THREE.Texture | null }) | undefined
        simple?.map?.dispose()
        material?.dispose()
      }
    })
    group = null
  }
  labelGroup = null
  electronGroup = null
  electronMaterial = null
  electrons = []
  curve = null
}

function makeLabelSprite(text: string): THREE.Sprite {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 192
  const ctx = canvas.getContext('2d')!
  ctx.clearRect(0, 0, canvas.width, canvas.height)
  ctx.fillStyle = labelColor
  ctx.font = '600 76px ui-sans-serif, system-ui, -apple-system, sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(text, canvas.width / 2, canvas.height / 2 + 2)

  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.minFilter = THREE.LinearFilter
  const material = new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    depthTest: false,
    depthWrite: false,
  })
  const sprite = new THREE.Sprite(material)
  sprite.scale.set(1.15, 0.43, 1)
  sprite.renderOrder = 5
  return sprite
}

function refreshLabels(step: ReactionStep) {
  if (!labelGroup) return
  clearLabels()
  for (const species of props.reaction.species) {
    const state = step.states[species.id]
    const text = state?.label ?? species.molecule.formula
    const sprite = makeLabelSprite(text)
    sprite.position.set(
      species.position[0],
      species.position[1] + 0.7,
      species.position[2] + 0.2,
    )
    labelGroup.add(sprite)
  }
}

function buildBond(
  target: THREE.Group,
  atomA: Atom,
  atomB: Atom,
  anchor: THREE.Vector3,
  order: 1 | 2 | 3,
) {
  const pointA = new THREE.Vector3(...atomA.position).add(anchor)
  const pointB = new THREE.Vector3(...atomB.position).add(anchor)
  const delta = pointB.clone().sub(pointA)
  const length = delta.length()
  if (length < 1e-4) return
  const direction = delta.clone().normalize()
  const perpendicular = new THREE.Vector3().crossVectors(direction, new THREE.Vector3(0.55, 0.45, 1).normalize())
  if (perpendicular.lengthSq() < 1e-4) perpendicular.crossVectors(direction, up)
  perpendicular.normalize()
  const bondNeutral = new THREE.Color('#5f6875')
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

function buildElectronPath(current: ThreeApi, target: THREE.Group, transfer: ReactionElectronTransfer): THREE.QuadraticBezierCurve3 | null {
  const from = props.reaction.species.find(species => species.id === transfer.from)
  const to = props.reaction.species.find(species => species.id === transfer.to)
  if (!from || !to) return null
  const start = new THREE.Vector3(...from.position)
  const end = new THREE.Vector3(...to.position)
  const direction = end.clone().sub(start)
  if (direction.lengthSq() < 1e-4) return null
  direction.normalize()
  start.addScaledVector(direction, 0.78)
  end.addScaledVector(direction, -0.78)
  start.y += 0.12
  end.y += 0.12
  const mid = start.clone().add(end).multiplyScalar(0.5)
  const control = new THREE.Vector3(mid.x, mid.y + (transfer.arc ?? 1.8), 0)
  const electronCurve = new THREE.QuadraticBezierCurve3(start, control, end)

  const muted = new THREE.Color(resolveCssColor(current.element, '--h-mut', '#6b7280'))
  const accent = new THREE.Color(resolveCssColor(current.element, '--h-acc', '#5b7cfa'))
  const points = electronCurve.getPoints(64)
  const pathGeometry = new THREE.BufferGeometry().setFromPoints(points)
  const pathLine = new THREE.Line(
    pathGeometry,
    new THREE.LineDashedMaterial({
      color: muted,
      transparent: true,
      opacity: 0.55,
      dashSize: 0.14,
      gapSize: 0.11,
    }),
  )
  pathLine.computeLineDistances()
  pathLine.renderOrder = 1
  target.add(pathLine)

  const tipPosition = electronCurve.getPointAt(0.975)
  const tangent = electronCurve.getTangentAt(0.975).normalize()
  const arrow = new THREE.Mesh(
    new THREE.ConeGeometry(0.085, 0.22, 14),
    new THREE.MeshStandardMaterial({
      color: muted,
      roughness: 0.7,
      metalness: 0,
      transparent: true,
      opacity: 0.75,
    }),
  )
  arrow.position.copy(tipPosition)
  arrow.quaternion.setFromUnitVectors(up, tangent)
  arrow.renderOrder = 2
  target.add(arrow)

  const count = Math.max(1, transfer.count ?? 2)
  const electronGeometry = new THREE.SphereGeometry(0.088, 18, 14)
  electronMaterial = new THREE.MeshStandardMaterial({
    color: accent,
    emissive: accent,
    emissiveIntensity: 0.55,
    roughness: 0.35,
    metalness: 0,
    transparent: true,
    opacity: 0,
  })
  electronGroup = new THREE.Group()
  for (let i = 0; i < count; i += 1) {
    const mesh = new THREE.Mesh(electronGeometry, electronMaterial)
    mesh.renderOrder = 4
    electrons.push(mesh)
    electronGroup.add(mesh)
  }
  electronGroup.visible = false
  target.add(electronGroup)
  return electronCurve
}

function updateElectrons() {
  const activeCurve = curve
  if (!activeCurve || electrons.length === 0) return
  const count = electrons.length
  electrons.forEach((mesh, index) => {
    const spread = count > 1 ? (index - (count - 1) / 2) * 0.038 : 0
    const t = THREE.MathUtils.clamp(displayProgress + spread, 0, 1)
    const point = activeCurve.getPointAt(t)
    const lateral = count > 1 ? ((index % 2 === 0 ? 1 : -1) * 0.13) : 0
    mesh.position.copy(point)
    mesh.position.z += lateral
  })
}

function applyStep(animate: boolean) {
  const step = currentStep()
  const transfer = step.electrons ?? electronSpec()
  targetProgress = transfer?.progress ?? 0
  targetOpacity = transfer?.visible ? 1 : 0
  if (!animate) {
    displayProgress = targetProgress
    electronOpacity = targetOpacity
  }
  if (electronGroup) electronGroup.visible = animate ? electronGroup.visible : targetOpacity > 0.01
  if (electronMaterial) electronMaterial.opacity = animate ? electronMaterial.opacity : targetOpacity
  refreshLabels(step)
  updateElectrons()
}

function fitCamera(resetDirection: boolean) {
  const current = api.value
  if (!current) return
  const { camera, controls, element } = current
  const width = element.clientWidth || 1
  const height = element.clientHeight || 1
  camera.aspect = width / height
  const vFov = THREE.MathUtils.degToRad(camera.fov)
  const tanV = Math.tan(vFov / 2)
  const tanH = tanV * Math.max(camera.aspect, 0.4)
  const halfWidth = 2.85
  const halfHeight = 0.95
  const distance = THREE.MathUtils.clamp(
    Math.max(halfHeight / tanV, halfWidth / tanH) * 1.12,
    3.1,
    10,
  )
  const target = new THREE.Vector3(0, -0.34, 0)
  let direction: THREE.Vector3
  if (resetDirection) {
    direction = new THREE.Vector3(0.08, 0.16, 1).normalize()
  } else {
    direction = camera.position.clone().sub(controls?.target ?? new THREE.Vector3())
    if (direction.lengthSq() < 1e-6) direction = new THREE.Vector3(0.08, 0.16, 1).normalize()
    else direction.normalize()
  }
  camera.position.copy(target).addScaledVector(direction, distance)
  camera.near = 0.1
  camera.far = distance * 4
  camera.updateProjectionMatrix()
  camera.lookAt(target)
  if (controls) {
    controls.target.copy(target)
    controls.minDistance = distance * 0.55
    controls.maxDistance = distance * 1.8
    controls.update()
  }
}

function build(resetDirection: boolean) {
  const current = api.value
  if (!current) return
  clearGroup()
  labelColor = resolveCssColor(current.element, '--h-fg', '#1c1d21')
  const nextGroup = new THREE.Group()

  for (const species of props.reaction.species) {
    const anchor = new THREE.Vector3(...species.position)
    const atomsById = new Map(species.molecule.atoms.map(atom => [atom.id, atom]))
    for (const atom of species.molecule.atoms) {
      const info = getElement(atom.element)
      const radius = atom.radius ?? info.ballRadius
      const mesh = new THREE.Mesh(
        new THREE.SphereGeometry(radius, 32, 22),
        new THREE.MeshStandardMaterial({
          color: atom.color ?? info.color,
          roughness: 0.34,
          metalness: 0.06,
        }),
      )
      mesh.position.copy(new THREE.Vector3(...atom.position).add(anchor))
      nextGroup.add(mesh)
    }
    for (const bond of species.molecule.bonds) {
      const atomA = atomsById.get(bond.a)
      const atomB = atomsById.get(bond.b)
      if (!atomA || !atomB) continue
      buildBond(nextGroup, atomA, atomB, anchor, bond.order ?? 1)
    }
  }

  labelGroup = new THREE.Group()
  nextGroup.add(labelGroup)

  const transfer = electronSpec()
  curve = transfer ? buildElectronPath(current, nextGroup, transfer) : null

  group = nextGroup
  current.scene.add(group)
  applyStep(false)
  fitCamera(resetDirection)
}

function onFrame(info: ThreeFrameInfo) {
  if (electronGroup && curve) {
    const ease = 1 - Math.exp(-Math.min(info.dt, 0.05) * 7.5)
    displayProgress += (targetProgress - displayProgress) * ease
    electronOpacity += (targetOpacity - electronOpacity) * ease
    const visible = electronOpacity > 0.012
    electronGroup.visible = visible
    if (electronMaterial) electronMaterial.opacity = electronOpacity
    updateElectrons()
  }
}

function onControlStart() {
  userMoved = true
}

function onReady(ready: ThreeApi) {
  api.value = ready
  ready.controls?.addEventListener('start', onControlStart)
  frameCleanup = ready.onFrame(onFrame)
  resizeObserver = new ResizeObserver(() => {
    if (!userMoved) fitCamera(false)
  })
  resizeObserver.observe(ready.element)
  build(true)
}

watch(() => props.reaction, () => {
  userMoved = false
  build(true)
})

watch(() => props.step, () => {
  applyStep(true)
})

onBeforeUnmount(() => {
  resizeObserver?.disconnect()
  resizeObserver = null
  frameCleanup?.()
  frameCleanup = null
  const current = api.value
  current?.controls?.removeEventListener('start', onControlStart)
  clearGroup()
  api.value = null
})
</script>

<template>
  <div class="relative" :class="bare ? 'h-full w-full' : ''" role="img" :aria-label="label">
    <ThreeScene
      :height="height"
      :bare="bare"
      :camera-position="[0.55, 1.1, 6.8]"
      :fov="42"
      controls="orbit"
      @ready="onReady"
    >
      <template v-if="showHint" #overlay>
        <SceneHint :text="hint" />
      </template>
    </ThreeScene>
  </div>
</template>
