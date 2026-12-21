<script setup lang="ts">
import { onBeforeUnmount, shallowRef, watch } from 'vue'
import * as THREE from 'three'
import ThreeScene from '@/components/three/ThreeScene.vue'
import type { ThreeApi } from '@/components/three/types'

type SurfaceFn = (x: number, y: number) => number

const props = withDefaults(defineProps<{
  f: SurfaceFn
  xDomain?: [number, number]
  yDomain?: [number, number]
  resolution?: number
  heightScale?: number
  wireframe?: boolean
  height?: number
  cameraPosition?: [number, number, number]
  showHint?: boolean
}>(), {
  xDomain: () => [-3, 3],
  yDomain: () => [-3, 3],
  resolution: 40,
  heightScale: 1,
  wireframe: true,
  height: 230,
  cameraPosition: () => [6.0, 4.8, 7.2],
  showHint: true,
})

const api = shallowRef<ThreeApi | null>(null)
let surface: THREE.Mesh | null = null
let lines: THREE.LineSegments | null = null

function resolveCssColor(el: HTMLElement, variable: string, fallback: string): string {
  const raw = getComputedStyle(el).getPropertyValue(variable).trim() || fallback
  const ctx = document.createElement('canvas').getContext('2d')
  if (!ctx) return fallback
  ctx.fillStyle = '#000000'
  ctx.fillStyle = raw
  const normalized = ctx.fillStyle
  if (typeof normalized === 'string' && normalized !== '#000000') return normalized
  return raw.startsWith('#') ? raw : fallback
}

function clear() {
  const current = api.value
  if (surface) {
    current?.scene.remove(surface)
    surface.geometry.dispose()
    ;(surface.material as THREE.Material).dispose()
    surface = null
  }
  if (lines) {
    current?.scene.remove(lines)
    lines.geometry.dispose()
    ;(lines.material as THREE.Material).dispose()
    lines = null
  }
}

function build() {
  const current = api.value
  if (!current) return
  clear()

  const [x0, x1] = props.xDomain
  const [y0, y1] = props.yDomain
  const width = x1 - x0
  const depth = y1 - y0
  const seg = Math.max(8, Math.round(props.resolution))

  const geometry = new THREE.PlaneGeometry(width, depth, seg, seg)
  geometry.rotateX(-Math.PI / 2)

  const position = geometry.getAttribute('position') as THREE.BufferAttribute
  const count = position.count
  const values = new Float32Array(count)
  let zMin = Infinity
  let zMax = -Infinity

  for (let i = 0; i < count; i += 1) {
    const x = position.getX(i)
    const z = position.getZ(i)
    const mx = x0 + ((x + width / 2) / width) * width
    const my = y0 + ((z + depth / 2) / depth) * depth
    let value = props.f(mx, my)
    if (!Number.isFinite(value)) value = 0
    values[i] = value
    if (value < zMin) zMin = value
    if (value > zMax) zMax = value
  }

  const mid = (zMin + zMax) / 2
  const span = zMax - zMin || 1

  for (let i = 0; i < count; i += 1) {
    position.setY(i, (values[i] - mid) * props.heightScale)
  }
  position.needsUpdate = true
  geometry.computeVertexNormals()

  const low = new THREE.Color('#4a9bd8')
  const middle = new THREE.Color(resolveCssColor(current.element, '--h-acc', '#5b7cfa'))
  const high = new THREE.Color('#e0a43e')
  const colors = new Float32Array(count * 3)
  const tmp = new THREE.Color()
  for (let i = 0; i < count; i += 1) {
    const t = (values[i] - zMin) / span
    if (t < 0.5) tmp.lerpColors(low, middle, t * 2)
    else tmp.lerpColors(middle, high, (t - 0.5) * 2)
    colors[i * 3] = tmp.r
    colors[i * 3 + 1] = tmp.g
    colors[i * 3 + 2] = tmp.b
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3))

  const material = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.58,
    metalness: 0.12,
    side: THREE.DoubleSide,
  })

  surface = new THREE.Mesh(geometry, material)
  current.scene.add(surface)

  if (props.wireframe) {
    const wireColor = resolveCssColor(current.element, '--h-mut', '#8a94a6')
    lines = new THREE.LineSegments(
      new THREE.WireframeGeometry(geometry),
      new THREE.LineBasicMaterial({ color: wireColor, transparent: true, opacity: 0.22 }),
    )
    current.scene.add(lines)
  }
}

function onReady(ready: ThreeApi) {
  api.value = ready
  build()
}

watch(
  [
    () => props.f,
    () => props.xDomain,
    () => props.yDomain,
    () => props.resolution,
    () => props.heightScale,
    () => props.wireframe,
  ],
  build,
)

onBeforeUnmount(() => {
  clear()
  api.value = null
})
</script>

<template>
  <ThreeScene
    :height="height"
    :camera-position="cameraPosition"
    controls="orbit"
    @ready="onReady"
  >
    <template v-if="showHint" #overlay>
      <span class="rounded-md bg-card/80 px-1.5 py-0.5 text-[10.5px] text-muted-foreground backdrop-blur-[2px]">
        Drag to rotate · Scroll to zoom
      </span>
    </template>
  </ThreeScene>
</template>
