<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { formatNumber } from '@/lib/format'
import type { HeatmapCell } from './heatmap'

const props = withDefaults(defineProps<{
  cells: HeatmapCell[]
  rowLabels?: string[]
  colLabels?: string[]
  min?: number
  max?: number
  showValues?: boolean
  showLegend?: boolean
  unit?: string
  color?: string
  maxCellSize?: number
  cellGap?: number
  formatValue?: (value: number) => string
  label?: string
}>(), {
  rowLabels: () => [],
  colLabels: () => [],
  showValues: false,
  showLegend: true,
  unit: '',
  color: 'var(--h-acc)',
  maxCellSize: 36,
  cellGap: 2,
  label: 'Heatmap',
})

const host = ref<HTMLDivElement | null>(null)
const svg = ref<SVGSVGElement | null>(null)
const width = ref(600)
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
const rowFont = computed(() => compact.value ? 9.5 : 10.5)
const colFont = computed(() => compact.value ? 8.5 : 9.5)

const validCells = computed(() => props.cells.filter(c => Number.isFinite(c.value) && c.row >= 0 && c.col >= 0))

const rows = computed(() => Math.max(
  props.rowLabels?.length ?? 0,
  ...validCells.value.map(c => c.row + 1),
  1,
))

const cols = computed(() => Math.max(
  props.colLabels?.length ?? 0,
  ...validCells.value.map(c => c.col + 1),
  1,
))

const hasRowLabels = computed(() => (props.rowLabels?.length ?? 0) > 0)
const hasColLabels = computed(() => (props.colLabels?.length ?? 0) > 0)

const labelW = computed(() => {
  if (!hasRowLabels.value) return 4
  let longest = 0
  for (const label of props.rowLabels ?? []) longest = Math.max(longest, label.length)
  const raw = longest * rowFont.value * 0.62 + 8
  return Math.min(compact.value ? 62 : 84, Math.max(compact.value ? 26 : 34, raw))
})

const topPad = computed(() => hasColLabels.value ? colFont.value + 7 : 2)
const gap = computed(() => Math.max(0, props.cellGap))

const cellSize = computed(() => {
  const avail = Math.max(40, width.value - labelW.value - 4)
  const fit = (avail - gap.value * (cols.value - 1)) / cols.value
  return Math.max(7, Math.min(props.maxCellSize, fit))
})

const gridW = computed(() => cols.value * cellSize.value + gap.value * (cols.value - 1))
const gridH = computed(() => rows.value * cellSize.value + gap.value * (rows.value - 1))
const svgW = computed(() => Math.round(labelW.value + gridW.value + 4))
const svgH = computed(() => Math.round(topPad.value + gridH.value + 4))

const lo = computed(() => {
  if (props.min !== undefined) return props.min
  if (!validCells.value.length) return 0
  return Math.min(...validCells.value.map(c => c.value))
})

const hi = computed(() => {
  if (props.max !== undefined) return props.max
  if (!validCells.value.length) return 1
  return Math.max(...validCells.value.map(c => c.value))
})

function intensity(value: number): number {
  const span = hi.value - lo.value
  const t = span > 0 ? Math.min(1, Math.max(0, (value - lo.value) / span)) : 0.5
  return 0.18 + 0.82 * t
}

const renderedCells = computed(() => {
  const size = cellSize.value
  const g = gap.value
  return validCells.value.map((cell, index) => ({
    cell,
    index,
    x: labelW.value + cell.col * (size + g),
    y: topPad.value + cell.row * (size + g),
    size,
    opacity: intensity(cell.value),
  }))
})

const colLabelX = (col: number) => labelW.value + col * (cellSize.value + gap.value) + cellSize.value / 2
const rowLabelY = (row: number) => topPad.value + row * (cellSize.value + gap.value) + cellSize.value / 2 + 3.3

const fmtValue = computed(() => props.formatValue ?? ((value: number) => formatNumber(value, 1)))

const hoverIndex = ref<number | null>(null)

const hovered = computed(() => {
  if (hoverIndex.value === null) return null
  return renderedCells.value[hoverIndex.value] ?? null
})

const tooltip = computed(() => {
  const item = hovered.value
  if (!item) return null
  const cell = item.cell
  const rowText = props.rowLabels?.[cell.row] ?? `Row ${cell.row + 1}`
  const colText = props.colLabels?.[cell.col] ?? `Col ${cell.col + 1}`
  const lines: Array<{ text: string, bold?: boolean, muted?: boolean }> = []
  if (cell.label) lines.push({ text: cell.label, bold: true })
  lines.push({ text: `${rowText} · ${colText}`, muted: true })
  lines.push({
    text: `${fmtValue.value(cell.value)}${props.unit ? ` ${props.unit}` : ''}`,
    bold: !cell.label,
  })
  const boxW = Math.min(svgW.value - 8, Math.max(86, Math.max(...lines.map(l => l.text.length * (l.bold ? 6.2 : 5.8))) + 18))
  const boxH = 12 + lines.length * 13
  let left = item.x + item.size + 8
  if (left + boxW > svgW.value - 4) left = item.x - 8 - boxW
  left = Math.min(Math.max(4, left), Math.max(4, svgW.value - boxW - 4))
  let top = item.y - 4
  if (top + boxH > svgH.value - 2) top = svgH.value - boxH - 2
  top = Math.min(Math.max(2, top), Math.max(2, svgH.value - boxH - 2))
  return { lines, boxW, boxH, left, top, boxX: item.x, boxY: item.y, boxSize: item.size }
})

function onPointerMove(event: PointerEvent) {
  const rect = svg.value?.getBoundingClientRect()
  if (!rect) return
  const px = ((event.clientX - rect.left) / rect.width) * svgW.value
  const py = ((event.clientY - rect.top) / rect.height) * svgH.value
  const relX = px - labelW.value
  const relY = py - topPad.value
  if (relX < 0 || relY < 0 || relX > gridW.value || relY > gridH.value) {
    hoverIndex.value = null
    return
  }
  const step = cellSize.value + gap.value
  const col = Math.floor(relX / step)
  const row = Math.floor(relY / step)
  if (col < 0 || col >= cols.value || row < 0 || row >= rows.value) {
    hoverIndex.value = null
    return
  }
  const withinX = relX - col * step
  const withinY = relY - row * step
  if (withinX > cellSize.value || withinY > cellSize.value) {
    hoverIndex.value = null
    return
  }
  const index = renderedCells.value.findIndex(item => item.cell.row === row && item.cell.col === col)
  hoverIndex.value = index >= 0 ? index : null
}
</script>

<template>
  <div ref="host" class="relative w-full select-none">
    <svg
      ref="svg"
      :width="svgW"
      :height="svgH"
      :viewBox="`0 0 ${svgW} ${svgH}`"
      class="mx-auto block"
      role="img"
      :aria-label="label"
      @pointermove="onPointerMove"
      @pointerleave="hoverIndex = null"
    >
      <title>{{ label }}</title>

      <g v-if="hasColLabels">
        <template v-for="(labelText, col) in colLabels" :key="`col-${col}`">
          <text
            :x="colLabelX(col)"
            :y="topPad - 5"
            text-anchor="middle"
            fill="var(--h-mut)"
            :font-size="colFont"
            font-weight="500"
          >
            {{ labelText }}
          </text>
        </template>
      </g>

      <g v-if="hasRowLabels">
        <template v-for="(labelText, row) in rowLabels" :key="`row-${row}`">
          <text
            :x="labelW - 7"
            :y="rowLabelY(row)"
            text-anchor="end"
            fill="var(--h-fg)"
            :font-size="rowFont"
            font-weight="500"
          >
            {{ labelText }}
          </text>
        </template>
      </g>

      <g>
        <template v-for="item in renderedCells" :key="`cell-${item.cell.row}-${item.cell.col}`">
          <rect
            :x="item.x"
            :y="item.y"
            :width="item.size"
            :height="item.size"
            :rx="Math.min(4, item.size * 0.2)"
            :fill="color"
            :fill-opacity="item.opacity"
          />
          <text
            v-if="showValues && item.size >= 20"
            :x="item.x + item.size / 2"
            :y="item.y + item.size / 2 + 3.2"
            text-anchor="middle"
            fill="var(--h-fg)"
            :font-size="compact ? 8.5 : 9.5"
            font-weight="500"
            pointer-events="none"
          >
            {{ fmtValue(item.cell.value) }}
          </text>
        </template>
      </g>

      <template v-if="hovered">
        <rect
          :x="hovered.x - 0.5"
          :y="hovered.y - 0.5"
          :width="hovered.size + 1"
          :height="hovered.size + 1"
          :rx="Math.min(4, hovered.size * 0.2) + 0.5"
          fill="none"
          stroke="var(--h-fg)"
          stroke-width="1.6"
          pointer-events="none"
        />
      </template>

      <g v-if="tooltip" :transform="`translate(${tooltip.left} ${tooltip.top})`" pointer-events="none">
        <rect
          :width="tooltip.boxW"
          :height="tooltip.boxH"
          rx="6"
          fill="var(--h-panel)"
          stroke="var(--h-bd)"
        />
        <text
          v-for="(line, i) in tooltip.lines"
          :key="`t${i}`"
          x="9"
          :y="13 + i * 13"
          :fill="line.muted ? 'var(--h-mut)' : 'var(--h-fg)'"
          font-size="10"
          :font-weight="line.bold ? 600 : 400"
        >
          {{ line.text }}
        </text>
      </g>
    </svg>

    <div v-if="showLegend" class="mt-1.5 flex items-center justify-center gap-1.5 text-[10.5px] text-muted-foreground">
      <span class="mr-1">Less</span>
      <span
        v-for="level in 5"
        :key="`legend-${level}`"
        class="inline-block size-2.5 rounded-[2px]"
        :style="{ background: color, opacity: 0.18 + (level - 1) * 0.205 }"
      />
      <span class="ml-1">More</span>
    </div>
  </div>
</template>
