<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, useId, watch, watchEffect } from 'vue'
import { Locate, MapPin, Minus, Plus, X } from '@lucide/vue'
import { Button } from '@/components/ui/button'
import { useElementWidth } from '@/composables/useElementWidth'
import MapDirections from './MapDirections.vue'
import MapPlaceDetails from './MapPlaceDetails.vue'
import type { MapArea, MapBounds, MapLabel, MapLine, MapMarker, MapPlace, MapPoint, MapRoute, MapRoutePlanner, MapRouteSelection } from './types'

const props = withDefaults(defineProps<{
  areas?: readonly MapArea[]
  lines?: readonly MapLine[]
  labels?: readonly MapLabel[]
  markers?: readonly MapMarker[]
  route?: MapRoute
  routePlanner?: MapRoutePlanner
  bounds?: MapBounds
  center?: MapPoint
  zoom?: number
  height?: number
  mobileHeight?: number
  mapTitle?: string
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

const emit = defineEmits<{
  select: [place: MapPlace | null]
  'route-change': [selection: MapRouteSelection, route: MapRoute | undefined]
}>()
const { setHost, width } = useElementWidth()
const mapPattern = useId()
const narrow = computed(() => width.value < 520)
const mapHeight = computed(() => narrow.value ? props.mobileHeight ?? props.height : props.height)
const surface = ref<HTMLDivElement | null>(null)
const activeKey = ref<string | null>(null)
let opener: HTMLButtonElement | null = null

interface Position { x: number; y: number }
interface Camera extends Position { scale: number }
interface Pin { key: string; place: MapPlace; role?: 'A' | 'B' }

const tileSize = 256
const maxLatitude = 85.05112878
const defaultScale = 2 ** 13
const fitPadding = 44
const zoomStep = 1.5
const lineOrder = ['water', 'rail', 'road', 'major-road', 'highway'] as const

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
const selection = ref<MapRouteSelection>()
const focusRoute = ref(false)
watch(() => props.routePlanner?.initial, initial => {
  selection.value = initial ? { ...initial } : undefined
  focusRoute.value = false
}, { immediate: true })
const route = computed<MapRoute | undefined>(() => {
  const planner = props.routePlanner
  if (!planner) return props.route
  const { startId, endId } = selection.value ?? {}
  if (!startId || !endId || startId === endId) return
  const start = planner.places.find(place => place.id === startId)
  const end = planner.places.find(place => place.id === endId)
  const option = planner.routes.find(route => route.startId === startId && route.endId === endId)
  if (!start || !end || !option || option.points.length < 2) return
  return {
    ...option,
    label: planner.label,
    start: { ...start, point: option.points[0]! },
    end: { ...end, point: option.points[option.points.length - 1]! },
  }
})
const routePath = computed(() => route.value ? path(route.value.points) : '')
const pins = computed<Pin[]>(() => {
  const markers = props.markers.filter(place => !props.routePlanner || !route.value ||
    (place.id !== selection.value?.startId && place.id !== selection.value?.endId))
    .map(place => ({ key: `marker:${place.id}`, place }))
  const current = route.value
  return current ? [
    { key: 'start', place: current.start, role: 'A' },
    { key: 'end', place: current.end, role: 'B' },
    ...markers,
  ] : markers
})
const activePin = computed(() => pins.value.find(pin => pin.key === activeKey.value))

function fitPoints(points: readonly MapPoint[], centerPoint?: MapPoint): Camera {
  if (!points.length) return { ...project(centerPoint ?? [0, 0]), scale: centerPoint ? defaultScale : 1 }

  let left = Infinity, top = Infinity, right = -Infinity, bottom = -Infinity
  for (const point of points) {
    const { x, y } = project(point)
    left = Math.min(left, x)
    right = Math.max(right, x)
    top = Math.min(top, y)
    bottom = Math.max(bottom, y)
  }
  const center = centerPoint ? project(centerPoint) : { x: (left + right) / 2, y: (top + bottom) / 2 }
  const spanX = 2 * Math.max(Math.abs(center.x - left), Math.abs(center.x - right))
  const spanY = 2 * Math.max(Math.abs(center.y - top), Math.abs(center.y - bottom))
  const scale = Math.min(defaultScale * 4,
    Math.max(1, width.value - 2 * fitPadding) / spanX,
    Math.max(1, mapHeight.value - 2 * fitPadding) / spanY,
  )
  return { ...center, scale: spanX || spanY ? scale : defaultScale }
}

const overview = computed<Camera>(() => {
  if (props.center && props.zoom !== undefined) {
    return { ...project(props.center), scale: 2 ** Math.max(0, Math.min(20, props.zoom)) }
  }
  const markers = props.markers.map(place => place.point)
  const places = props.routePlanner?.places.map(place => place.point) ?? []
  const foreground = [...markers, ...places, ...(route.value?.points ?? [])]
  const points = props.bounds ?? (foreground.length ? foreground : [
    ...props.areas.flatMap(area => area.rings.flat()),
    ...props.lines.flatMap(line => line.points),
    ...props.labels.map(label => label.point),
  ])
  return fitPoints(points, props.center)
})
const manualCamera = ref<Camera | null>(null)
const camera = computed(() => manualCamera.value ?? (focusRoute.value && route.value ? fitPoints(route.value.points) : overview.value))
const scale = computed(() => camera.value.scale)
const zoomRange = computed(() => ({ min: overview.value.scale / 2, max: Math.max(defaultScale * 4, overview.value.scale * 16) }))
const transform = computed(() => `translate(${width.value / 2} ${mapHeight.value / 2}) scale(${scale.value}) translate(${-camera.value.x} ${-camera.value.y})`)
watch(() => [props.bounds, props.center, props.zoom, props.routePlanner?.initial], resetView)
watch(activePin, (pin, previous) => { if (!pin && previous) select(null) })

function resetView() {
  manualCamera.value = null
  focusRoute.value = false
  hover.value = null
}

function changeRoute(next: MapRouteSelection) {
  if (activeKey.value !== null) select(null, undefined, false)
  hover.value = null
  selection.value = next
  manualCamera.value = null
  focusRoute.value = true
  emit('route-change', next, route.value)
}

function screen(point: MapPoint): Position {
  const world = project(point)
  return {
    x: width.value / 2 + (world.x - camera.value.x) * scale.value,
    y: mapHeight.value / 2 + (world.y - camera.value.y) * scale.value,
  }
}

const visiblePins = computed(() => {
  const positions: ((typeof pins.value)[number] & Position & { anchor: Position; leader: boolean })[] = []
  const spacing = 26
  const offsets = [
    [0, 0], [spacing, 0], [-spacing, 0], [0, spacing], [0, -spacing],
    [spacing, spacing], [spacing, -spacing], [-spacing, spacing], [-spacing, -spacing],
  ] as const
  const inView = ({ x, y }: Position) => x >= 18 && x <= width.value - 18 && y >= 18 && y <= mapHeight.value - 18
  for (const pin of pins.value) {
    const anchor = screen(pin.place.point)
    const x = anchor.x
    const y = anchor.y - (pin.role ? 0 : 7)
    if (!inView({ x, y })) continue
    const offset = offsets.find(([dx, dy]) => inView({ x: x + dx, y: y + dy }) &&
      positions.every(other => Math.hypot(x + dx - other.x, y + dy - other.y) >= spacing))
    const [dx, dy] = offset ?? [0, 0]
    positions.push({ ...pin, anchor, x: x + dx, y: y + dy, leader: Boolean(dx || dy) })
  }
  return positions
})
const screenLabels = computed(() => props.labels.map(label => ({ ...label, ...screen(label.point) })))

function zoomBy(factor: number, anchor = { x: width.value / 2, y: mapHeight.value / 2 }) {
  const before = camera.value
  const next = Math.max(zoomRange.value.min, Math.min(zoomRange.value.max, before.scale * factor))
  const delta = 1 / before.scale - 1 / next
  manualCamera.value = {
    x: before.x + (anchor.x - width.value / 2) * delta,
    y: before.y + (anchor.y - mapHeight.value / 2) * delta,
    scale: next,
  }
}

function onWheel(event: WheelEvent) {
  if (!surface.value) return
  event.preventDefault()
  if (!event.deltaY) return
  hover.value = null
  const rect = surface.value.getBoundingClientRect()
  const delta = event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? rect.height : 1)
  const factor = Math.exp(Math.max(-120, Math.min(120, -delta)) * 0.0025)
  zoomBy(factor, { x: event.clientX - rect.left, y: event.clientY - rect.top })
}

onMounted(() => surface.value?.addEventListener('wheel', onWheel, { passive: false }))
onBeforeUnmount(() => surface.value?.removeEventListener('wheel', onWheel))

function pan(dx: number, dy: number) {
  const before = camera.value
  manualCamera.value = { x: before.x - dx / before.scale, y: before.y - dy / before.scale, scale: before.scale }
}

const drag = ref<{ id: number; x: number; y: number } | null>(null)
function onPointerDown(event: PointerEvent) {
  if (!surface.value || !event.isPrimary || event.button !== 0 || (event.target as Element).closest('button')) return
  hover.value = null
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
    case '+':
    case '=': zoomBy(zoomStep); break
    case '-': zoomBy(1 / zoomStep); break
    default: return
  }
  event.preventDefault()
}

function select(key: string | null, event?: MouseEvent, restoreFocus = true) {
  hover.value = null
  activeKey.value = activeKey.value === key ? null : key
  const place = activePin.value?.place ?? null
  if (place) opener = event?.currentTarget as HTMLButtonElement ?? null
  else if (restoreFocus && opener?.isConnected) opener.focus({ preventScroll: true })
  emit('select', place)
}

function pinName(pin: Pin) {
  const prefix = pin.role === 'A' ? 'Route start: ' : pin.role === 'B' ? 'Route destination: ' : ''
  const street = [pin.place.street, pin.place.houseNumber].filter(Boolean).join(' ') || pin.place.address
  const locality = [pin.place.postcode, pin.place.city].filter(Boolean).join(' ')
  return [prefix + pin.place.name, street, locality].filter(Boolean).join(' — ')
}

const hover = ref<(Position & { key: string }) | null>(null)
const hoveredPin = computed(() => visiblePins.value.find(pin => pin.key === hover.value?.key))
const hoverCard = ref<HTMLDivElement | null>(null)
const hoverSize = ref({ width: 0, height: 0 })
watchEffect(() => {
  if (!hoveredPin.value || !hoverCard.value) return
  hoverSize.value = { width: hoverCard.value.offsetWidth, height: hoverCard.value.offsetHeight }
}, { flush: 'post' })

function moveHover(key: string, event: PointerEvent) {
  if (event.pointerType === 'touch' || drag.value || activeKey.value === key || !surface.value) return
  const { left, top } = surface.value.getBoundingClientRect()
  hover.value = { key, x: event.clientX - left, y: event.clientY - top }
}

const hoverStyle = computed(() => {
  if (!hover.value) return {}
  const { x, y } = hover.value
  const { width: w, height: h } = hoverSize.value
  const gap = 14
  const pad = 8
  const right = width.value - pad - w
  const bottom = mapHeight.value - pad - h
  const candidates = [
    [x + gap, y - h / 2], [x - gap - w, y - h / 2],
    [x - w / 2, y + gap], [x - w / 2, y - gap - h],
  ] as const
  const [left, top] = candidates.find(([l, t]) => l >= pad && l <= right && t >= pad && t <= bottom)
    ?? candidates[0]
  return {
    left: `${Math.round(Math.max(pad, Math.min(right, left)))}px`,
    top: `${Math.round(Math.max(pad, Math.min(bottom, top)))}px`,
    visibility: w ? 'visible' as const : 'hidden' as const,
  }
})

function dismissDetails() {
  hover.value = null
  if (activeKey.value !== null) select(null)
}
</script>

<template>
  <section class="min-w-0 overflow-clip rounded-xl border border-border bg-card" :aria-label="label" @keydown.esc="dismissDetails">
    <div :ref="setHost" class="w-full min-w-0">
      <div
        ref="surface"
        class="relative w-full touch-none select-none overflow-clip bg-secondary focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
        :class="drag ? 'cursor-grabbing' : 'cursor-grab'"
        :style="{ height: `${mapHeight}px` }"
        tabindex="0"
        aria-label="Map canvas. Use arrow keys or drag to pan. Scroll or use plus and minus to zoom."
        @pointerdown="onPointerDown"
        @pointermove="onPointerMove"
        @pointerup="stopDrag"
        @pointercancel="stopDrag"
        @lostpointercapture="stopDrag"
        @pointerleave="hover = null"
        @keydown.self="onKeydown"
      >
        <svg :width="width" :height="mapHeight" :viewBox="`0 0 ${width} ${mapHeight}`" class="block" role="img" :aria-label="label">
          <defs>
            <pattern :id="mapPattern" patternUnits="userSpaceOnUse" :width="width" :height="mapHeight">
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
          <rect :width="width" :height="mapHeight" :fill="`url(#${mapPattern})`" />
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
          class="absolute size-7 -translate-x-1/2 -translate-y-1/2 rounded-full focus-visible:z-10"
          :class="pin.role ? 'border-2 border-card shadow-sm' : 'hover:bg-transparent dark:hover:bg-transparent'"
          :style="{ left: `${pin.x}px`, top: `${pin.y}px` }"
          :aria-label="pinName(pin)"
          :aria-pressed="activeKey === pin.key"
          @pointerenter="moveHover(pin.key, $event)"
          @pointermove="moveHover(pin.key, $event)"
          @pointerleave="hover = null"
          @click="select(pin.key, $event)"
        >
          <span v-if="pin.role" class="text-xs font-bold" aria-hidden="true">{{ pin.role }}</span>
          <MapPin v-else class="!size-6 stroke-card drop-shadow-sm" :class="activeKey === pin.key ? 'fill-primary' : 'fill-foreground'" aria-hidden="true" />
        </Button>

        <h2 v-if="mapTitle" class="pointer-events-none absolute top-3 left-3 max-w-[calc(100%_-_5rem)] rounded-md border border-border bg-card px-2.5 py-1.5 text-sm font-semibold shadow-sm">{{ mapTitle }}</h2>
        <div class="absolute top-3 right-3 z-10 grid gap-1" role="group" aria-label="Map controls">
          <Button type="button" variant="outline" size="icon" class="bg-card shadow-sm" aria-label="Zoom in" title="Zoom in" :disabled="scale >= zoomRange.max" @click="zoomBy(zoomStep)"><Plus aria-hidden="true" /></Button>
          <Button type="button" variant="outline" size="icon" class="bg-card shadow-sm" aria-label="Zoom out" title="Zoom out" :disabled="scale <= zoomRange.min" @click="zoomBy(1 / zoomStep)"><Minus aria-hidden="true" /></Button>
          <Button type="button" variant="outline" size="icon" class="bg-card shadow-sm" aria-label="Reset map view" title="Reset map view" @click="resetView"><Locate aria-hidden="true" /></Button>
        </div>

        <div v-if="activePin" class="absolute inset-x-2 bottom-2 z-10 flex w-fit max-w-[calc(100%_-_1rem)] items-start gap-2 rounded-lg border border-border bg-card p-2 pl-3 shadow-sm">
          <div class="min-w-0" role="status"><MapPlaceDetails :place="activePin.place" :role="activePin.role" /></div>
          <Button type="button" variant="ghost" size="icon-xs" aria-label="Close map details" title="Close map details" @click="select(null)"><X aria-hidden="true" /></Button>
        </div>
        <div
          v-if="hoveredPin"
          ref="hoverCard"
          class="pointer-events-none absolute z-20 w-56 max-w-[calc(100%_-_1rem)] rounded-lg border border-border bg-card p-2.5 shadow-md"
          :style="hoverStyle"
          role="tooltip"
        >
          <MapPlaceDetails :place="hoveredPin.place" :role="hoveredPin.role" />
        </div>
      </div>
    </div>

    <MapDirections v-if="route || routePlanner" :route="route" :selection="selection" :places="routePlanner?.places" :narrow="narrow" @update:selection="changeRoute" />
    <div v-if="markers.length || attribution || $slots.legend" class="flex flex-wrap items-center justify-between gap-x-1 gap-y-0.5 border-t border-border px-2 py-1 text-[11px] leading-snug text-muted-foreground">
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
.map-route-case { stroke: var(--h-panel); stroke-width: 8; }
.map-route { stroke: var(--h-acc); stroke-width: 5; }
.map-label { fill: var(--h-fg); stroke: var(--h-panel); stroke-width: 3; stroke-linejoin: round; paint-order: stroke; text-anchor: middle; font-size: 11px; font-weight: 500; }
.map-label-place { font-size: 15px; font-weight: 700; }
.map-label-water { fill: var(--h-acc); font-style: italic; }
</style>
