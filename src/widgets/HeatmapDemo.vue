<script setup lang="ts">
import Heatmap from '@/components/chart/Heatmap.vue'
import type { HeatmapCell } from '@/components/chart/heatmap'

const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const hours = Array.from({ length: 12 }, (_, i) => String(8 + i).padStart(2, '0'))

const cells: HeatmapCell[] = []
for (let day = 0; day < days.length; day += 1) {
  for (let hour = 0; hour < hours.length; hour += 1) {
    const weekday = day < 5
    const base = weekday ? 36 + Math.sin((hour - 2) * 0.8) * 10 : 14 + Math.sin((hour - 5) * 0.5) * 6
    const peak = weekday
      ? 34 * Math.exp(-((hour - 5.5) ** 2) / 9)
      : 12 * Math.exp(-((hour - 6) ** 2) / 10)
    const lunch = weekday ? 10 * Math.exp(-((hour - 4) ** 2) / 1.5) : 0
    const wave = 6 * Math.sin((day + 1) * 1.7 + hour * 0.6)
    const value = Math.max(4, Math.min(97, Math.round(base + peak + lunch + wave)))
    cells.push({ row: day, col: hour, value })
  }
}
</script>

<template>
  <div class="hw-scope @container p-4 pb-3">
    <div class="min-w-0">
      <h2 class="text-[15px] font-semibold">
        CPU Load Heatmap
      </h2>
      <p class="mt-0.5 text-xs text-muted-foreground">
        CPU load (%) by weekday and hour
      </p>
    </div>

    <div class="mt-2">
      <Heatmap
        :cells="cells"
        :row-labels="days"
        :col-labels="hours"
        unit="%"
        :max="100"
        :min="0"
        label="Heatmap of hourly CPU load in percent from Monday to Sunday between 08 and 19 o'clock"
      />
    </div>

    <p class="mt-1 text-center text-[10.5px] text-muted-foreground">
      Synthetic week · hover a cell for the exact load.
    </p>
  </div>
</template>
