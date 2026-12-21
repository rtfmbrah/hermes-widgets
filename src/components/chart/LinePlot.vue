<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { formatNumber } from '@/lib/format'

interface PlotSeries {
  name?: string
  color?: string
  points: ReadonlyArray<readonly [number, number]>
  area?: boolean
  dashed?: boolean
  width?: number
}

const props = withDefaults(defineProps<{
  series: PlotSeries[]
  xDomain?: [number, number]
  yDomain?: [number, number]
  includeZero?: boolean
  height?: number
  xTicks?: number
  yTicks?: number
  formatX?: (v: number) => string
  formatY?: (v: number) => string
  formatHoverX?: (v: number) => string
  formatHoverY?: (v: number) => string
  showLegend?: boolean
  hover?: boolean
  areaBase?: number
}>(), {
  height: 220,
  xTicks: 7,
  yTicks: 5,
  includeZero: false,
  showLegend: true,
  hover: true,
  areaBase: 0,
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
  if (w) width.value = Math.max(200, Math.round(w))
}

const clipId = `lp-clip-${Math.random().toString(36).slice(2, 9)}`
const pad = { l: 46, r: 12, t: 10, b: 24 }

const innerW = computed(() => Math.max(10, width.value - pad.l - pad.r))
const innerH = computed(() => Math.max(10, props.height - pad.t - pad.b))

function niceStep(span: number, target: number): number {
  if (!Number.isFinite(span) || span <= 0) return 1
  const raw = span / Math.max(1, target)
  const magnitude = 10 ** Math.floor(Math.log10(raw))
  const normalized = raw / magnitude
  const step = normalized < 1.5 ? 1 : normalized < 3 ? 2 : normalized < 7 ? 5 : 10
  return step * magnitude
}

function buildTicks(min: number, max: number, target: number): number[] {
  const step = niceStep(max - min, target)
  const start = Math.ceil(min / step - 1e-9) * step
  const out: number[] = []
  for (let v = start; v <= max + step * 1e-6; v += step)
    out.push(Math.abs(v) < step * 1e-6 ? 0 : Number(v.toFixed(10)))
  return out
}

const xDomain = computed<[number, number]>(() => {
  if (props.xDomain) return props.xDomain
  let lo = Number.POSITIVE_INFINITY
  let hi = Number.NEGATIVE_INFINITY
  for (const s of props.series)
    for (const [x] of s.points) {
      if (!Number.isFinite(x)) continue
      if (x < lo) lo = x
      if (x > hi) hi = x
    }
  if (!Number.isFinite(lo) || !Number.isFinite(hi)) return [0, 1]
  if (lo === hi) { lo -= 1; hi += 1 }
  return [lo, hi]
})

const yDomain = computed<[number, number]>(() => {
  if (props.yDomain) return props.yDomain
  let lo = Number.POSITIVE_INFINITY
  let hi = Number.NEGATIVE_INFINITY
  for (const s of props.series)
    for (const [, y] of s.points) {
      if (!Number.isFinite(y)) continue
      if (y < lo) lo = y
      if (y > hi) hi = y
    }
  if (!Number.isFinite(lo) || !Number.isFinite(hi)) return [0, 1]
  if (lo === hi) { lo -= 1; hi += 1 }
  const dataLo = lo
  const dataHi = hi
  if (props.includeZero) { lo = Math.min(lo, 0); hi = Math.max(hi, 0) }
  const margin = (hi - lo) * 0.08
  lo -= margin
  hi += margin
  const step = niceStep(hi - lo, props.yTicks)
  let snappedLo = Math.floor(lo / step) * step
  let snappedHi = Math.ceil(hi / step) * step
  if (props.includeZero) {
    if (dataLo >= 0) snappedLo = 0
    if (dataHi <= 0) snappedHi = 0
  }
  return [snappedLo, snappedHi]
})

const xTickValues = computed(() => buildTicks(xDomain.value[0], xDomain.value[1], props.xTicks))
const yTickValues = computed(() => buildTicks(yDomain.value[0], yDomain.value[1], props.yTicks))

function sx(v: number): number {
  const [x0, x1] = xDomain.value
  return pad.l + ((v - x0) / (x1 - x0)) * innerW.value
}

function sy(v: number): number {
  const [y0, y1] = yDomain.value
  return pad.t + (1 - (v - y0) / (y1 - y0)) * innerH.value
}

function runsOf(points: ReadonlyArray<readonly [number, number]>): Array<Array<[number, number]>> {
  const runs: Array<Array<[number, number]>> = []
  let current: Array<[number, number]> = []
  for (const [x, y] of points) {
    if (!Number.isFinite(x) || !Number.isFinite(y)) {
      if (current.length) { runs.push(current); current = [] }
      continue
    }
    current.push([x, y])
  }
  if (current.length) runs.push(current)
  return runs
}

function linePath(points: ReadonlyArray<readonly [number, number]>): string {
  let d = ''
  for (const run of runsOf(points)) {
    run.forEach(([x, y], i) => {
      const px = sx(x).toFixed(1)
      const py = sy(y).toFixed(1)
      d += i === 0 ? `M${px} ${py}` : `L${px} ${py}`
    })
  }
  return d
}

function areaPath(points: ReadonlyArray<readonly [number, number]>): string {
  const [y0, y1] = yDomain.value
  const base = sy(Math.min(y1, Math.max(y0, props.areaBase)))
  let d = ''
  for (const run of runsOf(points)) {
    const first = run[0]!
    const last = run[run.length - 1]!
    run.forEach(([x, y], i) => {
      const px = sx(x).toFixed(1)
      const py = sy(y).toFixed(1)
      d += i === 0 ? `M${px} ${py}` : `L${px} ${py}`
    })
    d += `L${sx(last[0]).toFixed(1)} ${base.toFixed(1)}L${sx(first[0]).toFixed(1)} ${base.toFixed(1)}Z`
  }
  return d
}

const renderSeries = computed(() => props.series.map((s, index) => {
  const color = s.color ?? 'var(--h-acc)'
  return {
    name: s.name,
    color,
    index,
    line: linePath(s.points),
    area: s.area ? areaPath(s.points) : null,
    dashed: s.dashed ?? false,
    width: s.width ?? 2,
    points: s.points,
  }
}))

const legendSeries = computed(() => renderSeries.value.filter(s => s.name))

const fmtX = computed(() => props.formatX ?? ((v: number) => formatNumber(v, 2)))
const fmtY = computed(() => props.formatY ?? ((v: number) => formatNumber(v, 2)))
const fmtHoverX = computed(() => props.formatHoverX ?? fmtX.value)
const fmtHoverY = computed(() => props.formatHoverY ?? fmtY.value)

interface HoverState {
  x: number
  px: number
  dots: Array<{ color: string, name?: string, value: number, py: number }>
  left: number
}

const hoverState = ref<HoverState | null>(null)

function nearestY(points: ReadonlyArray<readonly [number, number]>, x: number): number | null {
  if (points.length < 2) return null
  let lo = 0
  let hi = points.length - 1
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1
    if (points[mid]![0] < x) lo = mid
    else hi = mid
  }
  const a = points[lo]!
  const b = points[hi]!
  const pick = Math.abs(a[0] - x) <= Math.abs(b[0] - x) ? a : b
  if (!Number.isFinite(pick[1])) return null
  const spacing = Math.abs(points[1]![0] - points[0]![0]) || 1
  if (Math.abs(pick[0] - x) > spacing * 3) return null
  return pick[1]
}

function onPointerMove(event: PointerEvent) {
  if (!props.hover) return
  const rect = svg.value?.getBoundingClientRect()
  if (!rect) return
  const px = event.clientX - rect.left
  if (px < pad.l - 6 || px > width.value - pad.r + 6) { hoverState.value = null; return }
  const [x0, x1] = xDomain.value
  const ratio = Math.min(1, Math.max(0, (px - pad.l) / innerW.value))
  const x = x0 + ratio * (x1 - x0)
  const dots: HoverState['dots'] = []
  for (const s of renderSeries.value) {
    const y = nearestY(s.points, x)
    if (y === null) continue
    dots.push({ color: s.color, name: s.name, value: y, py: sy(y) })
  }
  if (!dots.length) { hoverState.value = null; return }
  const left = Math.min(Math.max(sx(dots[0] ? x : x) + 10, 8), Math.max(8, width.value - 132))
  hoverState.value = { x, px: sx(x), dots, left }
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
      @pointermove="onPointerMove"
      @pointerleave="hoverState = null"
    >
      <defs>
        <clipPath :id="clipId">
          <rect :x="pad.l" :y="pad.t" :width="innerW" :height="innerH" />
        </clipPath>
      </defs>

      <g>
        <template v-for="t in yTickValues" :key="`y${t}`">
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
            font-size="10"
          >
            {{ fmtY(t) }}
          </text>
        </template>
      </g>

      <g>
        <template v-for="t in xTickValues" :key="`x${t}`">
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
            font-size="10"
          >
            {{ fmtX(t) }}
          </text>
        </template>
      </g>

      <g :clip-path="`url(#${clipId})`">
        <template v-for="s in renderSeries" :key="`area-${s.index}`">
          <path v-if="s.area" :d="s.area" :fill="s.color" fill-opacity="0.16" stroke="none" />
        </template>
        <template v-for="s in renderSeries" :key="`line-${s.index}`">
          <path
            :d="s.line"
            fill="none"
            :stroke="s.color"
            :stroke-width="s.width"
            :stroke-dasharray="s.dashed ? '4 3' : undefined"
            stroke-linejoin="round"
            stroke-linecap="round"
          />
        </template>
        <template v-if="hoverState">
          <line
            :x1="hoverState.px"
            :x2="hoverState.px"
            :y1="pad.t"
            :y2="height - pad.b"
            stroke="var(--h-mut)"
            stroke-opacity="0.6"
            stroke-dasharray="3 3"
          />
          <circle
            v-for="(d, i) in hoverState.dots"
            :key="`dot-${i}`"
            :cx="hoverState.px"
            :cy="d.py"
            r="3.2"
            :fill="d.color"
            stroke="var(--h-panel)"
            stroke-width="1.5"
          />
        </template>
      </g>

      <g v-if="hoverState" :transform="`translate(${hoverState.left} ${pad.t + 2})`">
        <rect
          :width="124"
          :height="14 + hoverState.dots.length * 13"
          rx="6"
          fill="var(--h-panel)"
          stroke="var(--h-bd)"
        />
        <text x="8" y="12" fill="var(--h-fg)" font-size="10" font-weight="600">
          x = {{ fmtHoverX(hoverState.x) }}
        </text>
        <g v-for="(d, i) in hoverState.dots" :key="`row-${i}`">
          <circle :cx="12" :cy="21 + i * 13" r="3" :fill="d.color" />
          <text x="19" :y="24 + i * 13" fill="var(--h-mut)" font-size="10">
            {{ d.name ? `${d.name.slice(0, 12)} ` : '' }}{{ fmtHoverY(d.value) }}
          </text>
        </g>
      </g>
    </svg>

    <div v-if="showLegend && legendSeries.length" class="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-muted-foreground">
      <span v-for="s in legendSeries" :key="`legend-${s.index}`" class="inline-flex items-center gap-1.5">
        <span
          v-if="s.dashed"
          class="inline-block w-3.5 border-t border-dashed"
          :style="{ borderColor: s.color }"
        />
        <span v-else class="inline-block h-0.5 w-3 rounded-full" :style="{ background: s.color }" />
        {{ s.name }}
      </span>
    </div>
  </div>
</template>
