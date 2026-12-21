<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import type { TimingSignal, TimingMarker } from './timing'

const props = withDefaults(defineProps<{
  signals: TimingSignal[]
  duration?: number
  ticks?: number[]
  markers?: TimingMarker[]
  formatTime?: (value: number) => string
  label?: string
}>(), {
  markers: () => [],
  label: 'Timing diagram',
})

const host = ref<HTMLDivElement | null>(null)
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
  if (w) width.value = Math.max(240, Math.round(w))
}

const compact = computed(() => width.value < 480)
const nameFont = computed(() => compact.value ? 9.5 : 10.5)
const busFont = computed(() => compact.value ? 8.5 : 9.5)
const tickFont = computed(() => compact.value ? 8.5 : 9.5)
const rowH = computed(() => compact.value ? 26 : 30)
const amplitude = computed(() => compact.value ? 6.5 : 7.5)
const hasMarkerLabels = computed(() => props.markers.some(m => Boolean(m.label)))
const topPad = computed(() => hasMarkerLabels.value ? 18 : 8)
const bottomPad = 22

const labelW = computed(() => {
  let longest = 0
  for (const signal of props.signals) longest = Math.max(longest, signal.name.length)
  const raw = longest * nameFont.value * 0.62 + 10
  return Math.min(compact.value ? 62 : 86, Math.max(compact.value ? 34 : 44, raw))
})

const plotLeft = computed(() => labelW.value + (compact.value ? 6 : 10))
const plotRight = computed(() => width.value - (compact.value ? 4 : 10))

const domainEnd = computed(() => {
  if (props.duration && props.duration > 0) return props.duration
  let max = 0
  for (const signal of props.signals) {
    for (const segment of signal.segments) {
      if (Number.isFinite(segment.to)) max = Math.max(max, segment.to)
    }
  }
  return max > 0 ? max : 1
})

function sx(t: number): number {
  const span = domainEnd.value
  return plotLeft.value + ((t - 0) / span) * (plotRight.value - plotLeft.value)
}

function niceStep(span: number, target: number): number {
  if (!Number.isFinite(span) || span <= 0) return 1
  const raw = span / Math.max(1, target)
  const magnitude = 10 ** Math.floor(Math.log10(raw))
  const normalized = raw / magnitude
  const step = normalized < 1.5 ? 1 : normalized < 3 ? 2 : normalized < 7 ? 5 : 10
  return step * magnitude
}

const tickValues = computed(() => {
  if (props.ticks?.length) return props.ticks.filter(t => Number.isFinite(t))
  const span = domainEnd.value
  const step = niceStep(span, compact.value ? 5 : 8)
  const out: number[] = []
  for (let v = 0; v <= span + step * 1e-6; v += step) {
    out.push(Number(v.toFixed(10)))
  }
  return out
})

const formatTime = computed(() => props.formatTime ?? ((v: number) => String(Number(v.toFixed(2)))))

const height = computed(() => Math.round(topPad.value + Math.max(1, props.signals.length) * rowH.value + bottomPad))
const plotBottom = computed(() => topPad.value + Math.max(1, props.signals.length) * rowH.value + 2)

const markerLayout = computed(() =>
  props.markers.map((marker, index) => {
    const x = sx(marker.t)
    const anchor = x < plotLeft.value + 34 ? 'start' : x > plotRight.value - 34 ? 'end' : 'middle'
    return {
      key: `${index}-${marker.t}`,
      x,
      label: marker.label,
      anchor,
      color: marker.color ?? 'var(--h-mut)',
    }
  }),
)

interface BusCell {
  points: string
  label: string
  x: number
  y: number
}

interface RowLayout {
  key: string
  name: string
  kind: 'bit' | 'bus'
  color: string
  centerY: number
  path: string
  bus: BusCell[]
}

const rows = computed<RowLayout[]>(() => {
  const amplitudeValue = amplitude.value
  const busFontSize = busFont.value
  const duration = domainEnd.value

  return props.signals.map((signal, index) => {
    const centerY = topPad.value + index * rowH.value + rowH.value / 2
    const kind = signal.kind ?? (signal.segments.some(seg => seg.label !== undefined && seg.value === undefined) ? 'bus' : 'bit')
    const color = signal.color ?? 'var(--h-acc)'
    const sorted = [...signal.segments]
      .filter(seg => seg.to > seg.from && seg.to > 0 && seg.from < duration)
      .sort((a, b) => a.from - b.from)

    if (kind === 'bit') {
      let path = ''
      let previousY: number | null = null
      let previousX = 0
      for (const segment of sorted) {
        const from = Math.max(0, segment.from)
        const to = Math.min(duration, segment.to)
        if (to <= from) continue
        const value = segment.value
        const levelY = value === 1 || value === '1'
          ? centerY - amplitudeValue
          : value === 'x' || value === 'z'
            ? centerY
            : centerY + amplitudeValue
        const x1 = sx(from)
        const x2 = sx(to)
        if (previousY === null) {
          path += `M${x1.toFixed(1)} ${levelY.toFixed(1)}`
        } else {
          if (x1 > previousX + 0.1) path += `H${x1.toFixed(1)}`
          if (Math.abs(levelY - previousY) > 0.05) path += `V${levelY.toFixed(1)}`
        }
        path += `H${x2.toFixed(1)}`
        previousY = levelY
        previousX = x2
      }
      return {
        key: signal.id ?? `${signal.name}-${index}`,
        name: signal.name,
        kind,
        color,
        centerY,
        path,
        bus: [],
      }
    }

    const bus: BusCell[] = []
    const yTop = centerY - amplitudeValue
    const yBottom = centerY + amplitudeValue
    for (const segment of sorted) {
      const from = Math.max(0, segment.from)
      const to = Math.min(duration, segment.to)
      if (to <= from) continue
      const x1 = sx(from)
      const x2 = sx(to)
      const cellW = x2 - x1
      if (cellW < 1) continue
      const skew = Math.min(4.5, cellW * 0.18)
      const points = [
        `${x1.toFixed(1)},${centerY.toFixed(1)}`,
        `${(x1 + skew).toFixed(1)},${yTop.toFixed(1)}`,
        `${(x2 - skew).toFixed(1)},${yTop.toFixed(1)}`,
        `${x2.toFixed(1)},${centerY.toFixed(1)}`,
        `${(x2 - skew).toFixed(1)},${yBottom.toFixed(1)}`,
        `${(x1 + skew).toFixed(1)},${yBottom.toFixed(1)}`,
      ].join(' ')
      const rawLabel = segment.label ?? (typeof segment.value === 'string' ? segment.value : '')
      const label = rawLabel && rawLabel.length * busFontSize * 0.62 <= cellW - skew * 2 - 2 ? rawLabel : ''
      bus.push({
        points,
        label,
        x: (x1 + x2) / 2,
        y: centerY + busFontSize * 0.34,
      })
    }
    return {
      key: signal.id ?? `${signal.name}-${index}`,
      name: signal.name,
      kind,
      color,
      centerY,
      path: '',
      bus,
    }
  })
})
</script>

<template>
  <div ref="host" class="relative w-full select-none">
    <svg
      :width="width"
      :height="height"
      :viewBox="`0 0 ${width} ${height}`"
      class="block"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      :aria-label="label"
      fill="none"
    >
      <title>{{ label }}</title>

      <g>
        <template v-for="t in tickValues" :key="`grid-${t}`">
          <line
            :x1="sx(t)"
            :x2="sx(t)"
            :y1="topPad"
            :y2="plotBottom"
            stroke="var(--h-bd)"
            stroke-width="1"
            stroke-opacity="0.3"
          />
        </template>
      </g>

      <g>
        <template v-for="marker in markerLayout" :key="`marker-${marker.key}`">
          <line
            :x1="marker.x"
            :x2="marker.x"
            :y1="topPad"
            :y2="plotBottom"
            :stroke="marker.color"
            stroke-width="1"
            stroke-dasharray="2 4"
            stroke-opacity="0.55"
          />
          <text
            v-if="marker.label"
            :x="marker.x"
            y="11"
            :text-anchor="marker.anchor"
            fill="var(--h-mut)"
            font-size="9"
          >
            {{ marker.label }}
          </text>
        </template>
      </g>

      <g>
        <template v-for="row in rows" :key="`signal-${row.key}`">
          <text
            :x="labelW"
            :y="row.centerY + 3.5"
            text-anchor="end"
            fill="var(--h-fg)"
            :font-size="nameFont"
            font-weight="500"
          >
            {{ row.name }}
          </text>

          <path
            v-if="row.kind === 'bit' && row.path"
            :d="row.path"
            :stroke="row.color"
            stroke-width="1.7"
            stroke-linejoin="round"
            stroke-linecap="round"
          />

          <template v-if="row.kind === 'bus'">
            <template v-for="(cell, cellIndex) in row.bus" :key="`cell-${row.key}-${cellIndex}`">
              <polygon
                :points="cell.points"
                :fill="row.color"
                fill-opacity="0.12"
                :stroke="row.color"
                stroke-width="1.3"
                stroke-linejoin="round"
              />
              <text
                v-if="cell.label"
                :x="cell.x"
                :y="cell.y"
                text-anchor="middle"
                fill="var(--h-fg)"
                :font-size="busFont"
                font-weight="500"
              >
                {{ cell.label }}
              </text>
            </template>
          </template>
        </template>
      </g>

      <g>
        <line
          :x1="plotLeft"
          :x2="plotRight"
          :y1="plotBottom"
          :y2="plotBottom"
          stroke="var(--h-bd)"
          stroke-width="1"
        />
        <template v-for="t in tickValues" :key="`tick-${t}`">
          <line
            :x1="sx(t)"
            :x2="sx(t)"
            :y1="plotBottom"
            :y2="plotBottom + 3"
            stroke="var(--h-mut)"
            stroke-width="1"
            stroke-opacity="0.7"
          />
          <text
            :x="sx(t)"
            :y="plotBottom + 14"
            text-anchor="middle"
            fill="var(--h-mut)"
            :font-size="tickFont"
          >
            {{ formatTime(t) }}
          </text>
        </template>
      </g>
    </svg>
  </div>
</template>
