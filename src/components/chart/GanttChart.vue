<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import type { GanttMarker, GanttRow, GanttSegment } from './gantt'

const props = withDefaults(defineProps<{
  rows: GanttRow[]
  segments: GanttSegment[]
  domain?: [number, number]
  ticks?: number[]
  markers?: GanttMarker[]
  now?: number
  rowHeight?: number
  label?: string
}>(), {
  markers: () => ([]),
  rowHeight: 0,
  label: 'Gantt chart',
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
const rowH = computed(() => props.rowHeight || (compact.value ? 24 : 30))
const trackH = computed(() => compact.value ? 16 : 19)
const fontTick = computed(() => compact.value ? 8.5 : 9.5)
const fontSegment = computed(() => compact.value ? 8.5 : 9.5)
const fontRow = computed(() => compact.value ? 9.5 : 10.5)

const domain = computed<[number, number]>(() => {
  if (props.domain && Number.isFinite(props.domain[0]) && Number.isFinite(props.domain[1]) && props.domain[1] > props.domain[0]) {
    return props.domain
  }
  const times: number[] = []
  for (const seg of props.segments) {
    if (Number.isFinite(seg.start)) times.push(seg.start)
    if (Number.isFinite(seg.end)) times.push(seg.end)
  }
  for (const marker of props.markers) {
    if (Number.isFinite(marker.time)) times.push(marker.time)
  }
  if (times.length === 0) return [0, 1]
  const min = Math.min(...times)
  const max = Math.max(...times)
  if (max <= min) return [min, min + 1]
  return [min, max]
})

const resolvedTicks = computed<number[]>(() => {
  if (props.ticks?.length) return props.ticks.filter(Number.isFinite)
  const [min, max] = domain.value
  const span = max - min
  const step = span <= 4 ? 0.5 : span <= 8 ? 1 : span <= 16 ? 2 : span <= 30 ? 5 : span <= 60 ? 10 : 20
  const out: number[] = []
  const first = Math.ceil(min / step) * step
  for (let value = first; value <= max + 1e-9; value += step) out.push(Number(value.toFixed(6)))
  const last = out[out.length - 1]
  if (last !== undefined && last < max - 1e-9 && max - last >= step * 0.5 - 1e-9) {
    out.push(Number(max.toFixed(6)))
  }
  return out
})

const maxLabelLen = computed(() => Math.max(1, ...props.rows.map(row => (row.label ?? row.id).length)))
const gutter = computed(() => compact.value
  ? Math.min(72, Math.max(26, maxLabelLen.value * 5.4 + 12))
  : Math.min(94, Math.max(34, maxLabelLen.value * 6.2 + 16)))

const hasMarkerLabels = computed(() => props.markers.some(marker => marker.label))
const padTop = computed(() => hasMarkerLabels.value ? 16 : 6)
const padBottom = 20
const left = computed(() => gutter.value + (compact.value ? 4 : 8))
const right = computed(() => compact.value ? 10 : 14)
const plotW = computed(() => Math.max(40, width.value - left.value - right.value))
const rowsH = computed(() => props.rows.length * rowH.value)
const chartHeight = computed(() => padTop.value + rowsH.value + padBottom)

function xScale(time: number): number {
  const [min, max] = domain.value
  const t = (time - min) / (max - min)
  return left.value + Math.min(1, Math.max(0, t)) * plotW.value
}

function formatTick(value: number): string {
  if (Number.isInteger(value)) return String(value)
  return value.toFixed(1).replace(/\.0$/, '')
}

function tickAnchor(x: number): 'start' | 'middle' | 'end' {
  if (x < left.value + 9) return 'start'
  if (x > left.value + plotW.value - 9) return 'end'
  return 'middle'
}

const rowIndex = computed(() => new Map(props.rows.map((row, index) => [row.id, index])))

interface PlacedSegment {
  segment: GanttSegment
  x: number
  y: number
  width: number
  height: number
  centerX: number
  centerY: number
  showLabel: boolean
  tooltip: string
  color: string
  textColor: string
}

const placedSegments = computed<PlacedSegment[]>(() => {
  const out: PlacedSegment[] = []
  const track = trackH.value
  for (const segment of props.segments) {
    const index = rowIndex.value.get(segment.row)
    if (index === undefined) continue
    const a = Math.min(segment.start, segment.end)
    const b = Math.max(segment.start, segment.end)
    if (!Number.isFinite(a) || !Number.isFinite(b) || b <= a) continue
    const x1 = xScale(a)
    const x2 = xScale(b)
    const x = x1
    const w = Math.max(1, x2 - x1)
    const trackTop = padTop.value + index * rowH.value + (rowH.value - track) / 2
    const y = trackTop + 1
    const h = track - 2
    const label = segment.label ?? ''
    const rowLabel = props.rows[index]?.label ?? segment.row
    out.push({
      segment,
      x,
      y,
      width: w,
      height: h,
      centerX: x + w / 2,
      centerY: y + h / 2,
      showLabel: label.length > 0 && w >= label.length * fontSegment.value * 0.64 + 8,
      tooltip: `${rowLabel}: ${label || segment.row} · ${formatTick(a)}–${formatTick(b)}`,
      color: segment.color ?? 'var(--h-acc)',
      textColor: segment.textColor ?? '#ffffff',
    })
  }
  return out
})

const markers = computed(() => props.markers.map((marker, index) => ({
  marker,
  key: `${marker.time}-${index}`,
  x: xScale(marker.time),
  color: marker.color ?? 'var(--h-fg)',
})))

const cursor = computed(() => {
  if (props.now === undefined || !Number.isFinite(props.now)) return null
  return { x: xScale(props.now) }
})
</script>

<template>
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

      <g>
        <rect
          v-for="(row, index) in rows"
          :key="`track-${row.id}`"
          :x="left"
          :y="padTop + index * rowH + (rowH - trackH) / 2"
          :width="plotW"
          :height="trackH"
          rx="4"
          fill="var(--h-panel)"
        />
      </g>

      <g>
        <template v-for="tick in resolvedTicks" :key="`tick-${tick}`">
          <line
            :x1="xScale(tick)"
            :y1="padTop"
            :x2="xScale(tick)"
            :y2="padTop + rowsH"
            stroke="var(--h-mut)"
            stroke-width="1"
            stroke-opacity="0.28"
          />
        </template>
      </g>

      <g>
        <template v-for="(row, index) in rows" :key="`row-label-${row.id}`">
          <text
            :x="gutter - 4"
            :y="padTop + index * rowH + rowH / 2 + fontRow * 0.35"
            text-anchor="end"
            fill="var(--h-fg)"
            fill-opacity="0.8"
            :font-size="fontRow"
            font-weight="600"
          >
            {{ row.label ?? row.id }}
          </text>
        </template>
      </g>

      <g>
        <template v-for="item in placedSegments" :key="`seg-${item.segment.id ?? `${item.segment.row}-${item.segment.start}`}`">
          <rect
            :x="item.x"
            :y="item.y"
            :width="item.width"
            :height="item.height"
            rx="3"
            :fill="item.color"
          >
            <title>{{ item.tooltip }}</title>
          </rect>
          <text
            v-if="item.showLabel"
            :x="item.centerX"
            :y="item.centerY + fontSegment * 0.35"
            text-anchor="middle"
            :fill="item.textColor"
            :font-size="fontSegment"
            font-weight="600"
          >
            {{ item.segment.label }}
          </text>
        </template>
      </g>

      <g>
        <template v-for="item in markers" :key="`marker-${item.key}`">
          <line
            :x1="item.x"
            :y1="padTop - 2"
            :x2="item.x"
            :y2="padTop + rowsH + 2"
            :stroke="item.color"
            stroke-width="1.1"
            stroke-opacity="0.55"
            stroke-dasharray="3 3"
          />
          <text
            v-if="item.marker.label"
            :x="item.x"
            :y="padTop - 7"
            :text-anchor="tickAnchor(item.x)"
            fill="var(--h-mut)"
            :font-size="compact ? 8.5 : 9"
          >
            {{ item.marker.label }}
          </text>
        </template>
      </g>

      <g v-if="cursor">
        <line
          :x1="cursor.x"
          :y1="padTop - 3"
          :x2="cursor.x"
          :y2="padTop + rowsH + 1"
          stroke="var(--h-acc)"
          stroke-width="1.6"
        />
        <circle :cx="cursor.x" :cy="padTop - 3" r="3" fill="var(--h-acc)" />
      </g>

      <g>
        <line
          :x1="left"
          :y1="chartHeight - 16"
          :x2="left + plotW"
          :y2="chartHeight - 16"
          stroke="var(--h-bd)"
          stroke-width="1"
        />
        <template v-for="tick in resolvedTicks" :key="`tick-label-${tick}`">
          <line
            :x1="xScale(tick)"
            :y1="chartHeight - 16"
            :x2="xScale(tick)"
            :y2="chartHeight - 13"
            stroke="var(--h-bd)"
            stroke-width="1"
          />
          <text
            :x="xScale(tick)"
            :y="chartHeight - 4"
            :text-anchor="tickAnchor(xScale(tick))"
            fill="var(--h-mut)"
            :font-size="fontTick"
          >
            {{ formatTick(tick) }}
          </text>
        </template>
      </g>
    </svg>
  </div>
</template>
