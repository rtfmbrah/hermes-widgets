<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'

export interface StepMeta {
  label?: string
  caption?: string
  duration?: number
}

const props = withDefaults(defineProps<{
  steps: StepMeta[]
  autoplay?: boolean
  loop?: boolean
  interval?: number
  aspect?: string
  height?: number
  showControls?: boolean
  ariaLabel?: string
}>(), {
  autoplay: true,
  loop: true,
  interval: 3800,
  aspect: '680 / 310',
  showControls: true,
  ariaLabel: 'Animated explainer',
})

const emit = defineEmits<{ change: [index: number] }>()

const index = ref(0)
const playing = ref(false)
const progress = ref(0)
const trackEl = ref<HTMLDivElement | null>(null)
const dragging = ref(false)
let dragResume = false
let raf = 0
let last = 0
let elapsed = 0

const count = computed(() => props.steps.length)
const current = computed<StepMeta>(() => props.steps[index.value] ?? {})
const duration = computed(() => current.value.duration ?? props.interval)
const totalProgress = computed(() => {
  const n = Math.max(1, count.value)
  return Math.min(1, Math.max(0, (index.value + progress.value) / n))
})

function stopLoop() {
  if (raf) cancelAnimationFrame(raf)
  raf = 0
}

function tick(now: number) {
  if (!playing.value) return
  const dt = last ? now - last : 0
  last = now
  elapsed += dt
  progress.value = Math.min(1, elapsed / duration.value)
  if (elapsed >= duration.value) {
    if (index.value < count.value - 1) {
      goTo(index.value + 1)
      return
    }
    if (props.loop && count.value > 1) {
      goTo(0)
      return
    }
    progress.value = 1
    playing.value = false
    stopLoop()
    return
  }
  raf = requestAnimationFrame(tick)
}

function startLoop() {
  stopLoop()
  last = 0
  playing.value = true
  raf = requestAnimationFrame(tick)
}

function pause() {
  playing.value = false
  stopLoop()
}

function play() {
  if (playing.value) return
  if (progress.value >= 1) {
    elapsed = 0
    progress.value = 0
  }
  startLoop()
}

function toggle() {
  if (playing.value) pause()
  else play()
}

function goTo(i: number) {
  const nextIndex = Math.max(0, Math.min(count.value - 1, i))
  index.value = nextIndex
  elapsed = 0
  progress.value = 0
  emit('change', nextIndex)
  if (playing.value) startLoop()
}

function next() {
  if (index.value < count.value - 1) goTo(index.value + 1)
  else if (props.loop) goTo(0)
}

function prev() {
  if (index.value > 0) goTo(index.value - 1)
  else if (props.loop) goTo(count.value - 1)
}

function applyFraction(fraction: number) {
  const n = Math.max(1, count.value)
  const scaled = Math.min(n, Math.max(0, fraction) * n)
  let i = Math.min(n - 1, Math.floor(scaled))
  let p = scaled - i
  if (i === n - 1 && scaled >= n) p = 1
  if (i !== index.value) {
    index.value = i
    emit('change', i)
  }
  progress.value = p
  elapsed = p * duration.value
}

function pointerFraction(event: PointerEvent): number | null {
  const el = trackEl.value
  if (!el) return null
  const rect = el.getBoundingClientRect()
  if (rect.width <= 0) return null
  return (event.clientX - rect.left) / rect.width
}

function onTrackDown(event: PointerEvent) {
  const el = trackEl.value
  if (!el) return
  dragResume = playing.value
  if (playing.value) pause()
  dragging.value = true
  el.setPointerCapture(event.pointerId)
  const f = pointerFraction(event)
  if (f !== null) applyFraction(f)
}

function onTrackMove(event: PointerEvent) {
  if (!dragging.value) return
  const f = pointerFraction(event)
  if (f !== null) applyFraction(f)
}

function onTrackUp(event: PointerEvent) {
  if (!dragging.value) return
  dragging.value = false
  const el = trackEl.value
  if (el?.hasPointerCapture(event.pointerId)) el.releasePointerCapture(event.pointerId)
  if (dragResume) play()
}

watch(() => props.autoplay, (value) => {
  if (value) play()
  else pause()
})

onMounted(() => {
  const reduce = typeof window !== 'undefined' && window.matchMedia
    ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
    : false
  if (props.autoplay && !reduce && count.value > 1) startLoop()
})

onBeforeUnmount(stopLoop)

defineExpose({ goTo, next, prev, play, pause, toggle, seek: applyFraction })
</script>

<template>
  <div
    class="hw-stepstage rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-[#7c6cf0]/40"
    role="group"
    :aria-label="ariaLabel"
    tabindex="0"
    @keydown.left.prevent="prev"
    @keydown.right.prevent="next"
    @keydown.space.prevent="toggle"
  >
    <div
      class="sv-stage relative overflow-hidden rounded-[12px] border border-border bg-card"
      :style="height ? { height: `${height}px` } : { aspectRatio: aspect }"
    >
      <div class="absolute inset-0">
        <slot :index="index" :step="current" :progress="progress" :playing="playing" :count="count" />
      </div>

      <div class="pointer-events-none absolute inset-0 flex flex-col justify-between p-3.5">
        <div
          v-if="current.label"
          :key="`title-${index}`"
          class="sv-fade text-[13px] font-semibold tracking-tight text-foreground"
        >
          {{ current.label }}
        </div>
        <div
          v-if="current.caption"
          :key="`caption-${index}`"
          class="sv-fade sv-fade-late sv-overlay-caption max-w-[54%] text-[11px] leading-snug text-foreground/75"
        >
          {{ current.caption }}
        </div>
      </div>
    </div>

    <p
      v-if="current.caption"
      :key="`below-${index}`"
      class="sv-below-caption sv-fade mt-2 text-[11px] leading-snug text-foreground/75"
    >
      {{ current.caption }}
    </p>

    <div v-if="showControls" class="mt-1.5">
      <div
        ref="trackEl"
        class="sv-timeline relative h-5 w-full cursor-pointer touch-none select-none"
        role="slider"
        tabindex="-1"
        :aria-label="`Timeline: step ${index + 1} of ${count}`"
        :aria-valuemin="0"
        :aria-valuemax="count"
        :aria-valuenow="Number((index + progress).toFixed(2))"
        @pointerdown="onTrackDown"
        @pointermove="onTrackMove"
        @pointerup="onTrackUp"
        @pointercancel="onTrackUp"
      >
        <div class="sv-track absolute inset-x-0 top-1/2 h-1.5 -translate-y-1/2 overflow-hidden rounded-full">
          <div
            class="sv-fill h-full rounded-full bg-[#7c6cf0]"
            :class="{ 'is-dragging': dragging }"
            :style="{ width: `${totalProgress * 100}%` }"
          />
        </div>
        <span
          v-for="i in Math.max(0, count - 1)"
          :key="`tick-${i}`"
          class="sv-tick pointer-events-none absolute top-1/2 h-2.5 w-px -translate-y-1/2"
          :style="{ left: `${(i / count) * 100}%` }"
        />
        <span
          class="sv-thumb pointer-events-none absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#7c6cf0] bg-card shadow-sm"
          :style="{ left: `clamp(6px, ${totalProgress * 100}%, calc(100% - 6px))` }"
        />
      </div>

      <div class="mt-1 flex items-center gap-1.5">
        <button type="button" class="sv-btn" aria-label="Previous step" title="Back (←)" @click="prev">
          <svg viewBox="0 0 16 16" class="h-3.5 w-3.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
            <path d="M10 3.5L5.5 8L10 12.5" />
          </svg>
        </button>
        <button type="button" class="sv-btn" :aria-label="playing ? 'Pause' : 'Play'" :title="playing ? 'Pause (Space)' : 'Play (Space)'" @click="toggle">
          <svg v-if="playing" viewBox="0 0 16 16" class="h-3.5 w-3.5" fill="currentColor">
            <rect x="4" y="3" width="3" height="10" rx="1" />
            <rect x="9" y="3" width="3" height="10" rx="1" />
          </svg>
          <svg v-else viewBox="0 0 16 16" class="h-3.5 w-3.5" fill="currentColor">
            <path d="M5 2.8v10.4a.6.6 0 0 0 .92.5l8.1-5.2a.6.6 0 0 0 0-1l-8.1-5.2a.6.6 0 0 0-.92.5Z" />
          </svg>
        </button>
        <button type="button" class="sv-btn" aria-label="Next step" title="Forward (→)" @click="next">
          <svg viewBox="0 0 16 16" class="h-3.5 w-3.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
            <path d="M6 3.5L10.5 8L6 12.5" />
          </svg>
        </button>

        <span class="ml-1.5 truncate text-[11px] text-muted-foreground">{{ current.label }}</span>
        <span class="ml-auto text-[10.5px] tabular-nums text-muted-foreground">{{ index + 1 }} / {{ count }}</span>
      </div>
    </div>
  </div>
</template>

<style scoped>
.hw-stepstage {
  container-type: inline-size;
}
.sv-below-caption {
  display: none;
}
.sv-stage {
  min-height: 0;
}
@container (max-width: 480px) {
  .sv-overlay-caption {
    display: none;
  }
  .sv-below-caption {
    display: block;
  }
  .sv-stage {
    aspect-ratio: auto !important;
    height: 220px;
  }
}
.sv-fade {
  animation: sv-fade 0.35s ease both;
}
.sv-fade-late {
  animation-delay: 0.06s;
}
@keyframes sv-fade {
  from {
    opacity: 0;
    transform: translateY(4px);
  }
  to {
    opacity: 1;
    transform: none;
  }
}

.sv-track {
  background: color-mix(in oklab, var(--h-fg) 13%, transparent);
}
.sv-tick {
  background: color-mix(in oklab, var(--h-fg) 32%, transparent);
}
.sv-timeline:hover .sv-track {
  box-shadow: 0 0 0 1px color-mix(in oklab, #7c6cf0 25%, transparent);
}
.sv-fill {
  transition: width 0.08s linear;
}
.sv-fill.is-dragging {
  transition: none;
}
.sv-thumb {
  transition: left 0.08s linear, transform 0.15s ease;
}
.sv-timeline:hover .sv-thumb {
  transform: translate(-50%, -50%) scale(1.15);
}
.sv-timeline:active .sv-thumb {
  transform: translate(-50%, -50%) scale(1.25);
}

.sv-btn {
  display: inline-flex;
  height: 1.75rem;
  width: 1.75rem;
  align-items: center;
  justify-content: center;
  border-radius: 0.5rem;
  border: 1px solid var(--h-bd);
  background: var(--h-panel);
  color: var(--h-fg);
  transition: background-color 0.15s ease, border-color 0.15s ease;
}
.sv-btn:hover {
  background: var(--h-subtle);
  border-color: color-mix(in oklab, var(--h-fg) 30%, var(--h-bd));
}
.sv-btn:active {
  transform: scale(0.96);
}

@media (prefers-reduced-motion: reduce) {
  .sv-fade {
    animation: none;
  }
  .sv-btn,
  .sv-fill,
  .sv-thumb {
    transition: none;
  }
}
</style>
