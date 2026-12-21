<script setup lang="ts">
import { computed, ref } from 'vue'
import LinePlot from '@/components/chart/LinePlot.vue'
import { Slider } from '@/components/ui/slider'
import { formatCompact, formatEuro, formatNumber } from '@/lib/format'

const start = ref(5000)
const monthly = ref(150)
const rate = ref(5)
const years = ref(20)

const result = computed(() => {
  const monthlyRate = (1 + rate.value / 100) ** (1 / 12) - 1
  let total = start.value
  let paid = start.value
  const totalPoints: Array<[number, number]> = [[0, total]]
  const paidPoints: Array<[number, number]> = [[0, paid]]
  const months = Math.round(years.value * 12)
  for (let m = 1; m <= months; m++) {
    total = total * (1 + monthlyRate) + monthly.value
    paid += monthly.value
    totalPoints.push([m / 12, total])
    paidPoints.push([m / 12, paid])
  }
  return { totalPoints, paidPoints, total, paid, interest: total - paid }
})

const chartSeries = computed(() => [
  { name: 'Total value', color: 'var(--h-acc)', points: result.value.totalPoints, area: true },
  { name: 'Contributions', color: '#8a94a6', points: result.value.paidPoints, dashed: true },
])

interface Field {
  label: string
  display: string
  min: number
  max: number
  step: number
  value: number
  set: (v: number | undefined) => void
}

function setSlider(f: Field, values: number[] | undefined) {
  f.set(values?.[0])
}

const fields = computed<Field[]>(() => [
  { label: 'Starting capital', display: formatEuro(start.value, 0), min: 0, max: 50000, step: 500, value: start.value, set: (v) => { if (v !== undefined) start.value = v } },
  { label: 'Monthly contribution', display: formatEuro(monthly.value, 0), min: 0, max: 1000, step: 25, value: monthly.value, set: (v) => { if (v !== undefined) monthly.value = v } },
  { label: 'Annual rate', display: `${formatNumber(rate.value, 1)} %`, min: 0, max: 12, step: 0.1, value: rate.value, set: (v) => { if (v !== undefined) rate.value = v } },
  { label: 'Term', display: `${years.value} years`, min: 1, max: 40, step: 1, value: years.value, set: (v) => { if (v !== undefined) years.value = v } },
])

const formatAxisX = (v: number) => `${formatNumber(v, 1)} yr`
const formatHoverX = (v: number) => `${formatNumber(v, 1)} yr`
</script>

<template>
  <div class="hw-scope @container p-4 pb-3">
    <h2 class="text-[15px] font-semibold">
      Compound Interest
    </h2>
    <p class="mt-0.5 text-xs text-muted-foreground">
      Monthly compounding, contributions at the end of each month.
    </p>

    <div class="mt-2.5 flex flex-wrap items-end justify-between gap-x-5 gap-y-2">
      <div>
        <div class="text-[11px] text-muted-foreground">
          Value after {{ years }} years
        </div>
        <div class="text-2xl font-semibold tabular-nums tracking-tight">
          {{ formatEuro(result.total, 0) }}
        </div>
      </div>
      <div class="flex gap-5 text-[11px]">
        <div>
          <div class="text-muted-foreground">
            Contributions
          </div>
          <div class="font-mono tabular-nums">
            {{ formatEuro(result.paid, 0) }}
          </div>
        </div>
        <div>
          <div class="text-muted-foreground">
            Interest earned
          </div>
          <div class="font-mono tabular-nums text-primary">
            {{ formatEuro(result.interest, 0) }}
          </div>
        </div>
      </div>
    </div>

    <div class="mt-2">
      <LinePlot
        :series="chartSeries"
        :x-domain="[0, years]"
        :include-zero="true"
        :height="190"
        :x-ticks="6"
        :y-ticks="4"
        :format-x="formatAxisX"
        :format-y="formatCompact"
        :format-hover-x="formatHoverX"
        :format-hover-y="(v) => formatEuro(v, 0)"
      />
    </div>

    <div class="mt-2.5 grid grid-cols-1 gap-x-5 gap-y-2 @min-[520px]:grid-cols-2">
      <div v-for="f in fields" :key="f.label">
        <div class="flex items-baseline justify-between gap-2 text-[11px]">
          <span class="text-muted-foreground">{{ f.label }}</span>
          <span class="font-mono text-[11.5px] font-medium tabular-nums">{{ f.display }}</span>
        </div>
        <Slider
          class="mt-1.5"
          :model-value="[f.value]"
          :min="f.min"
          :max="f.max"
          :step="f.step"
          @update:model-value="(v) => setSlider(f, v)"
        />
      </div>
    </div>
  </div>
</template>
