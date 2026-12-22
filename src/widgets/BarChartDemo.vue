<script setup lang="ts">
import { computed, ref } from 'vue'
import BarChart from '@/components/chart/BarChart.vue'
import SegmentedControl from '@/components/controls/SegmentedControl.vue'
import { formatNumber } from '@/lib/format'

const layoutOptions: { value: 'grouped' | 'stacked'; label: string }[] = [
  { value: 'grouped', label: 'Grouped' },
  { value: 'stacked', label: 'Stacked' },
]

const stacked = ref(false)
const layout = computed<'grouped' | 'stacked'>({
  get: () => (stacked.value ? 'stacked' : 'grouped'),
  set: (value) => { stacked.value = value === 'stacked' },
})

const categories = ['Q1', 'Q2', 'Q3', 'Q4']
const series = [
  { name: 'Online', values: [42, 48, 55, 61] },
  { name: 'Retail', values: [30, 28, 32, 36] },
  { name: 'Partner', values: [12, 16, 18, 22] },
]

function formatY(value: number): string {
  return formatNumber(value, 0)
}

function formatValue(value: number): string {
  return `${formatNumber(value, 0)}k`
}
</script>

<template>
  <div class="hw-scope hw-widget">
    <div class="flex flex-wrap items-start justify-between gap-2">
      <div class="min-w-0">
        <h2 class="hw-title">
          Quarterly Revenue
        </h2>
        <p class="hw-lead">
          By sales channel, in k€ — grouped or stacked
        </p>
      </div>
      <SegmentedControl
        v-model="layout"
        :options="layoutOptions"
        aria-label="Bar layout"
        class="shrink-0"
      />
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
