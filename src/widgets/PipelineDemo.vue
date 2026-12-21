<script setup lang="ts">
import PipelineDiagram from '@/components/diagram/PipelineDiagram.vue'
import type { PipelineCell, PipelineRow, PipelineStage } from '@/components/diagram/pipeline'

const stages: PipelineStage[] = [
  { id: 'IF', label: 'IF', color: '#3b6fe0' },
  { id: 'ID', label: 'ID', color: '#2f9465' },
  { id: 'EX', label: 'EX', color: '#7b5cd6' },
  { id: 'MEM', label: 'MEM', color: '#c25a3a' },
  { id: 'WB', label: 'WB', color: '#5b6b7a' },
]

function cell(cycle: number, stage: string, state?: PipelineCell['state']): PipelineCell {
  return state ? { cycle, stage, state } : { cycle, stage }
}

const rows: PipelineRow[] = [
  {
    id: 'lw',
    label: 'lw r1',
    cells: [cell(1, 'IF'), cell(2, 'ID'), cell(3, 'EX'), cell(4, 'MEM'), cell(5, 'WB')],
  },
  {
    id: 'add',
    label: 'add r3',
    cells: [
      cell(2, 'IF'),
      cell(3, 'ID'),
      cell(4, 'ID', 'stall'),
      cell(5, 'EX'),
      cell(6, 'MEM'),
      cell(7, 'WB'),
    ],
  },
  {
    id: 'sub',
    label: 'sub r5',
    cells: [
      cell(3, 'IF'),
      cell(4, 'IF', 'stall'),
      cell(5, 'ID'),
      cell(6, 'EX'),
      cell(7, 'MEM'),
      cell(8, 'WB'),
    ],
  },
  {
    id: 'and',
    label: 'and r6',
    cells: [cell(5, 'IF'), cell(6, 'ID'), cell(7, 'EX'), cell(8, 'MEM'), cell(9, 'WB')],
  },
  {
    id: 'or',
    label: 'or r7',
    cells: [cell(6, 'IF'), cell(7, 'ID'), cell(8, 'EX'), cell(9, 'MEM'), cell(10, 'WB')],
  },
]
</script>

<template>
  <div class="hw-scope @container p-4 pb-3">
    <div class="min-w-0">
      <h2 class="text-[15px] font-semibold">
        Five-Stage Pipeline
      </h2>
      <p class="mt-0.5 text-xs text-muted-foreground">
        Load-use hazard on r1 freezes IF and ID for one cycle; forwarding covers the rest
      </p>
    </div>

    <div class="mt-3">
      <PipelineDiagram
        :stages="stages"
        :rows="rows"
        :cycles="10"
        :highlight-cycle="4"
        label="Five-stage pipeline timing diagram for lw, add, sub, and, or with a load-use stall at cycle 4"
      />
    </div>

    <p class="mt-2 text-[11px] leading-snug text-muted-foreground">
      The load writes r1 at the end of MEM (clock 4), so add holds in ID for one cycle while sub is held in IF.
      From clock 5 on, results move forward between stages without further stalls.
    </p>
  </div>
</template>
