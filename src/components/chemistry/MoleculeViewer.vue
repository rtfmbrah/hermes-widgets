<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, shallowRef, watch } from 'vue'
import * as THREE from 'three'
import ThreeScene from '@/components/three/ThreeScene.vue'
import SceneHint from '@/components/three/SceneHint.vue'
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
  showTooltip?: boolean
  showVdw?: boolean
  hint?: string
  label?: string
}>(), {
  mode: 'ball-stick',
  height: 260,
  autoRotate: false,
  showHint: true,
  showTooltip: true,
  showVdw: false,
  hint: 'Drag to rotate · Scroll to zoom',
  label: 'Molecule viewer',
})

const emit = defineEmits<{
  select: [atom: Atom | null]
  hover: [atom: Atom | null]
}>()

const api = shallowRef<ThreeApi | null>(null)
const hoveredId = ref<string | null>(null)
const selectedId = ref<string | null>(null)
const viewportEl = ref<HTMLDivElement | null>(null)
const hoverPos = ref({ x: 0, y: 0 })
const hoverBounds = ref({ width: 0, height: 0 })
const tooltipEl = ref<HTMLDivElement | null>(null)
const tooltipSize = ref({ width: 0, height: 0 })

let group: THREE.Group | null = null
let vdwShell: THREE.Mesh | null = null
let vdwOutline: THREE.Line | null = null
let frameCleanup: (() => void) | null = null
let atomMeshes: THREE.Mesh[] = []
let boundsRadius = 1
let localAtoms: Array<{ offset: THREE.Vector3, radius: number, shellRadius: number, atom: Atom }> = []
let accent = '#5b7cfa'
let resizeObserver: ResizeObserver | null = null
let userMoved = false
let pointerDown: { x: number, y: number } | null = null

const raycaster = new THREE.Raycaster()
const pointer = new THREE.Vector2()
const up = new THREE.Vector3(0, 1, 0)
const fitDirection = new THREE.Vector3(0.55, 0.45, 1).normalize()

const hoveredAtom = computed(() => {
  const id = hoveredId.value
  if (!id) return null
  return props.molecule.atoms.find(atom => atom.id === id) ?? null
})

const hoveredInfo = computed(() => {
  const atom = hoveredAtom.value
  return atom ? getElement(atom.element) : null
})

const hoverSubline = computed(() => {
  const atom = hoveredAtom.value
  const info = hoveredInfo.value
  if (!atom || !info) return ''
  const bonds = props.molecule.bonds.filter(bond => bond.a === atom.id || bond.b === atom.id).length
  return `${info.symbol} · ${bonds} ${bonds === 1 ? 'bond' : 'bonds'}`
})

const chargeLabel = computed(() => {
  const charge = hoveredAtom.value?.charge
  if (!charge) return ''
  return charge > 0 ? `+${charge}` : `${charge}`
})

const hoverStats = computed(() => {
  const atom = hoveredAtom.value
  const info = hoveredInfo.value
  if (!atom || !info) return null
  const hasAtomic = info.atomicNumber > 0
  const charge = atom.charge ?? 0
  return {
    mass: hasAtomic ? `${Number(info.atomicMass.toFixed(3))} u` : '—',
    protons: hasAtomic ? String(info.atomicNumber) : '—',
    neutrons: hasAtomic ? String(Math.round(info.atomicMass) - info.atomicNumber) : '—',
    electrons: hasAtomic ? String(info.atomicNumber - charge) : '—',
    electronegativity: info.electronegativity !== undefined ? info.electronegativity.toFixed(2) : '—',
    vdwRadius: `${info.spaceRadius.toFixed(2)} Å`,
  }
})

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), Math.max(min, max))
}

const tooltipStyle = computed(() => {
  if (!hoveredAtom.value) return {}
  const { x, y } = hoverPos.value
  const { width, height } = hoverBounds.value
  const w = tooltipSize.value.width || 210
  const h = tooltipSize.value.height || 120
  const gap = 12
  const pad = 8
  const centeredLeft = x - w / 2
  const sideTop = y - h / 2
  const fits = (left: number, top: number) =>
    left >= pad && left + w <= width - pad && top >= pad && top + h <= height - pad
  let left = x + gap
  let top = sideTop
  if (fits(x + gap, sideTop)) {
    left = x + gap
  } else if (fits(x - gap - w, sideTop)) {
    left = x - gap - w
  } else if (fits(centeredLeft, y + gap)) {
    left = centeredLeft
    top = y + gap
  } else if (fits(centeredLeft, y - gap - h)) {
    left = centeredLeft
    top = y - gap - h
  } else {
    left = clamp(x + gap, pad, width - pad - w)
    top = clamp(sideTop, pad, height - pad - h)
  }
  return {
    left: `${Math.round(left)}px`,
    top: `${Math.round(top)}px`,
  }
})

watch(hoveredAtom, async (atom) => {
  if (!atom) {
    tooltipSize.value = { width: 0, height: 0 }
    return
  }
  await nextTick()
  if (tooltipEl.value) {
    tooltipSize.value = {
      width: tooltipEl.value.offsetWidth,
      height: tooltipEl.value.offsetHeight,
    }
  }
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
  vdwShell = null
  vdwOutline = null
  atomMeshes = []
  localAtoms = []
  if (hoveredId.value) {
    hoveredId.value = null
    emit('hover', null)
  }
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
  refreshVdw()
}

function refreshVdw() {
  if (!vdwShell || !vdwOutline) return
  const id = hoveredId.value
  const item = props.showVdw && props.mode === 'ball-stick' && id
    ? localAtoms.find(entry => entry.atom.id === id)
    : undefined
  if (!item) {
    vdwShell.visible = false
    vdwOutline.visible = false
    return
  }
  const position = new THREE.Vector3(...item.atom.position)
  const color = item.atom.color ?? getElement(item.atom.element).color
  const shellMaterial = vdwShell.material as THREE.MeshBasicMaterial
  shellMaterial.color.set(color)
  shellMaterial.opacity = 0.065
  vdwShell.position.copy(position)
  vdwShell.scale.setScalar(item.shellRadius)
  vdwShell.visible = true
  vdwOutline.visible = true
  updateVdwOutline()
}

function updateVdwOutline() {
  const current = api.value
  if (!vdwShell || !vdwOutline || !current) return
  const camera = current.camera
  const parent = vdwOutline.parent
  if (!parent) return
  const worldCenter = vdwShell.getWorldPosition(new THREE.Vector3())
  const worldScale = vdwShell.getWorldScale(new THREE.Vector3())
  const radius = Math.abs(worldScale.x)
  const toCamera = camera.getWorldPosition(new THREE.Vector3()).sub(worldCenter)
  const distance = toCamera.length()
  if (distance <= radius * 1.02) {
    vdwOutline.visible = false
    return
  }
  const directionToCamera = toCamera.normalize()
  const silhouetteCenter = worldCenter.clone().addScaledVector(directionToCamera, (radius * radius) / distance)
  const silhouetteRadius = radius * Math.sqrt(Math.max(0, 1 - (radius * radius) / (distance * distance)))
  const worldQuaternion = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), directionToCamera)
  const parentQuaternion = parent.getWorldQuaternion(new THREE.Quaternion())
  vdwOutline.position.copy(parent.worldToLocal(silhouetteCenter.clone()))
  vdwOutline.quaternion.copy(parentQuaternion.invert().multiply(worldQuaternion))
  vdwOutline.scale.setScalar(silhouetteRadius)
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
    const shellRadius = item.atom.radius !== undefined
      ? item.atom.radius * (item.element.spaceRadius / item.element.ballRadius)
      : item.element.spaceRadius
    boundsRadius = Math.max(boundsRadius, offset.length() + Math.max(item.radius, shellRadius))
    localAtoms.push({ offset, radius: item.radius, shellRadius, atom: item.atom })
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

  if (props.mode === 'ball-stick') {
    vdwShell = new THREE.Mesh(
      new THREE.SphereGeometry(1, 32, 24),
      new THREE.MeshBasicMaterial({
        color: '#ffffff',
        transparent: true,
        opacity: 0.065,
        depthWrite: false,
      }),
    )
    vdwShell.visible = false
    vdwShell.renderOrder = 2
    nextGroup.add(vdwShell)

    const outlinePoints: THREE.Vector3[] = []
    const outlineSegments = 80
    for (let i = 0; i <= outlineSegments; i += 1) {
      const angle = (i / outlineSegments) * Math.PI * 2
      outlinePoints.push(new THREE.Vector3(Math.cos(angle), Math.sin(angle), 0))
    }
    const outlineGeometry = new THREE.BufferGeometry().setFromPoints(outlinePoints)
    const outlineColor = resolveCssColor(current.element, '--h-fg', '#1c1d21')
    vdwOutline = new THREE.Line(
      outlineGeometry,
      new THREE.LineDashedMaterial({
        color: outlineColor,
        transparent: true,
        opacity: 0.72,
        dashSize: 0.22,
        gapSize: 0.14,
        depthTest: false,
      }),
    )
    vdwOutline.computeLineDistances()
    vdwOutline.visible = false
    vdwOutline.renderOrder = 3
    nextGroup.add(vdwOutline)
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
    const atom = id ? props.molecule.atoms.find(item => item.id === id) ?? null : null
    emit('hover', atom)
  }
  if (id) {
    const rect = viewportEl.value?.getBoundingClientRect()
    if (rect && rect.width && rect.height) {
      hoverBounds.value = { width: rect.width, height: rect.height }
      hoverPos.value = {
        x: Math.min(Math.max(event.clientX - rect.left, 0), rect.width),
        y: Math.min(Math.max(event.clientY - rect.top, 0), rect.height),
      }
    }
  }
  const canvas = api.value?.renderer.domElement
  if (canvas) canvas.style.cursor = id ? 'pointer' : ''
}

function onPointerDown(event: PointerEvent) {
  pointerDown = { x: event.clientX, y: event.clientY }
  if (hoveredId.value) {
    hoveredId.value = null
    refreshStyles()
    emit('hover', null)
  }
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
    emit('hover', null)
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

  frameCleanup = ready.onFrame(() => {
    if (vdwOutline?.visible) updateVdwOutline()
  })

  build(true)
}

watch(() => props.molecule, () => {
  userMoved = false
  build(true)
})

watch(() => props.mode, () => {
  build(false)
})

watch(() => props.showVdw, () => {
  refreshVdw()
})

onBeforeUnmount(() => {
  resizeObserver?.disconnect()
  resizeObserver = null
  frameCleanup?.()
  frameCleanup = null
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
  <div ref="viewportEl" class="relative" role="img" :aria-label="label">
    <ThreeScene
      :height="height"
      :auto-rotate="autoRotate"
      :camera-position="[0, 0, 6]"
      :fov="42"
      controls="orbit"
      @ready="onReady"
    >
      <template v-if="showHint" #overlay>
        <SceneHint :text="hint" />
      </template>
    </ThreeScene>

    <div
      v-if="showTooltip && hoveredAtom && hoveredInfo && hoverStats"
      ref="tooltipEl"
      class="pointer-events-none absolute top-0 left-0 z-10 w-max min-w-[190px] max-w-[240px] rounded-md border border-border bg-card/95 px-2.5 py-1.5 text-left backdrop-blur-[2px]"
      :style="tooltipStyle"
      aria-hidden="true"
    >
      <slot name="atom-card" :atom="hoveredAtom" :element="hoveredInfo" :stats="hoverStats">
        <div class="flex items-center gap-2">
          <span
            class="size-2.5 shrink-0 rounded-full"
            :style="{ backgroundColor: hoveredAtom.color ?? hoveredInfo.color }"
          />
          <span class="text-[11.5px] font-medium text-foreground">{{ hoveredInfo.name }}</span>
          <span class="ml-auto flex items-center gap-1.5">
            <span
              v-if="hoveredAtom.charge"
              class="rounded border border-border px-1 font-mono text-[10px] leading-4 text-muted-foreground"
            >
              {{ chargeLabel }}
            </span>
            <span class="font-mono text-[10.5px] text-muted-foreground">{{ hoveredAtom.label ?? hoveredAtom.id }}</span>
          </span>
        </div>
        <div class="mt-0.5 text-[10.5px] text-muted-foreground">
          {{ hoverSubline }}
        </div>
        <div class="mt-2 grid grid-cols-2 gap-x-4 gap-y-2 border-t border-border pt-2">
          <div>
            <div class="text-[9.5px] text-muted-foreground">
              Mass
            </div>
            <div class="font-mono text-[11px] tabular-nums text-foreground">
              {{ hoverStats.mass }}
            </div>
          </div>
          <div>
            <div class="text-[9.5px] text-muted-foreground">
              Protons
            </div>
            <div class="font-mono text-[11px] tabular-nums text-foreground">
              {{ hoverStats.protons }}
            </div>
          </div>
          <div>
            <div class="text-[9.5px] text-muted-foreground">
              Neutrons
            </div>
            <div class="font-mono text-[11px] tabular-nums text-foreground">
              {{ hoverStats.neutrons }}
            </div>
          </div>
          <div>
            <div class="text-[9.5px] text-muted-foreground">
              Electrons
            </div>
            <div class="font-mono text-[11px] tabular-nums text-foreground">
              {{ hoverStats.electrons }}
            </div>
          </div>
        </div>
        <div class="mt-2 flex items-center justify-between gap-4 border-t border-border pt-1.5 text-[10px] text-muted-foreground tabular-nums">
          <span>Electronegativity {{ hoverStats.electronegativity }}</span>
          <span class="font-mono">vdW {{ hoverStats.vdwRadius }}</span>
        </div>
      </slot>
    </div>
  </div>
</template>
