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
const direction = ref<'next' | 'prev'>('next')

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
const transitionName = computed(() => direction.value === 'next' ? 'deck-next' : 'deck-prev')

function prev() {
  const n = props.cards.length
  if (n < 2) return
  direction.value = 'prev'
  if (index.value > 0) index.value -= 1
  else if (props.wrap) index.value = n - 1
  revealed.value = false
}

function next() {
  const n = props.cards.length
  if (n < 2) return
  direction.value = 'next'
  if (index.value < n - 1) index.value += 1
  else if (props.wrap) index.value = 0
  revealed.value = false
}

function toggle() {
  if (card.value) revealed.value = !revealed.value
}
</script>

<template>
  <div v-if="card" class="fc-root" :aria-label="label">
    <div class="fc-deck">
      <div class="fc-under fc-under-far" aria-hidden="true" />
      <div class="fc-under fc-under-near" aria-hidden="true" />

      <div class="fc-stage">
        <Transition :name="transitionName" mode="out-in">
          <div :key="card.id" class="fc-card-wrap">
            <div class="fc-card-3d" :class="{ 'fc-flipped': revealed }">
              <div class="fc-face fc-front" :aria-hidden="revealed">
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

                <div class="fc-progress" aria-hidden="true">
                  <div class="fc-progress-fill" :style="{ width: `${progress}%` }" />
                </div>

                <div class="flex min-h-0 flex-1 flex-col justify-center py-2">
                  <div class="fc-side-label">
                    Question
                  </div>
                  <div class="mt-1 text-[14px] leading-snug font-semibold text-foreground">
                    {{ card.front }}
                  </div>
                  <div v-if="card.hint" class="mt-1.5 text-[11px] leading-snug text-muted-foreground">
                    {{ card.hint }}
                  </div>
                </div>
              </div>

              <div class="fc-face fc-back" :aria-hidden="!revealed" aria-live="polite">
                <div class="flex min-h-[18px] items-center justify-between gap-2">
                  <span
                    v-if="card.tag"
                    class="inline-flex items-center rounded-full bg-[color-mix(in_oklab,var(--h-acc)_14%,transparent)] px-2 py-0.5 text-[10px] font-medium text-[color-mix(in_oklab,var(--h-acc)_90%,var(--h-fg))]"
                  >
                    {{ card.tag }}
                  </span>
                  <span v-else />
                  <span class="text-[10.5px] tabular-nums text-muted-foreground">{{ counter }}</span>
                </div>

                <div class="fc-progress" aria-hidden="true">
                  <div class="fc-progress-fill" :style="{ width: `${progress}%` }" />
                </div>

                <div class="flex min-h-0 flex-1 flex-col justify-center py-2">
                  <div class="text-[10.5px] leading-snug text-muted-foreground">
                    {{ card.front }}
                  </div>
                  <div class="fc-side-label mt-2">
                    Answer
                  </div>
                  <div class="mt-1 text-[12.5px] leading-relaxed text-foreground">
                    {{ card.back }}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </Transition>
      </div>
    </div>

    <div class="fc-controls">
      <button
        type="button"
        class="fc-nav"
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
        class="fc-toggle"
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
        class="fc-nav"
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
.fc-root {
  width: 100%;
  max-width: 344px;
  margin: 0 auto;
}

.fc-deck {
  position: relative;
  width: calc(100% - 9px);
  max-width: 335px;
  margin: 0 auto 8px;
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
  opacity: 0.7;
  transform: translate(7px, 7px) rotate(2.6deg);
}

.fc-under-near {
  background: color-mix(in oklab, var(--h-acc) 8%, var(--h-panel));
  opacity: 0.95;
  transform: translate(3.5px, 3.5px) rotate(1.3deg);
}

.fc-stage {
  position: relative;
  z-index: 1;
  perspective: 1100px;
}

.fc-card-wrap {
  position: relative;
}

.fc-card-3d {
  position: relative;
  width: 100%;
  height: 228px;
  transform-style: preserve-3d;
  transition: transform 0.52s cubic-bezier(0.2, 0.72, 0.2, 1);
}

.fc-flipped {
  transform: rotateY(180deg);
}

.fc-face {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  padding: 14px;
  overflow: hidden;
  border: 1px solid var(--h-bd);
  border-radius: 16px;
  background: var(--h-panel);
  box-shadow:
    0 2px 3px color-mix(in oklab, var(--h-fg) 10%, transparent),
    0 14px 26px -16px color-mix(in oklab, var(--h-fg) 64%, transparent);
  backface-visibility: hidden;
  -webkit-backface-visibility: hidden;
}

.fc-back {
  border-color: color-mix(in oklab, var(--h-acc) 42%, var(--h-bd));
  background: color-mix(in oklab, var(--h-acc) 7%, var(--h-panel));
  transform: rotateY(180deg);
}

.fc-progress {
  height: 4px;
  width: 100%;
  margin-top: 8px;
  overflow: hidden;
  border-radius: 999px;
  background: color-mix(in oklab, var(--h-fg) 18%, transparent);
}

.fc-progress-fill {
  height: 100%;
  border-radius: 999px;
  background: var(--h-acc);
  transition: width 0.3s ease-out;
}

.fc-side-label {
  font-size: 10px;
  font-weight: 600;
  letter-spacing: 0.08em;
  line-height: 1;
  text-transform: uppercase;
  color: color-mix(in oklab, var(--h-acc) 90%, var(--h-fg));
}

.fc-controls {
  display: flex;
  width: calc(100% - 9px);
  max-width: 335px;
  margin: 0 auto;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.fc-nav,
.fc-toggle {
  display: inline-flex;
  height: 36px;
  align-items: center;
  justify-content: center;
  border: 1px solid var(--h-bd);
  border-radius: 999px;
  background: var(--h-panel);
  color: var(--h-fg);
  transition: background-color 0.15s ease, color 0.15s ease, opacity 0.15s ease;
}

.fc-nav {
  width: 36px;
  flex-shrink: 0;
  color: var(--h-mut);
}

.fc-nav:hover:not(:disabled),
.fc-toggle:hover {
  background: color-mix(in oklab, var(--h-fg) 8%, var(--h-panel));
  color: var(--h-fg);
}

.fc-nav:disabled {
  cursor: not-allowed;
  opacity: 0.35;
}

.fc-toggle {
  flex: 1;
  max-width: 196px;
  gap: 6px;
  padding: 0 14px;
  font-size: 11.5px;
  font-weight: 500;
}

.deck-next-leave-active,
.deck-prev-leave-active {
  transition: transform 0.2s cubic-bezier(0.4, 0, 0.9, 0.45);
}

.deck-next-leave-to {
  transform: translate(-108%, 22px) rotate(-15deg);
}

.deck-prev-leave-to {
  transform: translate(108%, 22px) rotate(15deg);
}

.deck-next-enter-active,
.deck-prev-enter-active {
  transition: transform 0.28s cubic-bezier(0.2, 0.75, 0.25, 1), opacity 0.16s ease-out;
}

.deck-next-enter-from {
  opacity: 0;
  transform: translate(8px, 12px) rotate(2.4deg) scale(0.95);
}

.deck-prev-enter-from {
  opacity: 0;
  transform: translate(-26%, 12px) rotate(-8deg) scale(0.95);
}
</style>
