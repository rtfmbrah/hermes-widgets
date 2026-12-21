<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { formatNumber } from '@/lib/format'

interface BarSeries {
  name?: string
  color?: string
  values: ReadonlyArray<number>
}

const props = withDefaults(defineProps<{
  categories: string[]
  series: BarSeries[]
  height?: number
  stacked?: boolean
  yDomain?: [number, number]
  includeZero?: boolean
  formatY?: (v: number) => string
  formatValue?: (v: number) => string
  showLegend?: boolean
  showValues?: boolean
  hover?: boolean
  label?: string
}>(), {
  height: 210,
  stacked: false,
  includeZero: true,
  showLegend: true,
  showValues: false,
  hover: true,
  label: 'Bar chart',
})

const palette = ['var(--h-acc)', '#2fa36b', '#e0a43e', '#4a9bd8', '#d65f7c']

const host = ref<HTMLDivElement | null>(null)
const svg = ref<SVGSVGElement | null>(null)
const width = ref(600)
let observer: ResizeObserver | null = null
let context: CanvasRenderingContext2D | null = null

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

function textWidth(text: string, fontSize: number): number {
  if (!context) context = document.createElement('canvas').getContext('2d')
  if (!context) return text.length * fontSize * 0.56
  context.font = `500 ${fontSize}px ui-sans-serif, system-ui, -apple-system, Segoe UI, sans-serif`
  return context.measureText(text).width
}

function wrapLabel(text: string, maxWidth: number, fontSize: number): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean)
  if (!words.length) return [text]
  const lines: string[] = []
  let line = ''
  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word
    if (textWidth(candidate, fontSize) <= maxWidth || !line) {
      line = candidate
    } else {
      lines.push(line)
      line = word
    }
  }
  if (line) lines.push(line)
  return lines
}

const compact = computed(() => width.value < 420)
const catFont = computed(() => compact.value ? 9 : 10)
const valueFont = computed(() => compact.value ? 8 : 9.5)
const padL = 46
const padR = 12
const padT = computed(() => props.showValues ? (compact.value ? 18 : 22) : 12)

const slotWidth = computed(() => Math.max(10, (width.value - padL - padR) / Math.max(1, props.categories.length)))
const categoryLines = computed(() => props.categories.map(c => wrapLabel(c, Math.max(18, slotWidth.value - 6), catFont.value)))
const maxCategoryLines = computed(() => Math.max(1, ...categoryLines.value.map(lines => lines.length)))
const padB = computed(() => 18 + maxCategoryLines.value * (catFont.value + 2))
const innerW = computed(() => Math.max(10, width.value - padL - padR))
const innerH = computed(() => Math.max(10, props.height - padT.value - padB.value))

const rawDomain = computed<[number, number]>(() => {
  let lo = Number.POSITIVE_INFINITY
  let hi = Number.NEGATIVE_INFINITY
  for (let ci = 0; ci < props.categories.length; ci += 1) {
    if (props.stacked) {
      let pos = 0
      let neg = 0
      for (const s of props.series) {
        const v = s.values[ci] ?? 0
        if (!Number.isFinite(v)) continue
        if (v >= 0) pos += v
        else neg += v
      }
      lo = Math.min(lo, neg)
      hi = Math.max(hi, pos)
    } else {
      for (const s of props.series) {
        const v = s.values[ci] ?? 0
        if (!Number.isFinite(v)) continue
        lo = Math.min(lo, v)
        hi = Math.max(hi, v)
      }
    }
  }
  if (!Number.isFinite(lo) || !Number.isFinite(hi)) return [0, 1]
  if (lo === hi) {
    if (lo === 0) {
      lo = 0
      hi = 1
    } else if (lo > 0) {
      lo = 0
      hi = hi * 1.2
    } else {
      hi = 0
      lo = lo * 1.2
    }
  }
  if (props.includeZero) {
    lo = Math.min(lo, 0)
    hi = Math.max(hi, 0)
  }
  const dataLo = lo
  const dataHi = hi
  const span = hi - lo || 1
  const margin = span * (props.showValues ? 0.13 : 0.08)
  lo -= margin
  hi += margin
  const step = niceStep(hi - lo, 5)
  let snappedLo = Math.floor(lo / step) * step
  let snappedHi = Math.ceil(hi / step) * step
  if (props.includeZero) {
    if (dataLo >= 0) snappedLo = 0
    if (dataHi <= 0) snappedHi = 0
  }
  return [snappedLo, snappedHi]
})

const yDomain = computed<[number, number]>(() => props.yDomain ?? rawDomain.value)
const yTickValues = computed(() => buildTicks(yDomain.value[0], yDomain.value[1], 5))

function sy(v: number): number {
  const [y0, y1] = yDomain.value
  const clamped = Math.min(y1, Math.max(y0, v))
  return padT.value + (1 - (clamped - y0) / ((y1 - y0) || 1)) * innerH.value
}

const baselineY = computed(() => {
  const [y0, y1] = yDomain.value
  return sy(Math.min(y1, Math.max(y0, 0)))
})

function seriesColor(index: number): string {
  return props.series[index]?.color ?? palette[index % palette.length] ?? 'var(--h-acc)'
}

interface BarSegment {
  key: string
  seriesIndex: number
  value: number
  x: number
  y: number
  width: number
  height: number
  color: string
  roundTop: boolean
  roundBottom: boolean
}

interface BarGroup {
  index: number
  label: string
  center: number
  slotLeft: number
  slotWidth: number
  segments: BarSegment[]
  topY: number
}

const groups = computed<BarGroup[]>(() => {
  const n = props.categories.length
  const m = props.series.length
  if (!n || !m) return []
  const base = baselineY.value
  const slot = innerW.value / n
  const out: BarGroup[] = []

  for (let ci = 0; ci < n; ci += 1) {
    const slotLeft = padL + ci * slot
    const center = slotLeft + slot / 2
    const segments: BarSegment[] = []

    if (props.stacked) {
      const barW = Math.min(36, Math.max(5, slot * (compact.value ? 0.56 : 0.5)))
      const x = center - barW / 2
      let posBase = 0
      let negBase = 0
      for (let sj = 0; sj < m; sj += 1) {
        const value = props.series[sj]?.values[ci] ?? 0
        if (!Number.isFinite(value) || value === 0) continue
        const start = value >= 0 ? posBase : negBase
        const end = start + value
        if (value >= 0) posBase = end
        else negBase = end
        const yA = sy(start)
        const yB = sy(end)
        segments.push({
          key: `${ci}-${sj}`,
          seriesIndex: sj,
          value,
          x,
          y: Math.min(yA, yB),
          width: barW,
          height: Math.max(1, Math.abs(yB - yA)),
          color: seriesColor(sj),
          roundTop: false,
          roundBottom: false,
        })
      }
      let topPositive: BarSegment | null = null
      let bottomNegative: BarSegment | null = null
      for (const segment of segments) {
        if (segment.value > 0 && (!topPositive || segment.y < topPositive.y)) topPositive = segment
        if (segment.value < 0 && (!bottomNegative || segment.y + segment.height > bottomNegative.y + bottomNegative.height))
          bottomNegative = segment
      }
      if (topPositive) topPositive.roundTop = true
      if (bottomNegative) bottomNegative.roundBottom = true
    } else {
      const groupW = Math.min(slot * 0.68, m * 26)
      const gap = m > 1 ? Math.min(3, groupW / (m * 4)) : 0
      const barW = Math.max(2, (groupW - gap * (m - 1)) / m)
      for (let sj = 0; sj < m; sj += 1) {
        const value = props.series[sj]?.values[ci] ?? 0
        if (!Number.isFinite(value)) continue
        const x = center - groupW / 2 + sj * (barW + gap)
        const yVal = sy(value)
        const top = Math.min(yVal, base)
        const h = Math.abs(yVal - base)
        segments.push({
          key: `${ci}-${sj}`,
          seriesIndex: sj,
          value,
          x,
          y: top,
          width: barW,
          height: Math.max(value === 0 ? 0 : 1, h),
          color: seriesColor(sj),
          roundTop: value >= 0,
          roundBottom: value < 0,
        })
      }
    }

    const topY = segments.length ? Math.min(...segments.map(s => s.y)) : base
    out.push({
      index: ci,
      label: props.categories[ci] ?? '',
      center,
      slotLeft,
      slotWidth: slot,
      segments,
      topY,
    })
  }
  return out
})

function barPath(segment: BarSegment): string {
  const x = segment.x
  const y = segment.y
  const w = segment.width
  const h = segment.height
  const r = Math.min(2.5, w / 2, h / 2)
  const rt = segment.roundTop ? r : 0
  const rb = segment.roundBottom ? r : 0
  let d = rt > 0
    ? `M${x} ${y + rt} Q${x} ${y} ${x + rt} ${y} H${x + w - rt} Q${x + w} ${y} ${x + w} ${y + rt}`
    : `M${x} ${y} H${x + w}`
  d += ` V${y + h - rb}`
  if (rb > 0)
    d += ` Q${x + w} ${y + h} ${x + w - rb} ${y + h} H${x + rb} Q${x} ${y + h} ${x} ${y + h - rb}`
  else
    d += ` H${x}`
  d += ` V${y + rt} Z`
  return d
}

const fmtY = computed(() => props.formatY ?? ((v: number) => formatNumber(v, 2)))
const fmtValue = computed(() => props.formatValue ?? fmtY.value)

const legendSeries = computed(() => props.series
  .map((s, index) => ({ name: s.name, color: seriesColor(index), index }))
  .filter(s => s.name))

const hoverIndex = ref<number | null>(null)

function onPointerMove(event: PointerEvent) {
  if (!props.hover) return
  const rect = svg.value?.getBoundingClientRect()
  if (!rect) return
  const px = event.clientX - rect.left
  if (px < padL || px > width.value - padR) {
    hoverIndex.value = null
    return
  }
  const ratio = (px - padL) / innerW.value
  const n = props.categories.length
  if (!n) return
  hoverIndex.value = Math.min(n - 1, Math.max(0, Math.floor(ratio * n)))
}

const hoverGroup = computed(() => hoverIndex.value === null ? null : groups.value[hoverIndex.value] ?? null)

const tooltip = computed(() => {
  const group = hoverGroup.value
  if (!group || hoverIndex.value === null) return null
  const rows = props.series.map((s, index) => ({
    name: s.name ?? `Series ${index + 1}`,
    color: seriesColor(index),
    value: s.values[hoverIndex.value!] ?? 0,
  }))
  if (props.stacked && rows.length > 1) {
    const total = rows.reduce((sum, row) => sum + (Number.isFinite(row.value) ? row.value : 0), 0)
    rows.push({ name: 'Total', color: 'transparent', value: total })
  }
  const tipWidth = compact.value ? 126 : 144
  const rightStart = group.center + 24
  const leftStart = group.center - 24 - tipWidth
  const maxLeft = Math.max(8, width.value - tipWidth - 8)
  const preferred = rightStart + tipWidth + 8 <= width.value ? rightStart : leftStart
  const left = Math.min(Math.max(preferred, 8), maxLeft)
  return { left, rows, width: tipWidth, height: 20 + rows.length * 13 }
})

const valueLabels = computed(() => {
  if (!props.showValues) return []
  const out: Array<{ key: string; x: number; y: number; text: string }> = []
  for (const group of groups.value) {
    if (props.stacked) {
      const total = props.series.reduce((sum, s) => {
        const v = s.values[group.index] ?? 0
        return Number.isFinite(v) ? sum + v : sum
      }, 0)
      if (total === 0) continue
      const y = total >= 0 ? sy(total) - 4 : sy(total) + valueFont.value + 3
      out.push({ key: `total-${group.index}`, x: group.center, y, text: fmtValue.value(total) })
      continue
    }
    for (const segment of group.segments) {
      if (compact.value && segment.width < 14) continue
      const y = segment.value >= 0 ? segment.y - 4 : segment.y + segment.height + valueFont.value + 1
      out.push({ key: `value-${segment.key}`, x: segment.x + segment.width / 2, y, text: fmtValue.value(segment.value) })
    }
  }
  return out
})
</script>

<template>
  <div ref="host" class="relative w-full select-none">
    <svg
      ref="svg"
      :width="width"
      :height="height"
      :viewBox="`0 0 ${width} ${height}`"
      class="block"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      :aria-label="label"
      fill="none"
      @pointermove="onPointerMove"
      @pointerleave="hoverIndex = null"
    >
      <title>{{ label }}</title>

      <g v-if="categories.length && series.length">
        <template v-if="hoverGroup">
          <rect
            :x="hoverGroup.slotLeft + 2"
            :y="padT"
            :width="Math.max(0, hoverGroup.slotWidth - 4)"
            :height="innerH"
            rx="4"
            fill="var(--h-bd)"
            fill-opacity="0.22"
          />
        </template>

        <template v-for="t in yTickValues" :key="`y-${t}`">
          <line
            :x1="padL"
            :x2="width - padR"
            :y1="sy(t)"
            :y2="sy(t)"
            stroke="var(--h-bd)"
            :stroke-opacity="t === 0 ? 0.85 : 0.35"
            stroke-width="1"
          />
          <text
            :x="padL - 6"
            :y="sy(t)"
            text-anchor="end"
            dominant-baseline="middle"
            fill="var(--h-mut)"
            font-size="10"
          >
            {{ fmtY(t) }}
          </text>
        </template>

        <template v-for="group in groups" :key="`bars-${group.index}`">
          <path
            v-for="segment in group.segments"
            :key="segment.key"
            :d="barPath(segment)"
            :fill="segment.color"
          />
        </template>

        <template v-for="label in valueLabels" :key="`v-${label.key}`">
          <text
            :x="label.x"
            :y="label.y"
            text-anchor="middle"
            fill="var(--h-mut)"
            :font-size="valueFont"
            font-weight="600"
          >
            {{ label.text }}
          </text>
        </template>

        <template v-for="(group, gi) in groups" :key="`cat-${group.index}`">
          <text
            v-for="(line, li) in categoryLines[gi]"
            :key="`cat-${group.index}-${li}`"
            :x="group.center"
            :y="height - padB + 13 + li * (catFont + 2)"
            text-anchor="middle"
            fill="var(--h-mut)"
            :font-size="catFont"
          >
            {{ line }}
          </text>
        </template>

        <g v-if="tooltip" :transform="`translate(${tooltip.left} ${padT + 2})`">
          <rect
            :width="tooltip.width"
            :height="tooltip.height"
            rx="6"
            fill="var(--h-panel)"
            stroke="var(--h-bd)"
          />
          <text x="8" y="13" fill="var(--h-fg)" font-size="10" font-weight="600">
            {{ categories[hoverIndex ?? 0] }}
          </text>
          <g v-for="(row, ri) in tooltip.rows" :key="`tip-${ri}`">
            <rect v-if="row.color !== 'transparent'" x="8" :y="22 + ri * 13" width="7" height="7" rx="1.5" :fill="row.color" />
            <text x="20" :y="29 + ri * 13" fill="var(--h-mut)" font-size="10">
              {{ row.name.slice(0, 10) }} {{ fmtValue(row.value) }}
            </text>
          </g>
        </g>
      </g>

      <text
        v-else
        :x="width / 2"
        :y="height / 2"
        text-anchor="middle"
        fill="var(--h-mut)"
        font-size="11"
      >
        No data
      </text>
    </svg>

    <div v-if="showLegend && legendSeries.length" class="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-muted-foreground">
      <span v-for="s in legendSeries" :key="`legend-${s.index}`" class="inline-flex items-center gap-1.5">
        <span class="inline-block h-2 w-2 rounded-[3px]" :style="{ background: s.color }" />
        {{ s.name }}
      </span>
    </div>
  </div>
</template>
