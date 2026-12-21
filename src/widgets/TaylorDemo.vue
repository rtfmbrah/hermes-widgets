<script setup lang="ts">
import { computed, ref } from 'vue'
import { Slider } from '@/components/ui/slider'
import Formula from '@/components/math/Formula.vue'
import TaylorApprox from '@/components/math/TaylorApprox.vue'

const SUBSCRIPTS = '₀₁₂₃₄₅₆₇₈₉'
function subscript(value: number): string {
  return [...String(value)].map(d => SUBSCRIPTS[Number(d)] ?? d).join('')
}

const factorials: number[] = [1]
for (let i = 1; i <= 19; i += 1) factorials.push(factorials[i - 1]! * i)

const terms = Array.from({ length: 9 }, (_, k) => {
  const sign = k % 2 === 0 ? 1 : -1
  const denom = factorials[2 * k + 1]!
  return (t: number) => sign * t ** (2 * k + 1) / denom
})

const count = ref(3)
const degree = computed(() => 2 * count.value - 1)
const approxName = computed(() => `P${subscript(degree.value)}(x)`)

const sin = (x: number) => Math.sin(x)

function setCount(values: number[] | undefined) {
  const next = Math.round(values?.[0] ?? count.value)
  count.value = Math.min(terms.length, Math.max(1, next))
}
</script>

<template>
  <div class="hw-scope @container p-4 pb-3">
    <div class="flex flex-wrap items-start justify-between gap-2">
      <div class="min-w-0">
        <h2 class="text-[15px] font-semibold">
          Taylor Approximation
        </h2>
        <p class="mt-0.5 text-xs text-muted-foreground">
          Maclaurin polynomials of sin x — drag to add terms
        </p>
      </div>
      <Formula
        tex="\sin x = \sum_{k=0}^{\infty}\frac{(-1)^k x^{2k+1}}{(2k+1)!}"
        inline
        class="text-[12.5px]"
      />
    </div>

    <div class="mt-2">
      <TaylorApprox
        :f="sin"
        :terms="terms"
        :count="count"
        :x-domain="[-6, 6]"
        :y-domain="[-2.2, 2.2]"
        :height="200"
        target-name="sin x"
        :approx-name="approxName"
      />
    </div>

    <div class="mt-1.5 flex items-center gap-3">
      <span class="shrink-0 text-[11px] text-muted-foreground">Terms</span>
      <Slider
        class="flex-1"
        :model-value="[count]"
        :min="1"
        :max="terms.length"
        :step="1"
        aria-label="Number of Taylor terms"
        @update:model-value="setCount"
      />
      <span class="w-16 shrink-0 text-right font-mono text-[11px] tabular-nums">
        {{ count }} {{ count === 1 ? 'term' : 'terms' }}
      </span>
    </div>
  </div>
</template>
