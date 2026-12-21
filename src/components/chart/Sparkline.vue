<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'

const props = withDefaults(defineProps<{
  points: number[]
  color?: string
  height?: number
  area?: boolean
  smooth?: boolean
  showLast?: boolean
  strokeWidth?: number
  label?: string
}>(), {
  color: 'var(--h-acc)',
  height: 44,
  area: true,
  smooth: true,
  showLast: true,
  strokeWidth: 1.7,
  label: 'Sparkline',
})

const host = ref<HTMLDivElement | null>(null)
const width = ref(220)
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
  if (w) width.value = Math.max(40, Math.round(w))
}

const padX = 3
const padTop = 5
const padBottom = 5

const values = computed(() => props.points.filter(v => Number.isFinite(v)))

const coords = computed<Array<{ x: number, y: number }>>(() => {
  const vals = values.value
  if (!vals.length) return []
  const innerW = Math.max(1, width.value - padX * 2)
  const innerH = Math.max(1, props.height - padTop - padBottom)
  const min = Math.min(...vals)
  const max = Math.max(...vals)
  const span = max - min
  return vals.map((value, index) => {
    const x = vals.length === 1
      ? width.value / 2
      : padX + (index / (vals.length - 1)) * innerW
    const t = span > 1e-9 ? (value - min) / span : 0.5
    const y = padTop + (1 - t) * innerH
    return { x, y }
  })
})

function clampY(y: number): number {
  return Math.min(props.height - padBottom, Math.max(padTop, y))
}

const linePath = computed(() => {
  const pts = coords.value
  if (!pts.length) return ''
  if (pts.length === 1) return `M${pts[0]!.x.toFixed(1)} ${pts[0]!.y.toFixed(1)} L${(pts[0]!.x + 0.01).toFixed(1)} ${pts[0]!.y.toFixed(1)}`
  if (!props.smooth) {
    return pts
      .map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
      .join(' ')
  }
  let d = `M${pts[0]!.x.toFixed(1)} ${pts[0]!.y.toFixed(1)}`
  for (let i = 0; i < pts.length - 1; i += 1) {
    const p0 = pts[Math.max(0, i - 1)]!
    const p1 = pts[i]!
    const p2 = pts[i + 1]!
    const p3 = pts[Math.min(pts.length - 1, i + 2)]!
    const cp1x = p1.x + (p2.x - p0.x) / 6
    const cp1y = clampY(p1.y + (p2.y - p0.y) / 6)
    const cp2x = p2.x - (p3.x - p1.x) / 6
    const cp2y = clampY(p2.y - (p3.y - p1.y) / 6)
    d += ` C${cp1x.toFixed(1)} ${cp1y.toFixed(1)} ${cp2x.toFixed(1)} ${cp2y.toFixed(1)} ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`
  }
  return d
})

const areaPath = computed(() => {
  const pts = coords.value
  if (!pts.length || !props.area) return ''
  const first = pts[0]!
  const last = pts[pts.length - 1]!
  return `${linePath.value} L${last.x.toFixed(1)} ${props.height.toFixed(1)} L${first.x.toFixed(1)} ${props.height.toFixed(1)} Z`
})

const lastPoint = computed(() => coords.value.length ? coords.value[coords.value.length - 1]! : null)
const gradientId = `spark-${Math.random().toString(36).slice(2, 9)}`
</script>

<template>
  <div ref="host" class="w-full">
    <svg
      :width="width"
      :height="height"
      :viewBox="`0 0 ${width} ${height}`"
      class="block w-full overflow-visible"
      role="img"
      :aria-label="label"
    >
      <title>{{ label }}</title>
      <defs v-if="area">
        <linearGradient :id="gradientId" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" :stop-color="color" stop-opacity="0.28" />
          <stop offset="100%" :stop-color="color" stop-opacity="0" />
        </linearGradient>
      </defs>

      <path
        v-if="area && areaPath"
        :d="areaPath"
        :fill="`url(#${gradientId})`"
        stroke="none"
      />
      <path
        v-if="linePath"
        :d="linePath"
        :stroke="color"
        :stroke-width="strokeWidth"
        stroke-linecap="round"
        stroke-linejoin="round"
        fill="none"
      />
      <circle
        v-if="showLast && lastPoint"
        :cx="lastPoint.x"
        :cy="lastPoint.y"
        r="2.2"
        :fill="color"
        stroke="var(--h-panel)"
        stroke-width="1.2"
      />
    </svg>
  </div>
</template>
