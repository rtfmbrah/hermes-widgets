<script setup lang="ts">
import { onBeforeUnmount, ref, shallowRef, watch } from 'vue'
import * as THREE from 'three'
import ThreeScene from '@/components/three/ThreeScene.vue'
import type { ThreeApi } from '@/components/three/types'
import { Slider } from '@/components/ui/slider'
import { Switch } from '@/components/ui/switch'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'

type Shape = 'knot' | 'box' | 'sphere'

const props = withDefaults(defineProps<{
  showControls?: boolean
  showHeader?: boolean
  initialShape?: Shape
  initialSpeed?: number
  initialWireframe?: boolean
  showHint?: boolean
  height?: number
}>(), {
  showControls: true,
  showHeader: true,
  initialShape: 'knot',
  initialSpeed: 1,
  initialWireframe: false,
  showHint: true,
  height: 230,
})

const shape = ref<Shape>(props.initialShape)
const speed = ref(props.initialSpeed)
const wireframe = ref(props.initialWireframe)
const api = shallowRef<ThreeApi | null>(null)

let mesh: THREE.Mesh | null = null
let stopFrame: (() => void) | null = null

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

function geometryFor(value: Shape): THREE.BufferGeometry {
  if (value === 'box') return new THREE.BoxGeometry(1.5, 1.5, 1.5)
  if (value === 'sphere') return new THREE.SphereGeometry(1.05, 48, 32)
  return new THREE.TorusKnotGeometry(0.85, 0.27, 180, 28)
}

function build() {
  const current = api.value
  if (!current) return
  if (mesh) {
    current.scene.remove(mesh)
    mesh.geometry.dispose()
    ;(mesh.material as THREE.Material).dispose()
  }
  const accent = resolveCssColor(current.element, '--h-acc', '#5b7cfa')
  const material = new THREE.MeshStandardMaterial({
    color: accent,
    metalness: 0.35,
    roughness: 0.3,
    wireframe: wireframe.value,
  })
  mesh = new THREE.Mesh(geometryFor(shape.value), material)
  current.scene.add(mesh)
}

function onReady(ready: ThreeApi) {
  api.value = ready
  build()
  stopFrame = ready.onFrame(({ dt }) => {
    if (mesh) mesh.rotation.y += dt * 0.4 * speed.value
  })
}

function setShape(value: unknown) {
  if (value === 'knot' || value === 'box' || value === 'sphere') shape.value = value
}

function setSpeed(values: number[] | undefined) {
  speed.value = values?.[0] ?? speed.value
}

function setWireframe(value: boolean) {
  wireframe.value = value
}

watch([shape, wireframe], build)

onBeforeUnmount(() => {
  stopFrame?.()
  stopFrame = null
})
</script>

<template>
  <div class="hw-scope @container p-4 pb-3">
    <h2 v-if="showHeader" class="text-[15px] font-semibold">
      3D View: Three.js Template
    </h2>
    <p v-if="showHeader" class="mt-0.5 text-xs text-muted-foreground">
      Renderer, camera, lights and limited orbit controls come from the template — scene and controls live in the widget.
    </p>

    <div class="mt-2.5">
      <ThreeScene
        :height="height"
        :camera-position="[2.6, 2.0, 3.8]"
        controls="orbit"
        :rotate-limit="0.55"
        :pitch-limit="0.3"
        :zoom-min="3.4"
        :zoom-max="6.8"
        @ready="onReady"
      >
        <template v-if="showHint" #overlay>
          <span class="rounded-md bg-card/80 px-1.5 py-0.5 text-[10.5px] text-muted-foreground backdrop-blur-[2px]">Drag to rotate · Scroll to zoom</span>
        </template>
      </ThreeScene>
    </div>

    <div v-if="showControls" class="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-2">
      <ToggleGroup
        type="single"
        :model-value="shape"
        variant="outline"
        size="sm"
        aria-label="Shape"
        @update:model-value="setShape"
      >
        <ToggleGroupItem value="knot">
          Torus knot
        </ToggleGroupItem>
        <ToggleGroupItem value="box">
          Cube
        </ToggleGroupItem>
        <ToggleGroupItem value="sphere">
          Sphere
        </ToggleGroupItem>
      </ToggleGroup>

      <div class="flex min-w-[150px] flex-1 items-center gap-2">
        <span class="text-[11px] text-muted-foreground">Speed</span>
        <Slider
          class="flex-1"
          :model-value="[speed]"
          :min="0"
          :max="3"
          :step="0.1"
          aria-label="Speed"
          @update:model-value="setSpeed"
        />
        <span class="w-6 text-right font-mono text-[11px] tabular-nums">{{ speed.toFixed(1) }}</span>
      </div>

      <label class="flex cursor-pointer items-center gap-2 text-[11px] text-muted-foreground">
        <Switch :model-value="wireframe" size="sm" @update:model-value="setWireframe" />
        Wireframe
      </label>
    </div>
  </div>
</template>

<style scoped>
:deep([data-slot="switch-thumb"]) {
  background: var(--h-panel);
}
</style>
