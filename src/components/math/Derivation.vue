<script setup lang="ts">
import Formula from './Formula.vue'

interface DerivationStep {
  tex: string
  note?: string
}

withDefaults(defineProps<{
  steps: DerivationStep[]
  active?: number | null
  start?: number
  label?: string
}>(), {
  active: null,
  start: 1,
  label: 'Mathematical derivation',
})
</script>

<template>
  <ol class="space-y-0" :aria-label="label">
    <li
      v-for="(step, index) in steps"
      :key="index"
      class="flex gap-2.5 border-b border-border/60 px-2 py-2 last:border-b-0"
      :class="active === index ? 'rounded-md' : ''"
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
