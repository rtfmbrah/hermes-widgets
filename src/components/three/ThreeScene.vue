<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue'
import * as THREE from 'three'
import { Maximize2, Minimize2 } from '@lucide/vue'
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
  bare?: boolean
  rotateLimit?: number
  pitchLimit?: number
  zoomMin?: number
  zoomMax?: number
  fullscreen?: boolean
  fullscreenLabel?: string
  exitFullscreenLabel?: string
}>(), {
  height: 240,
  cameraPosition: () => [3.2, 2.2, 4.2],
  fov: 45,
  controls: 'orbit',
  lights: true,
  autoRotate: false,
  background: null,
  bare: false,
  rotateLimit: 0,
  pitchLimit: 0.3,
  zoomMin: 2,
  zoomMax: 12,
  fullscreen: true,
  fullscreenLabel: 'Fullscreen',
  exitFullscreenLabel: 'Exit fullscreen',
})

const emit = defineEmits<{ ready: [api: ThreeApi] }>()

const frameEl = ref<HTMLDivElement | null>(null)
const canvasEl = ref<HTMLCanvasElement | null>(null)
const api = shallowRef<ThreeApi | null>(null)
const error = ref<string | null>(null)

const cssHeight = typeof props.height === 'number' ? `${props.height}px` : props.height

const fullscreenActive = ref(false)
const fallbackHeight = ref<number | null>(null)
const expanded = computed(() => fullscreenActive.value || fallbackHeight.value !== null)
const frameHeight = computed(() => (fallbackHeight.value === null ? cssHeight : `${fallbackHeight.value}px`))
const fullscreenTitle = computed(() => (expanded.value ? props.exitFullscreenLabel : props.fullscreenLabel))

const darkSurface = computed(() => {
  const value = (props.background || '').trim()
  const match = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(value)
  if (!match) return false
  const hex = match[1].length === 3 ? match[1].split('').map(character => character + character).join('') : match[1]
  const red = parseInt(hex.slice(0, 2), 16)
  const green = parseInt(hex.slice(2, 4), 16)
  const blue = parseInt(hex.slice(4, 6), 16)
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue < 96
})

const controlTone = computed(() => darkSurface.value
  ? 'text-white/70 hover:bg-white/10 hover:text-white focus-visible:text-white'
  : 'text-muted-foreground hover:bg-foreground/10 hover:text-foreground focus-visible:text-foreground')

function expandFallback(): void {
  const width = frameEl.value?.clientWidth || window.innerWidth
  const height = width < 520 ? width * 1.45 : width * 0.75
  fallbackHeight.value = Math.max(360, Math.round(Math.min(780, height)))
}

async function toggleFullscreen(): Promise<void> {
  if (document.fullscreenElement === frameEl.value) {
    await document.exitFullscreen().catch(() => {})
    return
  }
  if (fallbackHeight.value !== null) {
    fallbackHeight.value = null
    return
  }
  const element = frameEl.value as (HTMLDivElement & { webkitRequestFullscreen?: () => Promise<void> }) | null
  if (!element) return
  const request = element.requestFullscreen || (element.webkitRequestFullscreen ? element.webkitRequestFullscreen.bind(element) : null)
  if (request) {
    try {
      await request.call(element)
      return
    } catch {}
  }
  expandFallback()
}

const onFullscreenChange = (): void => {
  fullscreenActive.value = document.fullscreenElement === frameEl.value
}

const onFullscreenKeydown = (event: KeyboardEvent): void => {
  if (event.key === 'Escape' && fallbackHeight.value !== null) fallbackHeight.value = null
}

onMounted(() => {
  document.addEventListener('fullscreenchange', onFullscreenChange)
  window.addEventListener('keydown', onFullscreenKeydown)
})

onBeforeUnmount(() => {
  document.removeEventListener('fullscreenchange', onFullscreenChange)
  window.removeEventListener('keydown', onFullscreenKeydown)
})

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
    error.value = 'WebGL is not available here.'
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

  const limited = props.controls === 'orbit' && props.rotateLimit > 0
  let controls: OrbitControls | null = null
  const cleanups: Array<() => void> = []

  if (props.controls === 'orbit' && !limited) {
    controls = new OrbitControls(camera, canvas)
    controls.enableDamping = true
    controls.dampingFactor = 0.08
    controls.autoRotate = props.autoRotate
    controls.autoRotateSpeed = 2
    controls.target.set(0, 0, 0)
  }

  // Limited orbit: small yaw/pitch range with rubber-band resistance and a
  // soft spring back inside the allowed window when the pointer is released.
  const initialRadius = camera.position.length() || 5
  const initialYaw = Math.atan2(camera.position.x, camera.position.z)
  const initialPitch = Math.asin(THREE.MathUtils.clamp(camera.position.y / initialRadius, -1, 1))
  const baseRadius = THREE.MathUtils.clamp(initialRadius, props.zoomMin, props.zoomMax)
  const view = {
    rawYaw: initialYaw,
    rawPitch: initialPitch,
    rawRadius: baseRadius,
    targetYaw: initialYaw,
    targetPitch: initialPitch,
    targetRadius: baseRadius,
    dragging: false,
    autoRotate: props.autoRotate,
  }

  function rubber(value: number, base: number, limit: number): number {
    const lo = base - limit
    const hi = base + limit
    if (value >= lo && value <= hi) return value
    const excess = value > hi ? value - hi : lo - value
    const give = Math.max(0.0001, limit * 0.45)
    const soft = give * (1 - Math.exp(-excess / give))
    return value > hi ? hi + soft : lo - soft
  }

  function clampView() {
    if (view.targetYaw > initialYaw + props.rotateLimit) view.targetYaw = initialYaw + props.rotateLimit
    if (view.targetYaw < initialYaw - props.rotateLimit) view.targetYaw = initialYaw - props.rotateLimit
    if (view.targetPitch > initialPitch + props.pitchLimit) view.targetPitch = initialPitch + props.pitchLimit
    if (view.targetPitch < initialPitch - props.pitchLimit) view.targetPitch = initialPitch - props.pitchLimit
    view.targetRadius = THREE.MathUtils.clamp(view.targetRadius, props.zoomMin, props.zoomMax)
  }

  if (limited) {
    let pointerId: number | null = null
    let lastX = 0
    let lastY = 0

    const onPointerDown = (event: PointerEvent) => {
      if (event.button !== 0 && event.pointerType === 'mouse') return
      pointerId = event.pointerId
      lastX = event.clientX
      lastY = event.clientY
      view.dragging = true
      canvas.setPointerCapture(event.pointerId)
      canvas.classList.add('cursor-grabbing')
    }
    const onPointerMove = (event: PointerEvent) => {
      if (!view.dragging || event.pointerId !== pointerId) return
      const dx = event.clientX - lastX
      const dy = event.clientY - lastY
      lastX = event.clientX
      lastY = event.clientY
      view.targetYaw -= dx * 0.006
      view.targetPitch += dy * 0.0045
      const yawReach = props.rotateLimit * 1.9
      const pitchReach = props.pitchLimit * 1.9
      view.targetYaw = THREE.MathUtils.clamp(view.targetYaw, initialYaw - yawReach, initialYaw + yawReach)
      view.targetPitch = THREE.MathUtils.clamp(view.targetPitch, initialPitch - pitchReach, initialPitch + pitchReach)
    }
    const onPointerUp = (event: PointerEvent) => {
      if (event.pointerId !== pointerId) return
      pointerId = null
      view.dragging = false
      canvas.classList.remove('cursor-grabbing')
      if (canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId)
      clampView()
    }
    const onWheel = (event: WheelEvent) => {
      event.preventDefault()
      view.targetRadius = THREE.MathUtils.clamp(
        view.targetRadius * Math.exp(event.deltaY * 0.001),
        props.zoomMin,
        props.zoomMax,
      )
    }

    canvas.addEventListener('pointerdown', onPointerDown)
    canvas.addEventListener('pointermove', onPointerMove)
    canvas.addEventListener('pointerup', onPointerUp)
    canvas.addEventListener('pointercancel', onPointerUp)
    canvas.addEventListener('wheel', onWheel, { passive: false })
    cleanups.push(() => {
      canvas.removeEventListener('pointerdown', onPointerDown)
      canvas.removeEventListener('pointermove', onPointerMove)
      canvas.removeEventListener('pointerup', onPointerUp)
      canvas.removeEventListener('pointercancel', onPointerUp)
      canvas.removeEventListener('wheel', onWheel)
    })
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
    if (limited) {
      if (view.autoRotate && !view.dragging) {
        view.targetYaw = initialYaw + Math.sin(elapsed * 0.45) * props.rotateLimit * 0.55
      }
      const ease = 1 - Math.exp(-dt * 11)
      view.rawYaw += (view.targetYaw - view.rawYaw) * ease
      view.rawPitch += (view.targetPitch - view.rawPitch) * ease
      view.rawRadius += (view.targetRadius - view.rawRadius) * ease
      const yaw = rubber(view.rawYaw, initialYaw, props.rotateLimit)
      const pitch = rubber(view.rawPitch, initialPitch, props.pitchLimit)
      const radius = view.rawRadius
      const cosPitch = Math.cos(pitch)
      camera.position.set(
        radius * cosPitch * Math.sin(yaw),
        radius * Math.sin(pitch),
        radius * cosPitch * Math.cos(yaw),
      )
      camera.lookAt(0, 0, 0)
    }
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
    setAutoRotate(on) {
      if (controls) controls.autoRotate = on
      view.autoRotate = on
    },
    dispose() {
      renderer.setAnimationLoop(null)
      observer.disconnect()
      controls?.dispose()
      for (const cleanup of cleanups) cleanup()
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
  <div :class="bare ? 'h-full w-full' : ''">
    <div
      ref="frameEl"
      :class="[
        bare
          ? 'relative h-full w-full overflow-hidden three-frame'
          : 'relative w-full overflow-hidden rounded-[10px] border border-border bg-card three-frame',
        { 'is-expanded': fallbackHeight !== null },
      ]"
      :style="{ height: frameHeight }"
    >
      <canvas ref="canvasEl" class="block h-full w-full cursor-grab touch-none active:cursor-grabbing" />
      <button
        v-if="fullscreen"
        type="button"
        class="three-fullscreen absolute right-1.5 top-1.5 z-10 inline-flex size-7 items-center justify-center rounded-md border-0 bg-transparent p-0 transition-colors focus:outline-none focus-visible:outline-none"
        :class="controlTone"
        :aria-label="fullscreenTitle"
        :title="fullscreenTitle"
        :aria-pressed="expanded"
        @click.stop="toggleFullscreen"
      >
        <Minimize2 v-if="expanded" :size="14" :stroke-width="2" />
        <Maximize2 v-else :size="14" :stroke-width="2" />
      </button>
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

<style scoped>
  .three-frame:fullscreen {
    height: 100vh !important;
    height: 100dvh !important;
    width: 100vw !important;
    border-radius: 0 !important;
    border-width: 0 !important;
    background: var(--card);
  }
  .three-frame.is-expanded {
    border-radius: 0 !important;
    border-left-width: 0 !important;
    border-right-width: 0 !important;
  }
  :global(.hw-widget:has(.three-frame.is-expanded)) {
    padding: 0;
  }
  :global(.hw-widget:has(.three-frame.is-expanded) > .mt-3) {
    margin-top: 0;
  }
  :global(.hw-widget:has(.three-frame.is-expanded) .hw-title),
  :global(.hw-widget:has(.three-frame.is-expanded) .hw-lead) {
    display: none;
  }
</style>
