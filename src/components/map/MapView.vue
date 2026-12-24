<script setup lang="ts">
import { computed, ref, useId, watch } from 'vue'
import { Locate, MapPin, Minus, Plus, X } from '@lucide/vue'
import { Button } from '@/components/ui/button'
import { useElementWidth } from '@/composables/useElementWidth'
import type { MapArea, MapBounds, MapLabel, MapLine, MapMarker, MapPlace, MapPoint, MapRoute } from './types'

const props = withDefaults(defineProps<{
  areas?: readonly MapArea[]
  lines?: readonly MapLine[]
  labels?: readonly MapLabel[]
  markers?: readonly MapMarker[]
  route?: MapRoute
  bounds?: MapBounds
  center?: MapPoint
  zoom?: number
  height?: number
  label?: string
  attribution?: string
}>(), {
  areas: () => [],
  lines: () => [],
  labels: () => [],
  markers: () => [],
  height: 276,
  label: 'Interactive map',
})

const emit = defineEmits<{ select: [place: MapPlace | null] }>()
const { setHost, width } = useElementWidth()
const mapPattern = useId()
const surface = ref<HTMLDivElement | null>(null)
const activeKey = ref<string | null>(null)
let opener: HTMLButtonElement | null = null

interface Position { x: number; y: number }
interface Camera extends Position { scale: number }

const tileSize = 256
const maxLatitude = 85.05112878
const defaultScale = 2 ** 13
const fitPadding = 34
const zoomStep = 1.5
const lineOrder = ['water', 'rail', 'road', 'major-road', 'highway'] as const
const number = new Intl.NumberFormat('en', { maximumFractionDigits: 1 })

function project([longitude, latitude]: MapPoint): Position {
  const radians = Math.max(-maxLatitude, Math.min(maxLatitude, latitude)) * Math.PI / 180
  return {
    x: tileSize * (longitude + 180) / 360,
    y: tileSize * (1 - Math.asinh(Math.tan(radians)) / Math.PI) / 2,
  }
}

function path(points: readonly MapPoint[], close = false) {
  if (points.length < (close ? 3 : 2)) return ''
  return points.map((point, index) => {
    const { x, y } = project(point)
    return `${index ? 'L' : 'M'}${x.toFixed(7)} ${y.toFixed(7)}`
  }).join('') + (close ? 'Z' : '')
}

const areas = computed(() => props.areas.map(area => ({
  kind: area.kind ?? 'park', d: area.rings.map(ring => path(ring, true)).join(''),
})))
const lines = computed(() => {
  const groups = new Map<string, string[]>()
  for (const line of props.lines) {
    const kind = line.kind ?? 'road'
    if (!groups.has(kind)) groups.set(kind, [])
    groups.get(kind)?.push(path(line.points))
  }
  return lineOrder.map(kind => ({ kind, d: groups.get(kind)?.join('') ?? '' })).filter(line => line.d)
})
const routePath = computed(() => props.route ? path(props.route.points) : '')
const routeMetrics = computed(() => {
  const route = props.route
  if (!route) return ''
  const metrics = []
  if (route.distanceMeters !== undefined) {
    const meters = route.distanceMeters
    metrics.push(meters < 1000 ? `${number.format(meters)} m` : `${number.format(meters / 1000)} km`)
  }
  if (route.durationSeconds !== undefined) {
    const seconds = route.durationSeconds
    metrics.push(seconds < 60 ? `${number.format(seconds)} sec` : `${number.format(seconds / 60)} min`)
  }
  return metrics.join(' · ')
})

const pins = computed(() => {
  const markers = props.markers.map(place => ({ key: `marker:${place.id}`, place, role: '' }))
  return props.route ? [
    { key: 'start', place: props.route.start, role: 'A' },
    { key: 'end', place: props.route.end, role: 'B' },
    ...markers,
  ] : markers
})
const activePin = computed(() => pins.value.find(pin => pin.key === activeKey.value))

const fit = computed<Camera>(() => {
  if (props.center && props.zoom !== undefined) {
    return { ...project(props.center), scale: 2 ** Math.max(0, Math.min(20, props.zoom)) }
  }

  const foreground = pins.value.map(pin => pin.place.point).concat(props.route?.points ?? [])
  const points = props.bounds ?? (foreground.length ? foreground : [
    ...props.areas.flatMap(area => area.rings.flat()),
    ...props.lines.flatMap(line => line.points),
    ...props.labels.map(label => label.point),
  ])
  if (!points.length) return { ...project(props.center ?? [0, 0]), scale: props.center ? defaultScale : 1 }

  let left = Infinity, top = Infinity, right = -Infinity, bottom = -Infinity
  for (const point of points) {
    const { x, y } = project(point)
    left = Math.min(left, x)
    right = Math.max(right, x)
    top = Math.min(top, y)
    bottom = Math.max(bottom, y)
  }
  const center = props.center ? project(props.center) : { x: (left + right) / 2, y: (top + bottom) / 2 }
  const spanX = 2 * Math.max(Math.abs(center.x - left), Math.abs(center.x - right))
  const spanY = 2 * Math.max(Math.abs(center.y - top), Math.abs(center.y - bottom))
  const scale = Math.min(defaultScale * 4,
    Math.max(1, width.value - 2 * fitPadding) / spanX,
    Math.max(1, props.height - 2 * fitPadding) / spanY,
  )
  return { ...center, scale: spanX || spanY ? scale : defaultScale }
})

const manualCamera = ref<Camera | null>(null)
const camera = computed(() => manualCamera.value ?? fit.value)
const scale = computed(() => camera.value.scale)
const zoomRange = computed(() => ({ min: fit.value.scale / 2, max: fit.value.scale * 16 }))
const transform = computed(() => `translate(${width.value / 2} ${props.height / 2}) scale(${scale.value}) translate(${-camera.value.x} ${-camera.value.y})`)
watch(() => [props.bounds, props.center, props.zoom], () => { manualCamera.value = null })
watch(activePin, (pin, previous) => { if (!pin && previous) select(null) })

function screen(point: MapPoint): Position {
  const world = project(point)
  return {
    x: width.value / 2 + (world.x - camera.value.x) * scale.value,
    y: props.height / 2 + (world.y - camera.value.y) * scale.value,
  }
}

const visiblePins = computed(() => {
  const positions: ((typeof pins.value)[number] & Position & { anchor: Position; leader: boolean })[] = []
  const spacing = 26
  const offsets = [
    [0, 0], [spacing, 0], [-spacing, 0], [0, spacing], [0, -spacing],
    [spacing, spacing], [spacing, -spacing], [-spacing, spacing], [-spacing, -spacing],
  ] as const
  const inView = ({ x, y }: Position) => x >= 18 && x <= width.value - 18 && y >= 18 && y <= props.height - 18
  for (const pin of pins.value) {
    const anchor = screen(pin.place.point)
    const x = anchor.x - (pin.role === 'B' ? 28 : 0)
    const y = anchor.y - (pin.role === 'A' ? 26 : pin.role ? 0 : 7)
    if (!inView({ x, y })) continue
    const offset = pin.role ? undefined : offsets.find(([dx, dy]) => inView({ x: x + dx, y: y + dy }) &&
      positions.every(other => Math.hypot(x + dx - other.x, y + dy - other.y) >= spacing))
    const [dx, dy] = offset ?? [0, 0]
    positions.push({ ...pin, anchor, x: x + dx, y: y + dy, leader: Boolean(pin.role || dx || dy) })
  }
  return positions
})
const screenLabels = computed(() => props.labels.map(label => ({ ...label, ...screen(label.point) })))

function zoomBy(factor: number, anchor = { x: width.value / 2, y: props.height / 2 }) {
  const before = camera.value
  const next = Math.max(zoomRange.value.min, Math.min(zoomRange.value.max, before.scale * factor))
  const delta = 1 / before.scale - 1 / next
  manualCamera.value = {
    x: before.x + (anchor.x - width.value / 2) * delta,
    y: before.y + (anchor.y - props.height / 2) * delta,
    scale: next,
  }
}

function onWheel(event: WheelEvent) {
  if (!event.altKey || !event.deltaY || !surface.value) return
  event.preventDefault()
  const rect = surface.value.getBoundingClientRect()
  zoomBy(event.deltaY < 0 ? 1.18 : 1 / 1.18, { x: event.clientX - rect.left, y: event.clientY - rect.top })
}

function pan(dx: number, dy: number) {
  const before = camera.value
  manualCamera.value = { x: before.x - dx / before.scale, y: before.y - dy / before.scale, scale: before.scale }
}

const drag = ref<{ id: number; x: number; y: number } | null>(null)
function onPointerDown(event: PointerEvent) {
  if (!surface.value || !event.isPrimary || event.button !== 0 || (event.target as Element).closest('button')) return
  surface.value.setPointerCapture(event.pointerId)
  drag.value = { id: event.pointerId, x: event.clientX, y: event.clientY }
}

function onPointerMove(event: PointerEvent) {
  const origin = drag.value
  if (origin?.id !== event.pointerId) return
  pan(event.clientX - origin.x, event.clientY - origin.y)
  drag.value = { id: event.pointerId, x: event.clientX, y: event.clientY }
}

function stopDrag(event: PointerEvent) {
  if (drag.value?.id === event.pointerId) drag.value = null
}

function onKeydown(event: KeyboardEvent) {
  const step = 40
  switch (event.key) {
    case 'ArrowUp': pan(0, step); break
    case 'ArrowDown': pan(0, -step); break
    case 'ArrowLeft': pan(step, 0); break
    case 'ArrowRight': pan(-step, 0); break
    default: return
  }
  event.preventDefault()
}

function select(key: string | null, event?: MouseEvent) {
  activeKey.value = activeKey.value === key ? null : key
  const place = activePin.value?.place ?? null
  if (place) opener = event?.currentTarget as HTMLButtonElement ?? null
  else if (opener?.isConnected) opener.focus({ preventScroll: true })
  emit('select', place)
}

function pinName(pin: (typeof pins.value)[number]) {
  const prefix = pin.role === 'A' ? 'Route start: ' : pin.role === 'B' ? 'Route destination: ' : ''
  const address = pin.place.address ? ` — ${pin.place.address}` : ''
  return `${prefix}${pin.place.name}${address}`
}
</script>

<template>
  <section class="min-w-0 overflow-clip rounded-xl border border-border bg-card" :aria-label="label" @keydown.esc="activePin && select(null)">
    <div class="flex items-center justify-between gap-3 px-2.5 py-1.5">
      <div v-if="route" class="min-w-0 flex-1 text-[11px] leading-snug text-muted-foreground">
        <p class="flex flex-wrap items-center gap-x-2 gap-y-0.5">
          <span class="font-semibold text-foreground">{{ route.label ?? 'Route' }}</span>
          <span v-if="routeMetrics" class="rounded-full bg-secondary px-2 py-0.5 font-medium text-foreground">{{ routeMetrics }}</span>
        </p>
        <p class="mt-0.5 break-words"><strong class="text-primary">A</strong> {{ route.start.name }} → <strong class="text-primary">B</strong> {{ route.end.name }}</p>
      </div>
      <div class="ml-auto flex shrink-0 gap-1" role="group" aria-label="Map controls">
        <Button type="button" variant="outline" size="icon" aria-label="Zoom in" title="Zoom in" :disabled="scale >= zoomRange.max" @click="zoomBy(zoomStep)"><Plus aria-hidden="true" /></Button>
        <Button type="button" variant="outline" size="icon" aria-label="Zoom out" title="Zoom out" :disabled="scale <= zoomRange.min" @click="zoomBy(1 / zoomStep)"><Minus aria-hidden="true" /></Button>
        <Button type="button" variant="outline" size="icon" aria-label="Reset map view" title="Reset map view" @click="manualCamera = null"><Locate aria-hidden="true" /></Button>
      </div>
    </div>

    <div :ref="setHost" class="w-full min-w-0 border-y border-border">
      <div
        ref="surface"
        class="relative w-full touch-none select-none overflow-clip bg-secondary focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
        :class="drag ? 'cursor-grabbing' : 'cursor-grab'"
        :style="{ height: `${height}px` }"
        tabindex="0"
        aria-label="Map canvas. Use arrow keys or drag to pan. Hold Alt while scrolling to zoom."
        @pointerdown="onPointerDown"
        @pointermove="onPointerMove"
        @pointerup="stopDrag"
        @pointercancel="stopDrag"
        @lostpointercapture="stopDrag"
        @wheel="onWheel"
        @keydown.self="onKeydown"
      >
        <svg :width="width" :height="height" :viewBox="`0 0 ${width} ${height}`" class="block" role="img" :aria-label="label">
          <defs>
            <pattern :id="mapPattern" patternUnits="userSpaceOnUse" :width="width" :height="height">
              <g :transform="transform">
                <path v-for="(area, index) in areas" :key="index" :d="area.d" :class="`map-area-${area.kind}`" fill-rule="evenodd" />
                <path v-for="line in lines" :key="line.kind" :d="line.d" :class="`map-line-${line.kind}`" class="map-line" vector-effect="non-scaling-stroke" />
                <template v-if="routePath">
                  <path :d="routePath" class="map-line map-route-case" vector-effect="non-scaling-stroke" />
                  <path :d="routePath" class="map-line map-route" vector-effect="non-scaling-stroke" />
                </template>
              </g>
              <text v-for="(item, index) in screenLabels" :key="index" :x="item.x" :y="item.y" :class="`map-label-${item.kind ?? 'district'}`" class="map-label">{{ item.text }}</text>
            </pattern>
          </defs>
          <rect :width="width" :height="height" :fill="`url(#${mapPattern})`" />
          <template v-for="pin in visiblePins" :key="pin.key">
            <g v-if="pin.leader" aria-hidden="true">
              <line :x1="pin.anchor.x" :y1="pin.anchor.y" :x2="pin.x" :y2="pin.y" :class="pin.role ? 'stroke-primary' : 'stroke-muted-foreground'" stroke-width="1.5" />
              <circle :cx="pin.anchor.x" :cy="pin.anchor.y" r="3" :class="pin.role ? 'fill-primary' : 'fill-muted-foreground'" class="stroke-card" stroke-width="1.5" />
            </g>
          </template>
        </svg>

        <Button
          v-for="pin in visiblePins"
          :key="pin.key"
          type="button"
          :variant="pin.role ? 'default' : 'ghost'"
          size="icon"
          class="absolute -translate-x-1/2 -translate-y-1/2 rounded-full"
          :class="pin.role ? 'size-7 border-card shadow-sm' : 'hover:bg-transparent dark:hover:bg-transparent'"
          :style="{ left: `${pin.x}px`, top: `${pin.y}px` }"
          :aria-label="pinName(pin)"
          :title="pinName(pin)"
          :aria-pressed="activeKey === pin.key"
          @click="select(pin.key, $event)"
        >
          <span v-if="pin.role" class="text-xs font-bold" aria-hidden="true">{{ pin.role }}</span>
          <MapPin v-else class="size-6 stroke-card drop-shadow-sm" :class="activeKey === pin.key ? 'fill-primary' : 'fill-foreground'" aria-hidden="true" />
        </Button>

        <div v-if="activePin" class="absolute inset-x-2 bottom-2 z-10 flex w-fit max-w-[calc(100%_-_1rem)] items-start gap-2 rounded-lg border border-border bg-card p-2 pl-3 shadow-sm">
          <div class="min-w-0 break-words leading-snug" role="status">
            <p v-if="activePin.role" class="text-[10px] font-semibold text-primary">{{ activePin.role === 'A' ? 'Route start' : 'Route destination' }}</p>
            <p class="text-xs font-semibold text-foreground">{{ activePin.place.name }}</p>
            <p v-if="activePin.place.address" class="text-[11px] text-muted-foreground">{{ activePin.place.address }}</p>
          </div>
          <Button type="button" variant="ghost" size="icon-xs" aria-label="Close map details" title="Close map details" @click="select(null)"><X aria-hidden="true" /></Button>
        </div>
      </div>
    </div>

    <div class="flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5 px-2.5 py-1.5 text-[11px] leading-snug text-muted-foreground">
      <span><slot name="legend">{{ markers.length ? `${markers.length} ${markers.length === 1 ? 'location' : 'locations'}` : '' }}</slot></span>
      <span v-if="attribution">{{ attribution }}</span>
    </div>
  </section>
</template>

<style scoped>
.map-area-water { fill: color-mix(in oklab, var(--h-acc) 25%, var(--h-panel)); }
.map-area-park { fill: color-mix(in oklab, var(--h-acc) 9%, var(--h-subtle)); }
.map-line { fill: none; stroke-linecap: round; stroke-linejoin: round; }
.map-line-water { stroke: var(--h-acc); stroke-width: 2; stroke-opacity: 0.32; }
.map-line-rail { stroke: var(--h-mut); stroke-width: 0.8; stroke-opacity: 0.65; stroke-dasharray: 2 3; }
.map-line-road { stroke: var(--h-mut); stroke-width: 0.75; stroke-opacity: 0.43; }
.map-line-major-road { stroke: var(--h-mut); stroke-width: 1.1; stroke-opacity: 0.6; }
.map-line-highway { stroke: var(--h-mut); stroke-width: 1.65; stroke-opacity: 0.8; }
.map-route-case { stroke: var(--h-panel); stroke-width: 6; }
.map-route { stroke: var(--h-acc); stroke-width: 3.5; }
.map-label { fill: var(--h-fg); stroke: var(--h-panel); stroke-width: 3; stroke-linejoin: round; paint-order: stroke; text-anchor: middle; font-size: 11px; font-weight: 500; }
.map-label-place { font-size: 15px; font-weight: 700; }
.map-label-water { fill: var(--h-acc); font-style: italic; }
</style>
