<script setup lang="ts">
import StepStage from '@/components/scrolly/StepStage.vue'
import ThreeScene from '@/components/three/ThreeScene.vue'
import SceneHint from '@/components/three/SceneHint.vue'
import type { ThreeApi } from '@/components/three/types'

interface ExplainerStep {
  label?: string
  caption?: string
  duration?: number
}

withDefaults(defineProps<{
  steps: ExplainerStep[]
  ariaLabel?: string
  cameraPosition?: [number, number, number]
  fov?: number
  rotateLimit?: number
  pitchLimit?: number
  zoomMin?: number
  zoomMax?: number
  lights?: boolean
  hint?: string
  showHint?: boolean
  aspect?: string
  autoplay?: boolean
  loop?: boolean
  interval?: number
}>(), {
  ariaLabel: 'Animated explainer',
  cameraPosition: () => [1.15, 1.65, 4.95],
  fov: 34,
  rotateLimit: 0.42,
  pitchLimit: 0.24,
  zoomMin: 4.3,
  zoomMax: 7.1,
  lights: false,
  hint: 'Drag to rotate · Scroll to zoom',
  showHint: true,
  aspect: '680 / 210',
  autoplay: true,
  loop: true,
  interval: 3800,
})

const emit = defineEmits<{
  ready: [api: ThreeApi]
  change: [index: number]
}>()

function onReady(api: ThreeApi) {
  emit('ready', api)
}

function onChange(index: number) {
  emit('change', index)
}
</script>

<template>
  <div class="hw-scope hw-widget">
    <StepStage
      :steps="steps"
      :aspect="aspect"
      :aria-label="ariaLabel"
      :autoplay="autoplay"
      :loop="loop"
      :interval="interval"
      @change="onChange"
    >
      <div class="relative h-full w-full">
        <ThreeScene
          bare
          height="100%"
          :lights="lights"
          :camera-position="cameraPosition"
          :fov="fov"
          controls="orbit"
          :rotate-limit="rotateLimit"
          :pitch-limit="pitchLimit"
          :zoom-min="zoomMin"
          :zoom-max="zoomMax"
          @ready="onReady"
        />
        <div v-if="showHint" class="explainer-hint pointer-events-none absolute bottom-2.5 right-3 hidden text-[10px] text-muted-foreground @min-[520px]:block">
          <SceneHint :text="hint" />
        </div>
      </div>
    </StepStage>
  </div>
</template>

<style scoped>
.explainer-hint :deep(span) {
  border-radius: 0;
  background: transparent;
  padding: 0;
  font-size: 10px;
  backdrop-filter: none;
}
</style>
