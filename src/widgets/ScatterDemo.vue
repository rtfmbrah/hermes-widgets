<script setup lang="ts">
import { computed } from 'vue'
import Formula from '@/components/math/Formula.vue'
import ScatterPlot from '@/components/chart/ScatterPlot.vue'

interface Point {
  x: number
  y: number
  label?: string
  group?: string
}

const groups = [
  { id: 'petrol', label: 'Petrol', color: 'var(--h-acc)' },
  { id: 'diesel', label: 'Diesel', color: '#3aa87a' },
]

const points: Point[] = [
  { x: 1120, y: 5.8, label: 'Compact hatch', group: 'petrol' },
  { x: 1265, y: 6.4, label: 'Small crossover', group: 'petrol' },
  { x: 1450, y: 7.1, label: 'Mid-size sedan', group: 'petrol' },
  { x: 1580, y: 7.7, label: 'Wagon', group: 'petrol' },
  { x: 1620, y: 9.1, label: 'Sport coupe', group: 'petrol' },
  { x: 1680, y: 8.6, label: 'Compact SUV', group: 'petrol' },
  { x: 1750, y: 8.4, label: 'Large sedan', group: 'petrol' },
  { x: 2150, y: 10.4, label: 'Large SUV', group: 'petrol' },
  { x: 1240, y: 4.8, label: 'Compact hatch', group: 'diesel' },
  { x: 1390, y: 5.3, label: 'Small crossover', group: 'diesel' },
  { x: 1540, y: 5.7, label: 'Mid-size sedan', group: 'diesel' },
  { x: 1670, y: 6.1, label: 'Wagon', group: 'diesel' },
  { x: 1760, y: 6.9, label: 'Compact SUV', group: 'diesel' },
  { x: 1840, y: 6.6, label: 'Large sedan', group: 'diesel' },
  { x: 2010, y: 7.4, label: 'Luxury sedan', group: 'diesel' },
  { x: 2260, y: 8.1, label: 'Large SUV', group: 'diesel' },
]

const correlation = computed(() => {
  const n = points.length
  const xs = points.map(p => p.x!)
  const ys = points.map(p => p.y!)
  const meanX = xs.reduce((a, b) => a + b, 0) / n
  const meanY = ys.reduce((a, b) => a + b, 0) / n
  let num = 0
  let dx = 0
  let dy = 0
  for (let i = 0; i < n; i += 1) {
    const ax = xs[i]! - meanX
    const ay = ys[i]! - meanY
    num += ax * ay
    dx += ax * ax
    dy += ay * ay
  }
  return num / Math.sqrt(dx * dy)
})
</script>

<template>
  <div class="hw-scope @container p-4 pb-3">
    <div class="flex flex-wrap items-start justify-between gap-2">
      <div class="min-w-0">
        <h2 class="text-[15px] font-semibold">
          Scatter Plot
        </h2>
        <p class="mt-0.5 text-xs text-muted-foreground">
          Kerb weight vs. fuel consumption — hover a point for details
        </p>
      </div>
      <span class="shrink-0 rounded-md border border-border px-2 py-0.5">
        <Formula :tex="`r = ${correlation.toFixed(2)}`" inline class="text-[12px]" />
      </span>
    </div>

    <div class="mt-2">
      <ScatterPlot
        :points="points"
        :groups="groups"
        :x-domain="[1000, 2400]"
        :y-domain="[4, 11]"
        x-label="Kerb weight (kg)"
        y-label="Consumption (L/100 km)"
        :height="230"
        trendline
        label="Scatter plot of kerb weight against fuel consumption for petrol and diesel cars"
      />
    </div>

    <p class="mt-1 text-[10.5px] text-muted-foreground">
      Dashed line is the least-squares fit across both groups.
    </p>
  </div>
</template>
