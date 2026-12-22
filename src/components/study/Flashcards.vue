<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import type { Flashcard } from './flashcards'

const props = withDefaults(defineProps<{
  cards: Flashcard[]
  startIndex?: number
  wrap?: boolean
  label?: string
}>(), {
  startIndex: 0,
  wrap: true,
  label: 'Flashcards',
})

const index = ref(0)
const revealed = ref(false)

watch(
  () => [props.cards.length, props.startIndex] as const,
  () => {
    const n = props.cards.length
    index.value = n ? Math.min(Math.max(0, Math.floor(props.startIndex)), n - 1) : 0
    revealed.value = false
  },
  { immediate: true },
)

const card = computed(() => props.cards[index.value] ?? null)
const canPrev = computed(() => props.cards.length > 1 && (props.wrap || index.value > 0))
const canNext = computed(() => props.cards.length > 1 && (props.wrap || index.value < props.cards.length - 1))
const progress = computed(() => props.cards.length ? ((index.value + 1) / props.cards.length) * 100 : 0)
const counter = computed(() => `${index.value + 1} / ${props.cards.length}`)

function prev() {
  const n = props.cards.length
  if (n < 2) return
  if (index.value > 0) index.value -= 1
  else if (props.wrap) index.value = n - 1
  revealed.value = false
}

function next() {
  const n = props.cards.length
  if (n < 2) return
  if (index.value < n - 1) index.value += 1
  else if (props.wrap) index.value = 0
  revealed.value = false
}

function toggle() {
  if (card.value) revealed.value = !revealed.value
}
</script>

<template>
  <div v-if="card" class="w-full" :aria-label="label">
    <div class="fc-deck">
      <div class="fc-under fc-under-far" aria-hidden="true" />
      <div class="fc-under fc-under-near" aria-hidden="true" />
      <div class="fc-card">
      <div class="flex min-h-[18px] items-center justify-between gap-2">
        <span
          v-if="card.tag"
          class="inline-flex items-center rounded-full bg-[color-mix(in_oklab,var(--h-acc)_12%,transparent)] px-2 py-0.5 text-[10px] font-medium text-[color-mix(in_oklab,var(--h-acc)_90%,var(--h-fg))]"
        >
          {{ card.tag }}
        </span>
        <span v-else />
        <span class="text-[10.5px] tabular-nums text-muted-foreground">{{ counter }}</span>
      </div>

      <div class="mt-2 h-1 w-full overflow-hidden rounded-full bg-[color-mix(in_oklab,var(--h-fg)_18%,transparent)]" aria-hidden="true">
        <div
          class="h-full rounded-full bg-[var(--h-acc)] transition-[width] duration-300 ease-out"
          :style="{ width: `${progress}%` }"
        />
      </div>

      <div :key="card.id" class="fc-swap mt-3 min-h-[78px] @min-[480px]:min-h-[64px]">
        <div class="text-[14px] leading-snug font-semibold text-foreground">
          {{ card.front }}
        </div>
        <div v-if="card.hint" class="mt-1 text-[11px] leading-snug text-muted-foreground">
          {{ card.hint }}
        </div>
      </div>

      <div
        class="mt-2 min-h-[104px] @min-[480px]:min-h-[74px] rounded-lg border px-3 py-2.5 transition-colors duration-200"
        :class="revealed
          ? 'border-[color-mix(in_oklab,var(--h-acc)_42%,var(--h-bd))] bg-[color-mix(in_oklab,var(--h-acc)_7%,transparent)]'
          : 'border-dashed border-border bg-background/40'"
        aria-live="polite"
      >
        <div v-if="revealed" class="fc-reveal text-[12.5px] leading-relaxed text-foreground">
          {{ card.back }}
        </div>
        <div v-else class="flex min-h-[82px] @min-[480px]:min-h-[52px] items-center justify-center text-[11.5px] text-muted-foreground">
          Answer hidden
        </div>
      </div>
      </div>
    </div>

    <div class="mt-2 flex items-center justify-between gap-2">
      <button
        type="button"
        class="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground transition-colors hover:text-foreground disabled:cursor-not-allowed disabled:opacity-35"
        aria-label="Previous card"
        :disabled="!canPrev"
        @click="prev"
      >
        <svg viewBox="0 0 16 16" class="h-3.5 w-3.5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M9.5 3.5 5 8l4.5 4.5" />
        </svg>
      </button>

      <button
        type="button"
        class="inline-flex h-9 flex-1 max-w-[240px] items-center justify-center gap-1.5 rounded-lg border border-border bg-card px-3 text-[11.5px] font-medium text-foreground transition-colors hover:bg-secondary/60"
        :aria-pressed="revealed"
        @click="toggle"
      >
        <svg viewBox="0 0 16 16" class="h-3.5 w-3.5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path v-if="!revealed" d="M1.5 8s2.4-4 6.5-4 6.5 4 6.5 4-2.4 4-6.5 4S1.5 8 1.5 8Z" />
          <circle v-if="!revealed" cx="8" cy="8" r="1.8" />
          <path v-else d="M2 2l12 12M14 2 2 14" />
        </svg>
        {{ revealed ? 'Hide answer' : 'Show answer' }}
      </button>

      <button
        type="button"
        class="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground transition-colors hover:text-foreground disabled:cursor-not-allowed disabled:opacity-35"
        aria-label="Next card"
        :disabled="!canNext"
        @click="next"
      >
        <svg viewBox="0 0 16 16" class="h-3.5 w-3.5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M6.5 3.5 11 8l-4.5 4.5" />
        </svg>
      </button>
    </div>
  </div>
</template>

<style scoped>
.fc-deck {
  position: relative;
  margin: 0 11px 11px 0;
}

.fc-under {
  position: absolute;
  inset: 0;
  border: 1px solid var(--h-bd);
  border-radius: 16px;
  pointer-events: none;
  transform-origin: 65% 100%;
}

.fc-under-far {
  background: color-mix(in oklab, var(--h-acc) 20%, var(--h-panel));
  opacity: 0.66;
  transform: translate(8px, 8px) rotate(2.6deg);
}

.fc-under-near {
  background: color-mix(in oklab, var(--h-acc) 8%, var(--h-panel));
  opacity: 0.95;
  transform: translate(4px, 4px) rotate(1.3deg);
}

.fc-card {
  position: relative;
  border: 1px solid var(--h-bd);
  border-radius: 16px;
  background: var(--h-panel);
  padding: 12px;
  box-shadow:
    0 2px 3px color-mix(in oklab, var(--h-fg) 10%, transparent),
    0 14px 26px -16px color-mix(in oklab, var(--h-fg) 64%, transparent);
}

.fc-swap {
  animation: fc-swap-in 0.18s ease both;
}

.fc-reveal {
  animation: fc-reveal-in 0.18s ease both;
}

@keyframes fc-swap-in {
  from {
    opacity: 0;
    transform: translateY(3px);
  }
  to {
    opacity: 1;
    transform: none;
  }
}

@keyframes fc-reveal-in {
  from {
    opacity: 0;
    transform: translateY(2px);
  }
  to {
    opacity: 1;
    transform: none;
  }
}
</style>
