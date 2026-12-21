<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { formatNumber } from '@/lib/format'

interface ScatterPoint {
  x: number
  y: number
  label?: string
  group?: string
  size?: number
  color?: string
}

interface ScatterGroup {
  id: string
  label?: string
  color?: string
}

const props = withDefaults(defineProps<{
  points: ScatterPoint[]
  groups?: ScatterGroup[]
  xDomain?: [number, number]
  yDomain?: [number, number]
  xLabel?: string
  yLabel?: string
  height?: number
  showLegend?: boolean
  trendline?: boolean
  hover?: boolean
  label?: string
}>(), {
  groups: () => [],
  height: 220,
  showLegend: true,
  trendline: false,
  hover: true,
  label: 'Scatter plot',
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

const palette = ['var(--h-acc)', '#e0a43e', '#3aa87a', '#4a9bd8', '#d65f7c']
const compact = computed(() => width.value < 480)

const groupList = computed<Array<{ id: string, label: string, color: string }>>(() => {
  const map = new Map<string, { id: string, label: string, color: string }>()
  for (const group of props.groups) {
    map.set(group.id, {
      id: group.id,
      label: group.label ?? group.id,
      color: group.color ?? palette[map.size % palette.length]!,
    })
  }
  for (const point of props.points) {
    if (!point.group || map.has(point.group)) continue
    map.set(point.group, {
      id: point.group,
      label: point.group,
      color: palette[map.size % palette.length]!,
    })
  }
  return [...map.values()]
})

const groupMap = computed(() => new Map(groupList.value.map(g => [g.id, g])))

function pointColor(point: ScatterPoint): string {
  if (point.color) return point.color
  if (point.group) return groupMap.value.get(point.group)?.color ?? 'var(--h-acc)'
  return 'var(--h-acc)'
}

const validPoints = computed(() => props.points.filter(p => Number.isFinite(p.x) && Number.isFinite(p.y)))

function niceStep(span: number, target: number): number {
  if (!Number.isFinite(span) || span <= 0) return 1
  const raw = span / Math.max(1, target)
  const magnitude = 10 ** Math.floor(Math.log10(raw))
  const normalized = raw / magnitude
  const step = normalized < 1.5 ? 1 : normalized < 3 ? 2 : normalized < 7 ? 5 : 10
  return step * magnitude
}

function autoDomain(values: number[], target: number): [number, number] {
  if (!values.length) return [0, 1]
  let lo = Math.min(...values)
  let hi = Math.max(...values)
  if (lo === hi) {
    const pad = Math.abs(lo) * 0.1 || 1
    lo -= pad
    hi += pad
  }
  const pad = (hi - lo) * 0.08
  lo -= pad
  hi += pad
  const step = niceStep(hi - lo, target)
  return [Math.floor(lo / step) * step, Math.ceil(hi / step) * step]
}

const xDomain = computed<[number, number]>(() => {
  if (props.xDomain && props.xDomain[1] > props.xDomain[0]) return props.xDomain
  return autoDomain(validPoints.value.map(p => p.x), compact.value ? 5 : 6)
})

const yDomain = computed<[number, number]>(() => {
  if (props.yDomain && props.yDomain[1] > props.yDomain[0]) return props.yDomain
  return autoDomain(validPoints.value.map(p => p.y), 5)
})

const pad = computed(() => ({
  l: props.yLabel ? 52 : 42,
  r: 14,
  t: 10,
  b: props.xLabel ? 34 : 24,
}))

const innerW = computed(() => Math.max(10, width.value - pad.value.l - pad.value.r))
const innerH = computed(() => Math.max(10, props.height - pad.value.t - pad.value.b))

function sx(v: number): number {
  const [lo, hi] = xDomain.value
  return pad.value.l + ((v - lo) / (hi - lo)) * innerW.value
}

function sy(v: number): number {
  const [lo, hi] = yDomain.value
  return pad.value.t + (1 - (v - lo) / (hi - lo)) * innerH.value
}

function buildTicks(min: number, max: number, target: number): number[] {
  const step = niceStep(max - min, target)
  const start = Math.ceil(min / step - 1e-9) * step
  const out: number[] = []
  for (let v = start; v <= max + step * 1e-6; v += step) {
    out.push(Math.abs(v) < step * 1e-6 ? 0 : Number(v.toFixed(10)))
  }
  return out
}

const xTicks = computed(() => buildTicks(xDomain.value[0], xDomain.value[1], compact.value ? 5 : 6))
const yTicks = computed(() => buildTicks(yDomain.value[0], yDomain.value[1], 5))

const clipId = `sp-clip-${Math.random().toString(36).slice(2, 9)}`

const fit = computed(() => {
  if (!props.trendline || validPoints.value.length < 2) return null
  const pts = validPoints.value
  const n = pts.length
  let sumX = 0
  let sumY = 0
  let sumXX = 0
  let sumXY = 0
  for (const p of pts) {
    sumX += p.x
    sumY += p.y
    sumXX += p.x * p.x
    sumXY += p.x * p.y
  }
  const denom = n * sumXX - sumX * sumX
  if (Math.abs(denom) < 1e-12) return null
  const slope = (n * sumXY - sumX * sumY) / denom
  const intercept = (sumY - slope * sumX) / n
  const [x0, x1] = xDomain.value
  const y0 = slope * x0 + intercept
  const y1 = slope * x1 + intercept
  return {
    x1: sx(x0),
    y1: sy(y0),
    x2: sx(x1),
    y2: sy(y1),
  }
})

const hoverIndex = ref<number | null>(null)

const hoverPoint = computed(() => {
  if (hoverIndex.value === null) return null
  const point = validPoints.value[hoverIndex.value]
  if (!point) return null
  return point
})

const tooltip = computed(() => {
  const point = hoverPoint.value
  if (!point) return null
  const lines: Array<{ text: string, bold?: boolean, muted?: boolean }> = []
  if (point.label) lines.push({ text: point.label, bold: true })
  const groupLabel = point.group ? groupMap.value.get(point.group)?.label : undefined
  if (groupLabel) lines.push({ text: groupLabel, muted: true })
  const xPrefix = props.xLabel ? `${props.xLabel}: ` : 'x: '
  const yPrefix = props.yLabel ? `${props.yLabel}: ` : 'y: '
  lines.push({ text: `${xPrefix}${formatNumber(point.x, 2)}` })
  lines.push({ text: `${yPrefix}${formatNumber(point.y, 2)}` })
  const boxW = Math.min(width.value - 8, Math.max(96, Math.max(...lines.map(l => l.text.length * (l.bold ? 6.3 : 5.8))) + 18))
  const boxH = 12 + lines.length * 13
  const px = sx(point.x)
  const py = sy(point.y)
  let left = px + 12
  if (left + boxW > width.value - 4) left = px - 12 - boxW
  left = Math.min(Math.max(4, left), Math.max(4, width.value - boxW - 4))
  let top = py - boxH - 10
  if (top < 2) top = py + 12
  top = Math.min(Math.max(2, top), Math.max(2, props.height - boxH - 2))
  return { point, lines, boxW, boxH, left, top, px, py }
})

const renderedPoints = computed(() =>
  validPoints.value.map((point, index) => ({
    point,
    index,
    px: sx(point.x),
    py: sy(point.y),
    color: pointColor(point),
    radius: Math.min(10, Math.max(2.5, point.size ?? (compact.value ? 3.8 : 4.4))),
    active: hoverIndex.value === index,
  })),
)

const legendGroups = computed(() => props.showLegend ? groupList.value : [])

function onPointerMove(event: PointerEvent) {
  if (!props.hover) return
  const rect = svg.value?.getBoundingClientRect()
  if (!rect) return
  const px = ((event.clientX - rect.left) / rect.width) * width.value
  const py = ((event.clientY - rect.top) / rect.height) * props.height
  if (px < pad.value.l || px > width.value - pad.value.r || py < pad.value.t || py > props.height - pad.value.b) {
    hoverIndex.value = null
    return
  }
  let best = -1
  let bestDist = 16 * 16
  for (const rp of renderedPoints.value) {
    const dx = rp.px - px
    const dy = rp.py - py
    const dist = dx * dx + dy * dy
    if (dist < bestDist) {
      bestDist = dist
      best = rp.index
    }
  }
  hoverIndex.value = best >= 0 ? best : null
}
</script>

<template>
  <div ref="host" class="relative w-full select-none">
    <svg
      ref="svg"
      :width="width"
      :height="height"
      :viewBox="`0 0 ${width} ${height}`"
      class="block"
      role="img"
      :aria-label="label"
      @pointermove="onPointerMove"
      @pointerleave="hoverIndex = null"
    >
      <title>{{ label }}</title>
      <defs>
        <clipPath :id="clipId">
          <rect :x="pad.l" :y="pad.t" :width="innerW" :height="innerH" />
        </clipPath>
      </defs>

      <g>
        <template v-for="t in yTicks" :key="`y${t}`">
          <line
            :x1="pad.l"
            :x2="width - pad.r"
            :y1="sy(t)"
            :y2="sy(t)"
            stroke="var(--h-bd)"
            :stroke-opacity="t === 0 ? 0.85 : 0.35"
            stroke-width="1"
          />
          <text
            :x="pad.l - 6"
            :y="sy(t)"
            text-anchor="end"
            dominant-baseline="middle"
            fill="var(--h-mut)"
            :font-size="compact ? 9 : 10"
          >
            {{ formatNumber(t, 2) }}
          </text>
        </template>
      </g>

      <g>
        <template v-for="t in xTicks" :key="`x${t}`">
          <line
            :x1="sx(t)"
            :x2="sx(t)"
            :y1="pad.t"
            :y2="height - pad.b"
            stroke="var(--h-bd)"
            stroke-opacity="0.28"
            stroke-width="1"
          />
          <text
            :x="sx(t)"
            :y="height - pad.b + 14"
            text-anchor="middle"
            fill="var(--h-mut)"
            :font-size="compact ? 9 : 10"
          >
            {{ formatNumber(t, 2) }}
          </text>
        </template>
      </g>

      <g>
        <line
          :x1="pad.l"
          :x2="pad.l"
          :y1="pad.t"
          :y2="height - pad.b"
          stroke="var(--h-bd)"
          stroke-width="1"
        />
        <line
          :x1="pad.l"
          :x2="width - pad.r"
          :y1="height - pad.b"
          :y2="height - pad.b"
          stroke="var(--h-bd)"
          stroke-width="1"
        />
      </g>

      <g :clip-path="`url(#${clipId})`">
        <line
          v-if="fit"
          :x1="fit.x1"
          :y1="fit.y1"
          :x2="fit.x2"
          :y2="fit.y2"
          stroke="var(--h-mut)"
          stroke-width="1.5"
          stroke-dasharray="5 4"
          stroke-linecap="round"
          opacity="0.8"
        />

        <template v-for="rp in renderedPoints" :key="`pt-${rp.index}`">
          <circle
            v-if="rp.active"
            :cx="rp.px"
            :cy="rp.py"
            :r="rp.radius + 4"
            fill="none"
            :stroke="rp.color"
            stroke-width="1.4"
            opacity="0.55"
          />
          <circle
            :cx="rp.px"
            :cy="rp.py"
            :r="rp.active ? rp.radius + 1 : rp.radius"
            :fill="rp.color"
            fill-opacity="0.88"
            stroke="var(--h-panel)"
            stroke-width="1.2"
          />
        </template>
      </g>

      <text
        v-if="yLabel"
        :x="12"
        :y="pad.t + innerH / 2"
        :transform="`rotate(-90 12 ${pad.t + innerH / 2})`"
        text-anchor="middle"
        fill="var(--h-mut)"
        font-size="10"
      >
        {{ yLabel }}
      </text>
      <text
        v-if="xLabel"
        :x="pad.l + innerW / 2"
        :y="height - 5"
        text-anchor="middle"
        fill="var(--h-mut)"
        font-size="10"
      >
        {{ xLabel }}
      </text>

      <g v-if="tooltip" :transform="`translate(${tooltip.left} ${tooltip.top})`">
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

    <div v-if="legendGroups.length" class="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-muted-foreground">
      <span v-for="group in legendGroups" :key="`legend-${group.id}`" class="inline-flex items-center gap-1.5">
        <span class="inline-block size-2 rounded-full" :style="{ background: group.color }" />
        {{ group.label }}
      </span>
    </div>
  </div>
</template>
