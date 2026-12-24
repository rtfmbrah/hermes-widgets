<script setup lang="ts">
import { computed, h, onBeforeUnmount, onMounted, ref, render, shallowRef, watch } from 'vue'
import { LocateFixed, MapPin, Minus, Plus, X } from '@lucide/vue'
import * as L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import MapDirections from './MapDirections.vue'
import MapPlaceDetails from './MapPlaceDetails.vue'
import { loadRoute } from './services'
import type { MapDirectionsOptions, MapMarker, MapMode, MapPlace, MapPoint, MapRoute } from './types'

const props = withDefaults(defineProps<{
  markers?: readonly MapMarker[]
  directions?: MapDirectionsOptions
  center?: MapPoint
  zoom?: number
  height?: number
  mobileHeight?: number
  label?: string
}>(), { markers: () => [], height: 420, mobileHeight: 360, label: 'Interactive map' })

type Pin = { id: string; place: MapPlace; role?: 'A' | 'B' }
const start = shallowRef(props.directions?.start)
const destination = shallowRef(props.directions?.destination)
const mode = ref<MapMode>(props.directions?.mode ?? 'drive')
const route = shallowRef<MapRoute>()
const loading = ref(false)
const failed = ref(false)
const retries = ref(0)
const samePoint = (a: MapPlace, b: MapPlace) => a.point[0] === b.point[0] && a.point[1] === b.point[1]
const sameEndpoint = computed(() => start.value && destination.value && samePoint(start.value, destination.value))
const status = computed(() => {
  if (!start.value || !destination.value) return 'Choose a start and destination.'
  if (sameEndpoint.value) return 'Start and destination are the same.'
  if (loading.value) return 'Finding a route…'
  if (failed.value) return 'Directions are temporarily unavailable.'
  return mode.value === 'transit' ? 'No transit connection found.' : 'No route found for this mode.'
})

const frame = ref<HTMLDivElement>()
const canvas = ref<HTMLDivElement>()
const tooltip = ref<HTMLDivElement>()
const tileUnavailable = ref(false)
const zoomLevel = ref(0)
const hovered = shallowRef<Pin>()
const pinned = shallowRef<Pin>()
const cursor = ref({ x: 0, y: 0 })
const tooltipSize = ref({ width: 218, height: 110 })
let map: L.Map | undefined
let pinLayer: L.LayerGroup | undefined
let routeLayer: L.LayerGroup | undefined
let mapObserver: ResizeObserver | undefined
let tooltipObserver: ResizeObserver | undefined
let stopThemeObserver: (() => void) | undefined
let routeAnimations: Animation[] = []
const pinButtons = new Map<string, HTMLButtonElement>()

const latLng = ([lon, lat]: MapPoint): L.LatLngTuple => [lat, lon]
const endpoints = computed<Pin[]>(() => {
  const pins: Pin[] = []
  if (start.value) pins.push({ id: 'start', place: start.value, role: 'A' })
  if (destination.value && !sameEndpoint.value) pins.push({ id: 'destination', place: destination.value, role: 'B' })
  return pins
})
const viewHeights = computed(() => ({ '--map-height': `${props.height}px`, '--map-mobile-height': `${props.mobileHeight}px` }))
const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(value, max))
const tooltipPosition = computed(() => {
  const { x, y } = cursor.value
  const { width: w, height: h } = tooltipSize.value
  const width = frame.value?.clientWidth ?? 0
  const height = frame.value?.clientHeight ?? 0
  const gap = 14
  const pad = 8
  const positions = [[x + gap, y - h / 2], [x - gap - w, y - h / 2], [x - w / 2, y + gap], [x - w / 2, y - gap - h]] as const
  const found = positions.find(([left, top]) => left >= pad && top >= pad && left + w <= width - pad && top + h <= height - pad)
  const [left, top] = found ?? [clamp(x + gap, pad, width - w - pad), clamp(y - h / 2, pad, height - h - pad)]
  return { left: `${left}px`, top: `${top}px` }
})

function pointAtCursor(event: PointerEvent, pin: Pin) {
  if (event.pointerType === 'touch' || !frame.value) return
  const rect = frame.value.getBoundingClientRect()
  cursor.value = { x: event.clientX - rect.left, y: event.clientY - rect.top }
  hovered.value = pin
}

function dismissDetails() {
  hovered.value = undefined
  pinned.value = undefined
}

function buildPin(pin: Pin) {
  const button = document.createElement('button')
  button.type = 'button'
  button.className = 'map-pin-hit'
  pinButtons.set(pin.id, button)
  button.setAttribute('aria-pressed', 'false')
  button.setAttribute('aria-label', [pin.role, pin.place.name].filter(Boolean).join(': '))
  const symbol = document.createElement('span')
  symbol.className = `map-pin-symbol${pin.role ? ` map-pin-${pin.role.toLowerCase()}` : ''}`
  symbol.setAttribute('aria-hidden', 'true')
  if (pin.role) {
    symbol.textContent = pin.role
  } else {
    const icon = document.createElement('span')
    icon.className = 'map-pin-icon'
    render(h(MapPin, { size: 10, strokeWidth: 2.5 }), icon)
    symbol.append(icon)
  }
  button.append(symbol)
  L.DomEvent.disableClickPropagation(button)
  button.addEventListener('pointerenter', event => pointAtCursor(event, pin))
  button.addEventListener('pointermove', event => pointAtCursor(event, pin))
  button.addEventListener('pointerleave', () => { if (hovered.value?.id === pin.id) hovered.value = undefined })
  button.addEventListener('focus', () => map?.panInside(latLng(pin.place.point), { padding: [24, 28], animate: false }))
  button.addEventListener('click', () => { pinned.value = pinned.value?.id === pin.id ? undefined : pin })
  return L.marker(latLng(pin.place.point), {
    keyboard: false,
    zIndexOffset: pin.role ? 1000 : 0,
    icon: L.divIcon({ className: 'map-pin', html: button, iconSize: [44, 44], iconAnchor: [22, 22] }),
  })
}

function renderPins() {
  if (!pinLayer) return
  dismissDetails()
  pinLayer.clearLayers()
  pinButtons.clear()
  const places = props.markers.filter(marker => !endpoints.value.some(pin => samePoint(marker, pin.place)))
  for (const pin of [...places.map(place => ({ id: place.id, place })), ...endpoints.value]) buildPin(pin).addTo(pinLayer)
}

function fitView() {
  if (!map) return
  const points = [ ...endpoints.value.map(pin => pin.place.point), ...(route.value?.points ?? []) ]
  if (points.length > 1 && !sameEndpoint.value) {
    map.fitBounds(L.latLngBounds(points.map(latLng)), { padding: [48, 48], maxZoom: props.zoom ?? 16, animate: false })
  } else if (points[0] || props.center) {
    map.setView(latLng((points[0] ?? props.center)!), props.zoom ?? 14, { animate: false })
  } else if (props.markers.length) {
    map.fitBounds(L.latLngBounds(props.markers.map(place => latLng(place.point))), { padding: [48, 48], maxZoom: props.zoom ?? 15, animate: false })
  } else {
    map.setView([18, 0], props.zoom ?? 2, { animate: false })
  }
}

function stopRouteAnimation() {
  for (const animation of routeAnimations) animation.cancel()
  routeAnimations = []
}

function renderRoute(data?: MapRoute) {
  if (!routeLayer) return
  stopRouteAnimation()
  routeLayer.clearLayers()
  if (!data) return
  fitView()
  const points = data.points.map(latLng)
  if (start.value) points.unshift(latLng(start.value.point))
  if (destination.value) points.push(latLng(destination.value.point))
  const layers = [
    L.polyline(points, { color: 'var(--h-panel)', opacity: 1, weight: 8, interactive: false, className: 'map-route-casing' }),
    L.polyline(points, { color: 'var(--map-route)', opacity: 1, weight: 5, interactive: false, className: 'map-route-line' }),
  ]
  for (const layer of layers) layer.addTo(routeLayer)
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const line = layers[1]?.getElement()
  if (!(line instanceof SVGPathElement)) return
  const length = line.getTotalLength()
  if (!length) return
  const dash = `${length + 8}px`
  for (const layer of layers) {
    const path = layer.getElement()
    if (!path) continue
    const animation = path.animate([
      { strokeDasharray: `${dash} ${dash}`, strokeDashoffset: dash, opacity: 0, offset: 0 },
      { opacity: 1, offset: 0.02 },
      { strokeDasharray: `${dash} ${dash}`, strokeDashoffset: '0px', opacity: 1, offset: 1 },
    ], { duration: 800, easing: 'ease-out' })
    routeAnimations.push(animation)
  }
}

function observeTileTheme(element: HTMLElement, update: (theme: 'light' | 'dark') => void) {
  const media = matchMedia('(prefers-color-scheme: dark)')
  const context = document.createElement('canvas').getContext('2d', { willReadFrequently: true })
  function brightness(value: string) {
    if (!context || !CSS.supports('color', value)) return undefined
    context.clearRect(0, 0, 1, 1)
    context.fillStyle = value
    context.fillRect(0, 0, 1, 1)
    const [red = 0, green = 0, blue = 0, alpha = 0] = context.getImageData(0, 0, 1, 1).data
    return alpha === 255 ? (0.2126 * red + 0.7152 * green + 0.0722 * blue) / 255 : undefined
  }
  function refresh() {
    const style = getComputedStyle(element)
    const background = brightness(style.getPropertyValue('--background').trim())
    const foreground = brightness(style.getPropertyValue('--h-fg').trim())
    const dark = background !== undefined ? background < 0.5 : foreground !== undefined ? foreground > 0.5 : media.matches
    update(dark ? 'dark' : 'light')
  }
  const observer = new MutationObserver(refresh)
  for (let ancestor: HTMLElement | null = element; ancestor; ancestor = ancestor.parentElement) {
    observer.observe(ancestor, { attributes: true, attributeFilter: ['class', 'style', 'data-theme'] })
  }
  observer.observe(document.head, { subtree: true, childList: true, characterData: true })
  media.addEventListener('change', refresh)
  refresh()
  return () => {
    observer.disconnect()
    media.removeEventListener('change', refresh)
  }
}

watch([start, destination, mode, retries], async ([from, to, travelMode], _, onCleanup) => {
  route.value = undefined
  failed.value = false
  loading.value = false
  if (!from || !to || samePoint(from, to)) return
  const request = new AbortController()
  onCleanup(() => request.abort())
  loading.value = true
  try {
    const result = await loadRoute(travelMode, from.point, to.point, AbortSignal.any([request.signal, AbortSignal.timeout(16000)]))
    if (!request.signal.aborted) route.value = result
  } catch {
    if (!request.signal.aborted) failed.value = true
  } finally {
    if (!request.signal.aborted) loading.value = false
  }
}, { immediate: Boolean(props.directions) })
watch([endpoints, () => props.markers], () => { renderPins(); fitView() })
watch(route, renderRoute)
watch(pinned, (pin, previous) => {
  if (previous) pinButtons.get(previous.id)?.setAttribute('aria-pressed', 'false')
  if (pin) pinButtons.get(pin.id)?.setAttribute('aria-pressed', 'true')
})
watch(tooltip, element => {
  tooltipObserver?.disconnect()
  if (!element) return
  tooltipObserver = new ResizeObserver(([entry]) => {
    if (entry) tooltipSize.value = { width: element.offsetWidth, height: element.offsetHeight }
  })
  tooltipObserver.observe(element)
})

onMounted(() => {
  if (!canvas.value) return
  const instance = L.map(canvas.value, {
    attributionControl: false, zoomControl: false, minZoom: 2, maxZoom: 19,
    zoomAnimation: false, markerZoomAnimation: false, worldCopyJump: true,
  })
  map = instance
  const tileUrls = (theme: 'light' | 'dark') => {
    const style = theme === 'dark' ? 'Dark_Gray' : 'Light_Gray'
    const base = `https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_${style}_Base/MapServer/tile/{z}/{y}/{x}`
    const labels = `https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_${style}_Reference/MapServer/tile/{z}/{y}/{x}`
    return { base, labels }
  }
  const tiles = L.tileLayer(tileUrls('light').base, { maxZoom: 19 })
  const labels = L.tileLayer(tileUrls('light').labels, { maxZoom: 19 })
  stopThemeObserver = observeTileTheme(canvas.value, theme => {
    const urls = tileUrls(theme)
    tiles.setUrl(urls.base)
    labels.setUrl(urls.labels)
  })
  let errors = 0
  const tileError = () => { errors++; tileUnavailable.value = errors > 0 }
  const tileLoad = () => { if (errors === 0) tileUnavailable.value = false }
  tiles.on('loading', () => { errors = 0 })
  labels.on('loading', () => { errors = 0 })
  tiles.on('tileerror', tileError)
  labels.on('tileerror', tileError)
  tiles.on('load', tileLoad)
  labels.on('load', tileLoad)
  tiles.addTo(instance)
  labels.addTo(instance)
  routeLayer = L.layerGroup().addTo(instance)
  pinLayer = L.layerGroup().addTo(instance)
  instance.on('click', dismissDetails)
  instance.on('movestart', () => {
    hovered.value = undefined
    stopRouteAnimation()
  })
  instance.on('zoomend', () => { zoomLevel.value = instance.getZoom() })
  fitView()
  renderPins()
  renderRoute(route.value)
  mapObserver = new ResizeObserver(() => instance.invalidateSize({ pan: false }))
  mapObserver.observe(canvas.value)
})

onBeforeUnmount(() => {
  mapObserver?.disconnect()
  tooltipObserver?.disconnect()
  stopThemeObserver?.()
  stopRouteAnimation()
  map?.remove()
})
</script>

<template>
  <section class="map-view min-w-0 rounded-lg border border-border bg-card text-card-foreground shadow-sm" :aria-label="label">
    <div ref="frame" class="map-frame relative isolate overflow-clip rounded-t-[inherit] bg-muted" :style="viewHeights" @pointerleave="hovered = undefined" @keydown.esc="dismissDetails">
      <div ref="canvas" class="map-canvas absolute inset-0 z-0 !bg-muted" role="group" :aria-label="label" />
      <div class="absolute top-2.5 right-2.5 z-10 grid divide-y divide-border rounded-md border border-border bg-card text-card-foreground shadow-sm">
        <Button type="button" variant="ghost" size="icon" class="size-11" aria-label="Zoom in" title="Zoom in" :disabled="zoomLevel >= 19" @click="map?.zoomIn()"><Plus aria-hidden="true" /></Button>
        <Button type="button" variant="ghost" size="icon" class="size-11" aria-label="Zoom out" title="Zoom out" :disabled="zoomLevel <= 2" @click="map?.zoomOut()"><Minus aria-hidden="true" /></Button>
        <Button type="button" variant="ghost" size="icon" class="size-11" aria-label="Reset map view" title="Reset map view" @click="fitView"><LocateFixed aria-hidden="true" /></Button>
      </div>
      <p v-if="tileUnavailable" class="pointer-events-none absolute bottom-2.5 left-2.5 z-10 rounded-md border border-border bg-card px-2 py-1 text-xs text-muted-foreground" role="status">Some map tiles are unavailable.</p>
      <Card v-if="pinned" class="absolute bottom-2.5 left-2.5 z-20 w-60 max-w-[calc(100%-1.25rem)] rounded-lg border border-border p-2.5 pr-12 shadow-sm ring-0" aria-live="polite">
        <MapPlaceDetails :place="pinned.place" :role="pinned.role" />
        <Button type="button" variant="ghost" size="icon" class="absolute top-0 right-0 size-11" aria-label="Close place details" @click="pinned = undefined"><X aria-hidden="true" /></Button>
      </Card>
      <div v-if="hovered && !pinned" ref="tooltip" class="pointer-events-none absolute z-30 w-[218px] max-w-[calc(100%-1rem)] rounded-lg border border-border bg-popover p-2.5 shadow-sm"
        :style="tooltipPosition" role="tooltip">
        <MapPlaceDetails :place="hovered.place" :role="hovered.role" />
      </div>
    </div>
    <MapDirections v-if="directions" v-model:start="start" v-model:destination="destination" v-model:mode="mode"
      :route="route" :status="status" :failed="failed" :loading="loading" @retry="retries++" />
    <footer class="border-t border-border px-3 py-1.5 text-[10px] leading-tight text-muted-foreground">
      <span><a href="https://www.esri.com/" class="hover:underline focus-visible:underline" target="_blank" rel="noopener noreferrer">Tiles © Esri</a> — Esri, HERE, Garmin, <a href="https://www.openstreetmap.org/copyright" class="hover:underline focus-visible:underline" target="_blank" rel="noopener noreferrer">© OpenStreetMap contributors</a><span v-if="directions"> · Routing: OSM.de · Transitous</span></span>
    </footer>
  </section>
</template>

<style scoped>
.map-view { --map-route: oklch(0.52 0.18 252); }
.map-frame { height: var(--map-mobile-height); }
@container (min-width: 620px) { .map-frame { height: var(--map-height); } }
.map-canvas { overflow: clip; }
.map-canvas :deep(.leaflet-marker-icon) { background: none; border: 0; }
.map-canvas :deep(.map-pin-hit) {
  display: grid;
  width: 44px;
  height: 44px;
  place-items: center;
  cursor: pointer;
  border: 0;
  background: transparent;
}
.map-canvas :deep(.map-pin-symbol) {
  display: grid;
  width: 22px;
  height: 22px;
  place-items: center;
  border: 2px solid oklch(0.94 0 0);
  border-radius: 50%;
  background: oklch(0.24 0.01 252);
  color: oklch(0.99 0 0);
  box-shadow: 0 1px 3px oklch(0 0 0 / 35%);
  font: 700 12px/1 system-ui;
  transform-origin: center;
  transition: scale 130ms ease;
}
.map-canvas :deep(.map-pin-icon) { display: grid; place-items: center; }
.map-canvas :deep(.map-pin-icon svg) { width: 12px; height: 12px; }
.map-canvas :deep(.map-pin-a), .map-canvas :deep(.map-pin-b) { width: 27px; height: 27px; }
.map-canvas :deep(.map-pin-b) { background: var(--map-route); color: oklch(0.99 0 0); }
.map-canvas :deep(.map-pin-hit:hover .map-pin-symbol), .map-canvas :deep(.map-pin-hit:active .map-pin-symbol), .map-canvas :deep(.map-pin-hit[aria-pressed=true] .map-pin-symbol) { scale: 0.88; }
.map-canvas :deep(.map-pin-hit:focus-visible) { outline: none; }
.map-canvas :deep(.map-pin-hit:focus-visible .map-pin-symbol) { outline: 2px solid var(--ring); outline-offset: 2px; }
</style>
