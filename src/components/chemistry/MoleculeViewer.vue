<script setup lang="ts">
import { computed, onBeforeUnmount, ref, shallowRef, watch } from 'vue'
import * as THREE from 'three'
import ThreeScene from '@/components/three/ThreeScene.vue'
import type { ThreeApi } from '@/components/three/types'
import { resolveCssColor } from '@/lib/color'
import { getElement } from './elements'
import type { Atom, Molecule, MoleculeMode } from './types'

const props = withDefaults(defineProps<{
  molecule: Molecule
  mode?: MoleculeMode
  height?: number | string
  autoRotate?: boolean
  showHint?: boolean
  label?: string
}>(), {
  mode: 'ball-stick',
  height: 260,
  autoRotate: false,
  showHint: true,
  label: 'Molecule viewer',
})

const emit = defineEmits<{ select: [atom: Atom | null] }>()

const api = shallowRef<ThreeApi | null>(null)
const hoveredId = ref<string | null>(null)
const selectedId = ref<string | null>(null)

let group: THREE.Group | null = null
let atomMeshes: THREE.Mesh[] = []
let boundsRadius = 1
let localAtoms: Array<{ offset: THREE.Vector3, radius: number }> = []
let accent = '#5b7cfa'
let resizeObserver: ResizeObserver | null = null
let userMoved = false
let pointerDown: { x: number, y: number } | null = null

const raycaster = new THREE.Raycaster()
const pointer = new THREE.Vector2()
const up = new THREE.Vector3(0, 1, 0)
const fitDirection = new THREE.Vector3(0.55, 0.45, 1).normalize()

const activeAtom = computed(() => {
  const id = hoveredId.value ?? selectedId.value
  if (!id) return null
  return props.molecule.atoms.find(atom => atom.id === id) ?? null
})

const activeLabel = computed(() => {
  const atom = activeAtom.value
  if (!atom) return ''
  const info = getElement(atom.element)
  const base = `${atom.label ?? atom.id} · ${info.name}`
  if (!atom.charge) return base
  return `${base} (${atom.charge > 0 ? '+' : ''}${atom.charge})`
})

function atomRadius(atom: Atom): number {
  if (atom.radius !== undefined) return atom.radius
  const info = getElement(atom.element)
  return props.mode === 'space-filling' ? info.spaceRadius : info.ballRadius
}

function clearGroup() {
  if (group) {
    api.value?.scene.remove(group)
    group.traverse((node) => {
      const mesh = node as THREE.Mesh
      if (mesh.geometry) mesh.geometry.dispose()
      const material = mesh.material as THREE.Material | THREE.Material[] | undefined
      if (Array.isArray(material)) material.forEach(item => item.dispose())
      else material?.dispose()
    })
    group = null
  }
  atomMeshes = []
  localAtoms = []
  hoveredId.value = null
}

function refreshStyles() {
  const accentColor = new THREE.Color(accent)
  const hoverColor = new THREE.Color('#ffffff')
  for (const mesh of atomMeshes) {
    const id = mesh.userData.atomId as string
    const material = mesh.material as THREE.MeshStandardMaterial
    if (!material.emissive) continue
    if (id === selectedId.value) {
      material.emissive.copy(accentColor)
      material.emissiveIntensity = 0.45
    } else if (id === hoveredId.value) {
      material.emissive.copy(hoverColor)
      material.emissiveIntensity = 0.2
    } else {
      material.emissive.set('#000000')
      material.emissiveIntensity = 0
    }
  }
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
  const target = controls?.target ?? new THREE.Vector3()

  let direction: THREE.Vector3
  if (resetDirection) {
    direction = fitDirection.clone()
  } else {
    direction = camera.position.clone().sub(target)
    if (direction.lengthSq() < 1e-6) direction = fitDirection.clone()
    else direction.normalize()
  }

  const right = new THREE.Vector3().crossVectors(direction, up)
  if (right.lengthSq() < 1e-5) right.set(1, 0, 0)
  right.normalize()
  const viewUp = new THREE.Vector3().crossVectors(right, direction).normalize()
  let extentRight = 0
  let extentUp = 0
  let depth = 0
  for (const item of localAtoms) {
    extentRight = Math.max(extentRight, Math.abs(item.offset.dot(right)) + item.radius)
    extentUp = Math.max(extentUp, Math.abs(item.offset.dot(viewUp)) + item.radius)
    depth = Math.max(depth, Math.abs(item.offset.dot(direction)) + item.radius)
  }
  const distance = Math.max(2.2, Math.max(extentRight / tanH, extentUp / tanV) * 1.06 + depth * 0.5)

  camera.position.copy(target).addScaledVector(direction, distance)
  camera.near = Math.max(0.02, distance - boundsRadius * 3)
  camera.far = distance + boundsRadius * 5
  camera.updateProjectionMatrix()
  camera.lookAt(target)
  if (controls) {
    controls.minDistance = distance * 0.5
    controls.maxDistance = distance * 1.9
    controls.update()
  }
}

function build(resetDirection: boolean) {
  const current = api.value
  if (!current) return
  clearGroup()
  selectedId.value = null
  emit('select', null)

  const molecule = props.molecule
  const nextGroup = new THREE.Group()
  const byId = new Map(molecule.atoms.map(atom => [atom.id, atom]))
  const info = molecule.atoms.map((atom) => {
    const element = getElement(atom.element)
    return { atom, element, radius: atomRadius(atom) }
  })

  const box = new THREE.Box3()
  for (const item of info) {
    const position = new THREE.Vector3(...item.atom.position)
    box.expandByPoint(position.clone().addScalar(item.radius))
    box.expandByPoint(position.clone().addScalar(-item.radius))
  }
  const center = box.getCenter(new THREE.Vector3())
  nextGroup.position.copy(center).multiplyScalar(-1)

  boundsRadius = 1
  localAtoms = []
  for (const item of info) {
    const offset = new THREE.Vector3(...item.atom.position).sub(center)
    boundsRadius = Math.max(boundsRadius, offset.length() + item.radius)
    localAtoms.push({ offset, radius: item.radius })
  }

  accent = resolveCssColor(current.element, '--h-acc', '#5b7cfa')

  for (const item of info) {
    const material = new THREE.MeshStandardMaterial({
      color: item.atom.color ?? item.element.color,
      roughness: 0.34,
      metalness: 0.06,
    })
    const sphere = new THREE.Mesh(
      new THREE.SphereGeometry(item.radius, 28, 20),
      material,
    )
    sphere.position.set(...item.atom.position)
    sphere.userData.atomId = item.atom.id
    nextGroup.add(sphere)
    atomMeshes.push(sphere)
  }

  if (props.mode === 'ball-stick') {
    const bondNeutral = new THREE.Color('#5f6875')
    for (const bond of molecule.bonds) {
      const atomA = byId.get(bond.a)
      const atomB = byId.get(bond.b)
      if (!atomA || !atomB) continue
      const pointA = new THREE.Vector3(...atomA.position)
      const pointB = new THREE.Vector3(...atomB.position)
      const delta = pointB.clone().sub(pointA)
      const length = delta.length()
      if (length < 1e-4) continue
      const direction = delta.clone().normalize()
      const perpendicular = new THREE.Vector3().crossVectors(direction, fitDirection)
      if (perpendicular.lengthSq() < 1e-4) perpendicular.crossVectors(direction, up)
      if (perpendicular.lengthSq() < 1e-4) perpendicular.crossVectors(direction, new THREE.Vector3(1, 0, 0))
      perpendicular.normalize()

      const order = bond.order ?? 1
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
          nextGroup.add(mesh)
        }
      }
    }
  }

  group = nextGroup
  current.scene.add(group)
  refreshStyles()
  fitCamera(resetDirection)
}

function pickAtom(event: PointerEvent): string | null {
  const current = api.value
  if (!current || atomMeshes.length === 0) return null
  const canvas = current.renderer.domElement
  const rect = canvas.getBoundingClientRect()
  if (!rect.width || !rect.height) return null
  pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1
  pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1
  raycaster.setFromCamera(pointer, current.camera)
  const hit = raycaster.intersectObjects(atomMeshes, false)[0]
  return hit ? hit.object.userData.atomId as string : null
}

function onPointerMove(event: PointerEvent) {
  if (event.buttons !== 0) return
  const id = pickAtom(event)
  if (id !== hoveredId.value) {
    hoveredId.value = id
    refreshStyles()
  }
  const canvas = api.value?.renderer.domElement
  if (canvas) canvas.style.cursor = id ? 'pointer' : ''
}

function onPointerDown(event: PointerEvent) {
  pointerDown = { x: event.clientX, y: event.clientY }
}

function onPointerUp(event: PointerEvent) {
  const start = pointerDown
  pointerDown = null
  if (!start) return
  if (Math.hypot(event.clientX - start.x, event.clientY - start.y) > 4) return
  const id = pickAtom(event)
  selectedId.value = id
  const atom = id ? props.molecule.atoms.find(item => item.id === id) ?? null : null
  emit('select', atom)
  refreshStyles()
}

function onPointerLeave() {
  pointerDown = null
  if (hoveredId.value) {
    hoveredId.value = null
    refreshStyles()
  }
  const canvas = api.value?.renderer.domElement
  if (canvas) canvas.style.cursor = ''
}

function onControlStart() {
  userMoved = true
}

function onReady(ready: ThreeApi) {
  api.value = ready
  const canvas = ready.renderer.domElement
  canvas.addEventListener('pointermove', onPointerMove)
  canvas.addEventListener('pointerdown', onPointerDown)
  canvas.addEventListener('pointerup', onPointerUp)
  canvas.addEventListener('pointerleave', onPointerLeave)
  ready.controls?.addEventListener('start', onControlStart)

  resizeObserver = new ResizeObserver(() => {
    if (!userMoved) fitCamera(false)
  })
  resizeObserver.observe(ready.element)

  build(true)
}

watch(() => props.molecule, () => {
  userMoved = false
  build(true)
})

watch(() => props.mode, () => {
  build(false)
})

onBeforeUnmount(() => {
  resizeObserver?.disconnect()
  resizeObserver = null
  clearGroup()
  const current = api.value
  if (current) {
    const canvas = current.renderer.domElement
    canvas.removeEventListener('pointermove', onPointerMove)
    canvas.removeEventListener('pointerdown', onPointerDown)
    canvas.removeEventListener('pointerup', onPointerUp)
    canvas.removeEventListener('pointerleave', onPointerLeave)
    current.controls?.removeEventListener('start', onControlStart)
  }
  api.value = null
})
</script>

<template>
  <div role="img" :aria-label="label">
    <ThreeScene
      :height="height"
      :auto-rotate="autoRotate"
      :camera-position="[0, 0, 6]"
      :fov="42"
      controls="orbit"
      @ready="onReady"
    >
      <template #overlay>
        <div class="relative h-full">
          <span
            v-if="activeLabel"
            class="absolute top-0 left-0 rounded-md border border-border bg-card/90 px-1.5 py-0.5 font-mono text-[10.5px] leading-tight text-foreground"
          >
            {{ activeLabel }}
          </span>
          <span
            v-if="showHint"
            class="absolute right-0 bottom-0 rounded-md border border-border bg-card/90 px-1.5 py-0.5 text-[10.5px] leading-tight text-muted-foreground"
          >
            Drag · scroll · click atom
          </span>
        </div>
      </template>
    </ThreeScene>
  </div>
</template>
