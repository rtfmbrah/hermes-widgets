<script setup lang="ts">
import { computed } from 'vue'
import Formula from './Formula.vue'

interface DerivationStep {
  tex: string
  note?: string
}

const props = withDefaults(defineProps<{
  steps: DerivationStep[]
  active?: number | null
  start?: number
  label?: string
  reveal?: number
}>(), {
  active: null,
  start: 1,
  label: 'Mathematical derivation',
})

const cutoff = computed(() => props.reveal ?? props.steps.length)
</script>

<template>
  <ol class="space-y-0" :aria-label="label">
    <li
      v-for="(step, index) in steps"
      :key="index"
      class="derivation-row flex gap-2.5 border-b border-border/60 px-2 py-2 last:border-b-0"
      :class="[
        index < cutoff ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-1 opacity-0',
        active === index ? 'rounded-md' : '',
      ]"
      :aria-hidden="index >= cutoff"
      :style="active === index
        ? {
          borderColor: 'color-mix(in srgb, var(--h-acc) 40%, transparent)',
          background: 'color-mix(in srgb, var(--h-acc) 7%, transparent)',
        }
        : undefined"
    >
      <div class="flex w-5 shrink-0 justify-center pt-0.5">
        <span
          class="flex h-[18px] min-w-[18px] items-center justify-center rounded-full px-1 text-[10px] font-semibold tabular-nums"
          :style="active === index
            ? { background: 'var(--h-acc)', color: 'var(--h-on-acc)' }
            : { background: 'color-mix(in srgb, var(--h-acc) 12%, transparent)', color: 'var(--h-acc)' }"
        >
          {{ start + index }}
        </span>
      </div>

      <div class="min-w-0 flex-1">
        <Formula :tex="step.tex" align="left" class="text-[15px] @min-[520px]:text-[16px]" />
        <p v-if="step.note" class="mt-1 text-[11px] leading-snug text-muted-foreground">
          {{ step.note }}
        </p>
      </div>
    </li>
  </ol>
</template>

<style scoped>
.derivation-row {
  transition: opacity 0.32s ease, transform 0.32s ease;
}
</style>
