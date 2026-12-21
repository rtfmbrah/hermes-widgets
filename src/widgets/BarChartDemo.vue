<script setup lang="ts">
import { ref } from 'vue'
import BarChart from '@/components/chart/BarChart.vue'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { formatNumber } from '@/lib/format'

const stacked = ref(false)

const categories = ['Q1', 'Q2', 'Q3', 'Q4']
const series = [
  { name: 'Online', values: [42, 48, 55, 61] },
  { name: 'Retail', values: [30, 28, 32, 36] },
  { name: 'Partner', values: [12, 16, 18, 22] },
]

function setMode(value: unknown) {
  if (value === 'grouped' || value === 'stacked') stacked.value = value === 'stacked'
}

function formatY(value: number): string {
  return formatNumber(value, 0)
}

function formatValue(value: number): string {
  return `${formatNumber(value, 0)}k`
}
</script>

<template>
  <div class="hw-scope @container p-4 pb-3">
    <div class="flex flex-wrap items-start justify-between gap-2">
      <div class="min-w-0">
        <h2 class="text-[15px] font-semibold">
          Quarterly Revenue
        </h2>
        <p class="mt-0.5 text-xs text-muted-foreground">
          By sales channel, in k€ — grouped or stacked
        </p>
      </div>
      <ToggleGroup
        type="single"
        :model-value="stacked ? 'stacked' : 'grouped'"
        variant="outline"
        size="sm"
        aria-label="Bar layout"
        class="shrink-0"
        @update:model-value="setMode"
      >
        <ToggleGroupItem value="grouped">
          Grouped
        </ToggleGroupItem>
        <ToggleGroupItem value="stacked">
          Stacked
        </ToggleGroupItem>
      </ToggleGroup>
    </div>

    <div class="mt-3">
      <BarChart
        :categories="categories"
        :series="series"
        :stacked="stacked"
        :height="195"
        :format-y="formatY"
        :format-value="formatValue"
        aria-label="Quarterly revenue by sales channel"
      />
    </div>
  </div>
</template>
