<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import type { PipelineRow, PipelineStage } from './pipeline'

const props = withDefaults(defineProps<{
  stages: PipelineStage[]
  rows: PipelineRow[]
  cycles?: number
  highlightCycle?: number
  showLegend?: boolean
  label?: string
}>(), {
  cycles: 0,
  showLegend: true,
  label: 'Pipeline diagram',
})

const host = ref<HTMLDivElement | null>(null)
const width = ref(420)
let observer: ResizeObserver | null = null

onMounted(() => {
  measure()
  const el = host.value
  if (!el) return
  observer = new ResizeObserver(measure)
  observer.observe(el)
  window.addEventListener('resize', measure)
})

onBeforeUnmount(() => {
  observer?.disconnect()
  window.removeEventListener('resize', measure)
})

function measure() {
  const el = host.value
  if (!el) return
  const w = el.clientWidth
  if (w) width.value = Math.max(220, Math.round(w))
}

const compact = computed(() => width.value < 480)
const rowH = computed(() => compact.value ? 22 : 28)
const cellFont = computed(() => compact.value ? 8 : 9)
const rowFont = computed(() => compact.value ? 9.5 : 10.5)
const headerH = 19
const bottomPad = 4

const cycleCount = computed(() => {
  if (props.cycles > 0) return props.cycles
  let maxCycle = 1
  for (const row of props.rows) {
    for (const cell of row.cells) {
      if (Number.isFinite(cell.cycle)) maxCycle = Math.max(maxCycle, cell.cycle)
    }
  }
  return maxCycle
})

const maxLabelLen = computed(() => Math.max(1, ...props.rows.map(row => (row.label ?? row.id).length)))
const gutter = computed(() => compact.value
  ? Math.min(72, Math.max(24, maxLabelLen.value * 5.2 + 10))
  : Math.min(116, Math.max(32, maxLabelLen.value * 6.0 + 14)))

const left = computed(() => gutter.value + (compact.value ? 4 : 8))
const right = computed(() => compact.value ? 6 : 10)
const plotW = computed(() => Math.max(60, width.value - left.value - right.value))
const colW = computed(() => plotW.value / cycleCount.value)
const rowsH = computed(() => props.rows.length * rowH.value)
const chartHeight = computed(() => headerH + rowsH.value + bottomPad)

const uid = `pipe-${Math.random().toString(36).slice(2, 9)}`
const scale = new Map(props.stages.map(stage => [stage.id, stage]))

interface PlacedCell {
  key: string
  x: number
  y: number
  w: number
  h: number
  cx: number
  cy: number
  label: string
  showLabel: boolean
  state: 'normal' | 'stall' | 'bubble' | 'flush'
  fill: string
  fillOpacity: number
  stroke: string
  strokeOpacity: number
  strokeWidth: number
  dash: string
  textFill: string
  textOpacity: number
  tooltip: string
}

const placedCells = computed<PlacedCell[]>(() => {
  const out: PlacedCell[] = []
  const rh = rowH.value
  const cw = colW.value
  props.rows.forEach((row, rowIndex) => {
    const rowLabel = row.label ?? row.id
    for (const cell of row.cells) {
      if (!Number.isFinite(cell.cycle) || cell.cycle < 1) continue
      const col = Math.min(cycleCount.value, Math.floor(cell.cycle)) - 1
      const stage = scale.get(cell.stage)
      const state = cell.state ?? 'normal'
      const x = left.value + col * cw + 1
      const y = headerH + rowIndex * rh + 2
      const w = Math.max(2, cw - 2)
      const h = rh - 4
      const stageColor = stage?.color ?? 'var(--h-acc)'
      let fill = stageColor
      let fillOpacity = 1
      let stroke = stageColor
      let strokeOpacity = 0
      let strokeWidth = 0
      let dash = ''
      let textFill = stage?.textColor ?? '#ffffff'
      let textOpacity = 1
      let label = cell.label ?? stage?.label ?? stage?.id ?? cell.stage
      if (state === 'stall') {
        fill = `url(#${uid}-stall-hatch)`
        fillOpacity = 1
        stroke = '#c9821c'
        strokeOpacity = 0.9
        strokeWidth = 1.1
        dash = '3 2'
        textFill = '#8a560a'
      } else if (state === 'bubble') {
        fill = 'none'
        fillOpacity = 0
        stroke = 'var(--h-mut)'
        strokeOpacity = 0.55
        strokeWidth = 1
        dash = '3 2'
        textFill = 'var(--h-mut)'
        label = cell.label ?? 'bubble'
      } else if (state === 'flush') {
        fill = '#d65f7c'
        fillOpacity = 0.14
        stroke = '#d65f7c'
        strokeOpacity = 0.8
        strokeWidth = 1.1
        dash = '3 2'
        textFill = '#c24d6c'
      }
      out.push({
        key: `${row.id}-${cell.cycle}-${cell.stage}-${cell.state ?? 'normal'}`,
        x,
        y,
        w,
        h,
        cx: x + w / 2,
        cy: y + h / 2,
        label,
        showLabel: label.length > 0 && w >= label.length * cellFont.value * 0.58 + 4,
        state,
        fill,
        fillOpacity,
        stroke,
        strokeOpacity,
        strokeWidth,
        dash,
        textFill,
        textOpacity,
        tooltip: `${rowLabel} · ${stage?.label ?? cell.stage} · cycle ${cell.cycle}${state !== 'normal' ? ` (${state})` : ''}`,
      })
    }
  })
  return out
})

const hasStall = computed(() => placedCells.value.some(cell => cell.state === 'stall'))
const hasBubble = computed(() => placedCells.value.some(cell => cell.state === 'bubble'))
const hasFlush = computed(() => placedCells.value.some(cell => cell.state === 'flush'))

const cycleNumbers = computed(() => Array.from({ length: cycleCount.value }, (_, index) => index + 1))

</script>

<template>
  <div class="w-full">
    <div ref="host" class="w-full">
      <svg
        :width="width"
        :height="chartHeight"
        :viewBox="`0 0 ${width} ${chartHeight}`"
        class="block w-full"
        role="img"
        :aria-label="label"
      >
        <title>{{ label }}</title>
        <defs>
          <pattern
            :id="`${uid}-stall-hatch`"
            width="5"
            height="5"
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(45)"
          >
            <rect width="5" height="5" fill="#c9821c" fill-opacity="0.10" />
            <line x1="0" y1="0" x2="0" y2="5" stroke="#c9821c" stroke-opacity="0.36" stroke-width="1" />
          </pattern>
        </defs>

        <g>
          <template v-for="cycle in cycleNumbers" :key="`cycle-${cycle}`">
            <text
              :x="left + (cycle - 0.5) * colW"
              :y="headerH - 7"
              text-anchor="middle"
              :fill="highlightCycle === cycle ? 'var(--h-fg)' : 'var(--h-mut)'"
              :fill-opacity="highlightCycle === cycle ? 1 : 0.85"
              :font-size="compact ? 8.5 : 9.5"
              :font-weight="highlightCycle === cycle ? 700 : 500"
            >
              {{ cycle }}
            </text>
          </template>
        </g>

        <g>
          <template v-for="(row, index) in rows" :key="`row-${row.id}`">
            <text
              :x="gutter"
              :y="headerH + index * rowH + rowH / 2 + rowFont * 0.35"
              text-anchor="end"
              fill="var(--h-fg)"
              fill-opacity="0.85"
              :font-size="rowFont"
              font-weight="600"
            >
              {{ row.label ?? row.id }}
            </text>
          </template>
        </g>

        <g>
          <template v-for="item in placedCells" :key="item.key">
            <rect
              :x="item.x"
              :y="item.y"
              :width="item.w"
              :height="item.h"
              rx="3"
              :fill="item.fill"
              :fill-opacity="item.fillOpacity"
              :stroke="item.stroke"
              :stroke-opacity="item.strokeOpacity"
              :stroke-width="item.strokeWidth"
              :stroke-dasharray="item.dash"
            >
              <title>{{ item.tooltip }}</title>
            </rect>
            <text
              v-if="item.showLabel"
              :x="item.cx"
              :y="item.cy + cellFont * 0.35"
              text-anchor="middle"
              :fill="item.textFill"
              :fill-opacity="item.textOpacity"
              :font-size="cellFont"
              font-weight="600"
            >
              {{ item.label }}
            </text>
          </template>
        </g>
      </svg>
    </div>

    <div
      v-if="showLegend"
      class="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10.5px] text-muted-foreground"
    >
      <span
        v-for="stage in stages"
        :key="stage.id"
        class="inline-flex items-center gap-1"
      >
        <span
          class="inline-block h-2 w-2 rounded-[2px]"
          :style="{ backgroundColor: stage.color ?? 'var(--h-acc)' }"
        />
        {{ stage.label ?? stage.id }}
      </span>
      <span v-if="hasStall" class="inline-flex items-center gap-1">
        <span
          class="inline-block h-2 w-2 rounded-[2px] border border-dashed border-[#c9821c]"
          style="background-image: repeating-linear-gradient(45deg, rgba(201,130,28,0.45) 0 1px, rgba(201,130,28,0.1) 1px 4px)"
        />
        stalled
      </span>
      <span v-if="hasBubble" class="inline-flex items-center gap-1">
        <span class="inline-block h-2 w-2 rounded-[2px] border border-dashed border-muted-foreground/60" />
        bubble
      </span>
      <span v-if="hasFlush" class="inline-flex items-center gap-1">
        <span class="inline-block h-2 w-2 rounded-[2px] border border-dashed border-[#d65f7c] bg-[#d65f7c]/15" />
        flushed
      </span>
    </div>
  </div>
</template>
