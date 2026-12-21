<script setup lang="ts">
import Derivation from '@/components/math/Derivation.vue'
import Formula from '@/components/math/Formula.vue'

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
      <Derivation :steps="steps" aria-label="Derivation of the finite geometric series sum" />
    </div>
  </div>
</template>
