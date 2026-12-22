<script setup lang="ts">
import { onBeforeUnmount, ref, shallowRef, watch } from 'vue'
import * as THREE from 'three'
import ThreeScene from '@/components/three/ThreeScene.vue'
import SceneHint from '@/components/three/SceneHint.vue'
import type { ThreeApi } from '@/components/three/types'
import SliderField from '@/components/controls/SliderField.vue'
import SwitchField from '@/components/controls/SwitchField.vue'
import SegmentedControl from '@/components/controls/SegmentedControl.vue'
import { resolveCssColor } from '@/lib/color'

type Shape = 'knot' | 'box' | 'sphere'

const shapeOptions: { value: Shape; label: string }[] = [
  { value: 'knot', label: 'Torus knot' },
  { value: 'box', label: 'Cube' },
  { value: 'sphere', label: 'Sphere' },
]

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

watch([shape, wireframe], build)

onBeforeUnmount(() => {
  stopFrame?.()
  stopFrame = null
})
</script>

<template>
  <div class="hw-scope hw-widget">
    <h2 v-if="showHeader" class="hw-title">
      3D View: Three.js Template
    </h2>
    <p v-if="showHeader" class="hw-lead">
      Renderer, camera, lights and orbit controls come from the template — scene and controls live in the widget.
    </p>

    <div class="mt-2.5">
      <ThreeScene
        :height="height"
        :camera-position="[2.6, 2.0, 3.8]"
        controls="orbit"
        @ready="onReady"
      >
        <template v-if="showHint" #overlay>
          <SceneHint />
        </template>
      </ThreeScene>
    </div>

    <div v-if="showControls" class="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-2">
      <SegmentedControl
        v-model="shape"
        :options="shapeOptions"
        aria-label="Shape"
      />

      <SliderField
        v-model="speed"
        layout="inline"
        label="Speed"
        :min="0"
        :max="3"
        :step="0.1"
        aria-label="Speed"
        :format="(v) => v.toFixed(1)"
        class="min-w-[150px] flex-1 gap-2"
        value-class="w-6 text-right font-mono text-[11px] tabular-nums"
      />

      <SwitchField v-model="wireframe" label="Wireframe" />
    </div>
  </div>
</template>
