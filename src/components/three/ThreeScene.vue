<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue'
import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import type { ThreeApi } from './types'

const props = withDefaults(defineProps<{
  height?: number | string
  cameraPosition?: [number, number, number]
  fov?: number
  controls?: 'orbit' | 'none'
  lights?: boolean
  autoRotate?: boolean
  background?: string | null
}>(), {
  height: 240,
  cameraPosition: () => [3.2, 2.2, 4.2],
  fov: 45,
  controls: 'orbit',
  lights: true,
  autoRotate: false,
  background: null,
})

const emit = defineEmits<{ ready: [api: ThreeApi] }>()

const frameEl = ref<HTMLDivElement | null>(null)
const canvasEl = ref<HTMLCanvasElement | null>(null)
const api = shallowRef<ThreeApi | null>(null)
const error = ref<string | null>(null)

const cssHeight = typeof props.height === 'number' ? `${props.height}px` : props.height

watch(() => props.autoRotate, (on) => {
  api.value?.setAutoRotate(on)
})

onMounted(() => {
  const host = frameEl.value
  const canvas = canvasEl.value
  if (!host || !canvas) return

  let renderer: THREE.WebGLRenderer
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true })
  } catch {
    error.value = 'WebGL ist hier nicht verfügbar.'
    return
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
  if (props.background) renderer.setClearColor(props.background, 1)
  else renderer.setClearColor(0x000000, 0)

  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(props.fov, 1, 0.01, 500)
  camera.position.set(...props.cameraPosition)

  if (props.lights) {
    scene.add(new THREE.HemisphereLight(0xffffff, 0x333344, 1.15))
    const key = new THREE.DirectionalLight(0xffffff, 1.6)
    key.position.set(4, 6, 5)
    scene.add(key)
  }

  let controls: OrbitControls | null = null
  if (props.controls === 'orbit') {
    controls = new OrbitControls(camera, canvas)
    controls.enableDamping = true
    controls.dampingFactor = 0.08
    controls.autoRotate = props.autoRotate
    controls.autoRotateSpeed = 2
    controls.target.set(0, 0, 0)
  }

  const resize = () => {
    const w = host.clientWidth
    const h = host.clientHeight
    if (!w || !h) return
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
  }
  resize()
  const observer = new ResizeObserver(resize)
  observer.observe(host)

  let callbacks: Array<(info: { dt: number, elapsed: number }) => void> = []
  const clock = new THREE.Clock()
  let elapsed = 0
  renderer.setAnimationLoop(() => {
    const dt = Math.min(clock.getDelta(), 0.1)
    elapsed += dt
    for (const cb of callbacks) cb({ dt, elapsed })
    controls?.update()
    renderer.render(scene, camera)
  })

  const disposeScene = () => {
    scene.traverse((node) => {
      const mesh = node as THREE.Mesh
      if (mesh.geometry) mesh.geometry.dispose()
      const material = mesh.material as THREE.Material | THREE.Material[] | undefined
      if (Array.isArray(material)) material.forEach(m => m.dispose())
      else material?.dispose()
    })
  }

  const value: ThreeApi = {
    scene,
    camera,
    renderer,
    controls,
    element: host,
    onFrame(cb) {
      callbacks.push(cb)
      return () => { callbacks = callbacks.filter(c => c !== cb) }
    },
    invalidate() {},
    setAutoRotate(on) { if (controls) controls.autoRotate = on },
    dispose() {
      renderer.setAnimationLoop(null)
      observer.disconnect()
      controls?.dispose()
      disposeScene()
      renderer.dispose()
    },
  }
  api.value = value
  emit('ready', value)
})

onBeforeUnmount(() => {
  api.value?.dispose()
  api.value = null
})
</script>

<template>
  <div>
    <div
      ref="frameEl"
      class="relative w-full overflow-hidden rounded-[10px] border border-border bg-card"
      :style="{ height: cssHeight }"
    >
      <canvas ref="canvasEl" class="block h-full w-full cursor-grab touch-none active:cursor-grabbing" />
      <div v-if="error" class="absolute inset-0 flex items-center justify-center px-4 text-center text-xs text-muted-foreground">
        {{ error }}
      </div>
      <div v-if="$slots.overlay" class="pointer-events-none absolute inset-0 p-2">
        <slot name="overlay" :api="api" />
      </div>
    </div>
    <div v-if="$slots.default" class="mt-2.5">
      <slot :api="api" />
    </div>
  </div>
</template>
