<script setup lang="ts">
import { computed } from 'vue'
import GanttChart from '@/components/chart/GanttChart.vue'
import type { GanttRow, GanttSegment } from '@/components/chart/gantt'

interface Process {
  id: string
  burst: number
  color: string
}

const quantum = 3
const processes: Process[] = [
  { id: 'P1', burst: 7, color: '#4f7cff' },
  { id: 'P2', burst: 4, color: '#c9821c' },
  { id: 'P3', burst: 2, color: '#2f9465' },
]

const simulation = (() => {
  const queue = processes.map(process => ({ ...process, remaining: process.burst }))
  const cpuSegments: GanttSegment[] = []
  const processSegments: Record<string, GanttSegment[]> = {}
  const completion: Record<string, number> = {}
  for (const process of processes) processSegments[process.id] = []
  let time = 0
  while (queue.length) {
    const process = queue.shift()!
    const run = Math.min(quantum, process.remaining)
    const start = time
    const end = time + run
    const segment: GanttSegment = {
      id: `cpu-${start}-${process.id}`,
      row: 'cpu',
      start,
      end,
      label: process.id,
      color: process.color,
    }
    cpuSegments.push(segment)
    processSegments[process.id]!.push({
      id: `row-${start}-${process.id}`,
      row: process.id,
      start,
      end,
      color: process.color,
    })
    process.remaining -= run
    time = end
    if (process.remaining > 0) queue.push(process)
    else completion[process.id] = end
  }
  return { cpuSegments, processSegments, completion, total: time }
})()

const rows: GanttRow[] = [
  { id: 'cpu', label: 'CPU' },
  ...processes.map(process => ({ id: process.id, label: process.id })),
]

const segments = computed<GanttSegment[]>(() => [
  ...simulation.cpuSegments,
  ...processes.flatMap(process => simulation.processSegments[process.id] ?? []),
])

const averageWait = processes.reduce((sum, process) => {
  const done = simulation.completion[process.id] ?? 0
  return sum + (done - process.burst)
}, 0) / processes.length
</script>

<template>
  <div class="hw-scope @container p-4 pb-3">
    <div class="min-w-0">
      <h2 class="text-[15px] font-semibold">
        Round Robin Scheduling
      </h2>
      <p class="mt-0.5 text-xs text-muted-foreground">
        Quantum 3 · three processes ready at t = 0
      </p>
    </div>

    <div class="mt-3">
      <GanttChart
        :rows="rows"
        :segments="segments"
        label="Round robin schedule for P1 burst 7, P2 burst 4, P3 burst 2 with quantum 3"
      />
    </div>

    <div class="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[11px] text-muted-foreground">
      <span
        v-for="process in processes"
        :key="process.id"
        class="inline-flex items-center gap-1.5"
      >
        <span
          class="inline-block h-2 w-2 rounded-full"
          :style="{ backgroundColor: process.color }"
        />
        <span class="font-medium text-foreground">{{ process.id }}</span>
        <span>burst {{ process.burst }}</span>
      </span>
      <span class="ml-auto tabular-nums">
        avg wait <span class="font-medium text-foreground">{{ averageWait.toFixed(2) }}</span>
      </span>
    </div>
  </div>
</template>
