<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { ChevronLeft, ChevronRight, Pause, Play, RotateCcw } from '@lucide/vue'
import { Button } from '@/components/ui/button'
import Derivation from '@/components/math/Derivation.vue'
import Formula from '@/components/math/Formula.vue'

const INTERVAL = 1800

const steps = [
  {
    tex: 'S_n = 1 + r + r^2 + \\cdots + r^n',
    note: 'Start with the finite geometric series.',
  },
  {
    tex: 'r S_n = r + r^2 + \\cdots + r^{n+1}',
    note: 'Multiply both sides by r.',
  },
  {
    tex: 'S_n - r S_n = 1 - r^{n+1}',
    note: 'Subtract; every middle term cancels.',
  },
  {
    tex: 'S_n = \\frac{1 - r^{n+1}}{1 - r}',
    note: 'Factor out the sum and divide for r ≠ 1.',
  },
]

const revealed = ref(1)
const playing = ref(true)
const active = computed(() => revealed.value - 1)
let timer: number | null = null

function stopTimer() {
  if (timer !== null) {
    window.clearTimeout(timer)
    timer = null
  }
}

function schedule() {
  stopTimer()
  if (!playing.value) return
  timer = window.setTimeout(() => {
    timer = null
    if (revealed.value < steps.length) revealed.value += 1
    if (revealed.value >= steps.length) {
      playing.value = false
      return
    }
    schedule()
  }, INTERVAL)
}

function togglePlay() {
  if (playing.value) {
    playing.value = false
    stopTimer()
    return
  }
  if (revealed.value >= steps.length) revealed.value = 1
  playing.value = true
  schedule()
}

function next() {
  if (revealed.value < steps.length) revealed.value += 1
  if (revealed.value >= steps.length) {
    playing.value = false
    stopTimer()
  } else if (playing.value) {
    schedule()
  }
}

function prev() {
  if (revealed.value > 1) revealed.value -= 1
  if (playing.value) schedule()
}

function replay() {
  revealed.value = 1
  playing.value = true
  schedule()
}

onMounted(schedule)
onBeforeUnmount(stopTimer)
</script>

<template>
  <div class="hw-scope @container p-4 pb-3">
    <div class="flex items-start justify-between gap-3">
      <div class="min-w-0">
        <h2 class="text-[15px] font-semibold">
          Geometric Series
        </h2>
        <p class="mt-0.5 text-xs text-muted-foreground">
          The finite sum, derived in four steps
        </p>
      </div>
      <span class="shrink-0 rounded-full border border-border px-2.5 py-1 text-[11px] text-muted-foreground">
        <Formula tex="r \neq 1" inline />
      </span>
    </div>

    <div class="mt-2">
      <Derivation
        :steps="steps"
        :active="active"
        :reveal="revealed"
        aria-label="Derivation of the finite geometric series sum"
      />
    </div>

    <div class="mt-2 flex items-center justify-between gap-2">
      <span class="text-[11px] tabular-nums text-muted-foreground">
        Step {{ revealed }} / {{ steps.length }}
      </span>
      <div class="flex items-center gap-1">
        <Button
          variant="ghost"
          size="icon"
          class="h-7 w-7"
          :disabled="revealed <= 1"
          aria-label="Previous step"
          @click="prev"
        >
          <ChevronLeft class="h-3.5 w-3.5" />
        </Button>
        <Button
          variant="outline"
          size="icon"
          class="h-7 w-7"
          :aria-label="playing ? 'Pause' : 'Play'"
          @click="togglePlay"
        >
          <Pause v-if="playing" class="h-3.5 w-3.5" />
          <Play v-else class="h-3.5 w-3.5" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          class="h-7 w-7"
          :disabled="revealed >= steps.length"
          aria-label="Next step"
          @click="next"
        >
          <ChevronRight class="h-3.5 w-3.5" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          class="h-7 w-7"
          aria-label="Replay"
          @click="replay"
        >
          <RotateCcw class="h-3.5 w-3.5" />
        </Button>
      </div>
    </div>
  </div>
</template>
