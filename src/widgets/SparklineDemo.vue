<script setup lang="ts">
import KpiCard from '@/components/chart/KpiCard.vue'
import Sparkline from '@/components/chart/Sparkline.vue'

const cpu = [28, 31, 29, 35, 33, 38, 36, 40, 37, 41, 39, 43, 40, 42]
const memory = [58, 60, 61, 62, 63, 65, 64, 66, 67, 66, 67, 68, 68, 68]
const latency = [230, 225, 238, 221, 214, 219, 208, 204, 198, 201, 193, 190, 188, 184]
</script>

<template>
  <div class="hw-scope @container p-4 pb-3">
    <div class="min-w-0">
      <h2 class="text-[15px] font-semibold">
        Metrics at a Glance
      </h2>
      <p class="mt-0.5 text-xs text-muted-foreground">
        KPI cards with sparklines — synthetic two-week window
      </p>
    </div>

    <div class="mt-2.5 grid grid-cols-1 gap-2 @min-[320px]:grid-cols-2 @min-[560px]:grid-cols-3">
      <KpiCard
        label="CPU load"
        value="42"
        unit="%"
        delta="+6.2%"
        delta-tone="bad"
        hint="vs. last week"
        color="var(--h-acc)"
      >
        <Sparkline :points="cpu" color="var(--h-acc)" :height="42" label="CPU load trend over the last 14 days" />
      </KpiCard>

      <KpiCard
        label="Memory"
        value="68"
        unit="%"
        delta="+2.1%"
        delta-tone="bad"
        hint="vs. last week"
        color="#e0a43e"
      >
        <Sparkline :points="memory" color="#e0a43e" :height="42" label="Memory usage trend over the last 14 days" />
      </KpiCard>

      <KpiCard
        class="@min-[320px]:col-span-2 @min-[560px]:col-span-1"
        label="Latency"
        value="184"
        unit="ms"
        delta="-12 ms"
        delta-tone="good"
        hint="p95 · vs. last week"
        color="#3aa87a"
      >
        <Sparkline :points="latency" color="#3aa87a" :height="42" label="p95 latency trend over the last 14 days" />
      </KpiCard>
    </div>

    <p class="mt-2 text-[10.5px] text-muted-foreground">
      Trend lines show direction; headline values are the current reading.
    </p>
  </div>
</template>
