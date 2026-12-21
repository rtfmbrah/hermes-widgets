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
  ariaLabel: 'Animierte Erklärung',
})

const emit = defineEmits<{ change: [index: number] }>()

const index = ref(0)
const playing = ref(false)
const progress = ref(0)
let raf = 0
let last = 0
let elapsed = 0

const count = computed(() => props.steps.length)
const current = computed<StepMeta>(() => props.steps[index.value] ?? {})
const duration = computed(() => current.value.duration ?? props.interval)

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

defineExpose({ goTo, next, prev, play, pause, toggle })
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
      <div class="pointer-events-none absolute inset-x-0 top-0 z-10 h-[2px]">
        <div
          class="h-full origin-left bg-[#7c6cf0]"
          :style="{ transform: `scaleX(${progress})` }"
        />
      </div>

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
          class="sv-fade sv-fade-late sv-overlay-caption max-w-[64%] text-[11px] leading-snug text-muted-foreground"
        >
          {{ current.caption }}
        </div>
      </div>
    </div>

    <p
      v-if="current.caption"
      :key="`below-${index}`"
      class="sv-below-caption sv-fade mt-2 text-[11px] leading-snug text-muted-foreground"
    >
      {{ current.caption }}
    </p>

    <div v-if="showControls" class="mt-2 flex items-center gap-1.5">
      <button type="button" class="sv-btn" aria-label="Vorheriger Schritt" title="Zurück (←)" @click="prev">
        <svg viewBox="0 0 16 16" class="h-3.5 w-3.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
          <path d="M10 3.5L5.5 8L10 12.5" />
        </svg>
      </button>
      <button type="button" class="sv-btn" :aria-label="playing ? 'Pause' : 'Abspielen'" :title="playing ? 'Pause (Leertaste)' : 'Abspielen (Leertaste)'" @click="toggle">
        <svg v-if="playing" viewBox="0 0 16 16" class="h-3.5 w-3.5" fill="currentColor">
          <rect x="4" y="3" width="3" height="10" rx="1" />
          <rect x="9" y="3" width="3" height="10" rx="1" />
        </svg>
        <svg v-else viewBox="0 0 16 16" class="h-3.5 w-3.5" fill="currentColor">
          <path d="M5 2.8v10.4a.6.6 0 0 0 .92.5l8.1-5.2a.6.6 0 0 0 0-1l-8.1-5.2a.6.6 0 0 0-.92.5Z" />
        </svg>
      </button>
      <button type="button" class="sv-btn" aria-label="Nächster Schritt" title="Weiter (→)" @click="next">
        <svg viewBox="0 0 16 16" class="h-3.5 w-3.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
          <path d="M6 3.5L10.5 8L6 12.5" />
        </svg>
      </button>

      <div class="ml-1.5 flex items-center gap-1.5">
        <button
          v-for="(step, i) in steps"
          :key="`dot-${i}`"
          type="button"
          class="sv-dot"
          :class="{ 'is-active': i === index }"
          :aria-label="`Schritt ${i + 1}${step.label ? `: ${step.label}` : ''}`"
          :aria-current="i === index ? 'step' : undefined"
          :title="step.label"
          @click="goTo(i)"
        />
      </div>

      <span class="ml-auto text-[10.5px] tabular-nums text-muted-foreground">{{ index + 1 }} / {{ count }}</span>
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
    height: 200px;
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

.sv-dot {
  height: 6px;
  width: 6px;
  border-radius: 9999px;
  background: var(--h-bd);
  transition: width 0.2s ease, background-color 0.2s ease;
}
.sv-dot:hover {
  background: var(--h-mut);
}
.sv-dot.is-active {
  width: 18px;
  background: #7c6cf0;
}

@media (prefers-reduced-motion: reduce) {
  .sv-fade {
    animation: none;
  }
  .sv-btn,
  .sv-dot {
    transition: none;
  }
}
</style>
