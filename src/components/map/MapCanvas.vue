<script setup lang="ts">
import { h, onBeforeUnmount, onMounted, ref, render, watch } from 'vue'
import { LocateFixed, MapPin, Minus, Plus } from '@lucide/vue'
import * as L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { Button } from '@/components/ui/button'
import type { MapBounds, MapPinData, MapPoint, MapRoute } from './types'

const props = defineProps<{
  label: string
  center: MapPoint
  zoom: number
  pins: readonly MapPinData[]
  activePin?: string
}>()
const emit = defineEmits<{ select: [pin: MapPinData]; reset: []; moveend: [] }>()
const canvas = ref<HTMLDivElement>()
const tileUnavailable = ref(false)
const minZoom = 2
const maxZoom = 19
const focusZoom = 16
const zoomLevel = ref(props.zoom)
let covered = 0
let programmatic = false
const latLng = ([lon, lat]: MapPoint): L.LatLngTuple => [lat, lon]
const pinButtons = new Map<string, HTMLButtonElement>()
const pinIcons: HTMLElement[] = []
let map: L.Map | undefined
let pinLayer: L.LayerGroup | undefined
let routeLayer: L.LayerGroup | undefined
let mapObserver: ResizeObserver | undefined
let stopThemeObserver: (() => void) | undefined
let routeAnimations: Animation[] = []

function moveProgrammatically(move: () => void) {
  programmatic = true
  try {
    move()
  } finally {
    programmatic = false
  }
}

function fit(points: readonly MapPoint[], coveredHeight: number) {
  const instance = map
  if (!instance) return
  covered = coveredHeight
  moveProgrammatically(() => {
    if (!points.length) {
      instance.setView(latLng(props.center), props.zoom, { animate: false })
      return
    }
    const padding = Math.min(coveredHeight, instance.getSize().y - 128)
    const top = Math.min(110, Math.max(36, instance.getSize().y - padding - 100))
    instance.fitBounds(L.latLngBounds(points.map(latLng)), {
      paddingTopLeft: [40, top], paddingBottomRight: [72, 24 + Math.max(0, padding)],
      maxZoom: focusZoom, animate: false,
    })
  })
}

function buildPin(pin: MapPinData) {
  const button = document.createElement('button')
  button.type = 'button'
  button.className = 'map-pin-hit'
  pinButtons.set(pin.id, button)
  button.setAttribute('aria-label', [pin.role, pin.place.name].filter(Boolean).join(': '))
  const symbol = document.createElement('span')
  symbol.className = `map-pin-symbol${pin.role ? ` map-pin-${pin.role.toLowerCase()}` : ''}`
  symbol.setAttribute('aria-hidden', 'true')
  if (pin.role) {
    symbol.textContent = pin.role
  } else {
    pinIcons.push(symbol)
    render(h(MapPin, { size: 19, strokeWidth: 2.25 }), symbol)
  }
  button.append(symbol)
  L.DomEvent.disableClickPropagation(button)
  button.addEventListener('focus', () => moveProgrammatically(() => {
    map?.panInside(latLng(pin.place.point), { paddingTopLeft: [28, 24], paddingBottomRight: [28, covered + 28], animate: false })
  }))
  button.addEventListener('click', () => emit('select', pin))
  return L.marker(latLng(pin.place.point), {
    keyboard: false,
    zIndexOffset: pin.role ? 1000 : 0,
    icon: L.divIcon({ className: 'map-pin', html: button, iconSize: [52, 52], iconAnchor: [26, 26] }),
  })
}

function updatePinSelection() {
  for (const [id, button] of pinButtons) {
    const active = id === props.activePin
    button.setAttribute('aria-pressed', String(active))
    button.parentElement?.classList.toggle('map-pin-active', active)
  }
}

function clearPins() {
  for (const icon of pinIcons.splice(0)) render(null, icon)
  pinLayer?.clearLayers()
  pinButtons.clear()
}

function renderPins() {
  if (!pinLayer) return
  clearPins()
  for (const pin of props.pins) buildPin(pin).addTo(pinLayer)
  updatePinSelection()
}

function focusPin(id: string) {
  const button = pinButtons.get(id)
  button?.focus({ preventScroll: true })
}

function stopRouteAnimation() {
  for (const animation of routeAnimations) animation.cancel()
  routeAnimations = []
}

function drawRoute(data?: MapRoute, endpoints?: [MapPoint, MapPoint]) {
  if (!routeLayer) return
  stopRouteAnimation()
  routeLayer.clearLayers()
  if (!data) return
  const points = data.points.map(latLng)
  if (endpoints) {
    points.unshift(latLng(endpoints[0]))
    points.push(latLng(endpoints[1]))
  }
  const layers = [
    L.polyline(points, { color: 'var(--h-panel)', opacity: 1, weight: 8, interactive: false, className: 'map-route-casing' }),
    L.polyline(points, { color: 'var(--h-acc)', opacity: 1, weight: 5, interactive: false, className: 'map-route-line' }),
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

watch(() => props.pins, renderPins)
watch(() => props.activePin, updatePinSelection)

onMounted(() => {
  if (!canvas.value) return
  const instance = L.map(canvas.value, {
    attributionControl: false, zoomControl: false, minZoom, maxZoom,
    zoomAnimation: false, markerZoomAnimation: false, worldCopyJump: true,
  })
  map = instance
  const tileUrl = (theme: 'light' | 'dark') => {
    const style = theme === 'dark' ? 'Dark_Gray' : 'Light_Gray'
    return `https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_${style}_Base/MapServer/tile/{z}/{y}/{x}`
  }
  const tiles = L.tileLayer(tileUrl('light'), { maxZoom, maxNativeZoom: focusZoom })
  stopThemeObserver = observeTileTheme(canvas.value, theme => tiles.setUrl(tileUrl(theme)))
  let errors = 0
  tiles.on('loading', () => { errors = 0 })
  tiles.on('tileerror', () => { errors++; tileUnavailable.value = true })
  tiles.on('load', () => { tileUnavailable.value = errors > 0 })
  tiles.addTo(instance)
  routeLayer = L.layerGroup().addTo(instance)
  pinLayer = L.layerGroup().addTo(instance)
  instance.on('movestart', stopRouteAnimation)
  instance.on('moveend', () => { if (!programmatic) emit('moveend') })
  instance.on('zoomend', () => { zoomLevel.value = instance.getZoom() })
  fit([], 0)
  renderPins()
  mapObserver = new ResizeObserver(() => moveProgrammatically(() => { instance.invalidateSize({ pan: false }) }))
  mapObserver.observe(canvas.value)
})

onBeforeUnmount(() => {
  mapObserver?.disconnect()
  stopThemeObserver?.()
  stopRouteAnimation()
  clearPins()
  map?.remove()
})

function centerPoint(): MapPoint {
  const point = map?.getCenter().wrap()
  return point ? [point.lng, point.lat] : props.center
}

function bounds(): MapBounds | undefined {
  const box = map?.getBounds()
  if (box) return { west: box.getWest(), south: box.getSouth(), east: box.getEast(), north: box.getNorth() }
}

defineExpose({ fit, drawRoute, focusPin, centerPoint, bounds })
</script>

<template>
  <div ref="canvas" class="map-canvas absolute inset-0 z-0 !bg-muted" role="group" :aria-label="label" :data-zoom="zoomLevel" />
  <div class="absolute top-2.5 right-2.5 z-10 grid divide-y divide-border rounded-lg border border-border bg-card text-card-foreground shadow-sm">
    <Button type="button" variant="ghost" size="icon" class="size-11" aria-label="Zoom in" title="Zoom in" :disabled="zoomLevel >= maxZoom" @click="map?.zoomIn()"><Plus aria-hidden="true" /></Button>
    <Button type="button" variant="ghost" size="icon" class="size-11" aria-label="Zoom out" title="Zoom out" :disabled="zoomLevel <= minZoom" @click="map?.zoomOut()"><Minus aria-hidden="true" /></Button>
    <Button type="button" variant="ghost" size="icon" class="size-11" aria-label="Reset map view" title="Reset map view" @click="emit('reset')"><LocateFixed aria-hidden="true" /></Button>
  </div>
  <p v-if="tileUnavailable" class="pointer-events-none absolute top-12 left-2.5 z-10 max-w-48 rounded-md border border-border bg-card px-2 py-1 text-xs text-muted-foreground" role="status">Some map tiles are unavailable.</p>
</template>

<style scoped>
.map-canvas { overflow: clip; }
.map-canvas :deep(.leaflet-tile-pane) { filter: saturate(0.65); }
.map-canvas :deep(.leaflet-marker-icon) { background: none; border: 0; }
.map-canvas :deep(.map-pin-active) { z-index: 10000 !important; }
.map-canvas :deep(.map-pin-hit) {
  display: grid;
  width: 52px;
  height: 52px;
  place-items: center;
  cursor: pointer;
  border: 0;
  background: transparent;
}
.map-canvas :deep(.map-pin-symbol) {
  display: grid;
  width: 36px;
  height: 36px;
  place-items: center;
  border: 3px solid var(--color-white);
  border-radius: 50%;
  background: var(--h-acc);
  color: var(--h-on-acc);
  box-shadow: var(--shadow-sm);
  font: inherit;
  font-size: 14px;
  font-weight: 700;
  transition: transform 140ms ease-out;
}
.map-canvas :deep(.map-pin-a), .map-canvas :deep(.map-pin-b) { width: 40px; height: 40px; }
.map-canvas :deep(.map-pin-a) { background: var(--h-fg); color: var(--h-panel); }
.map-canvas :deep(.map-pin-hit[aria-pressed="true"] .map-pin-symbol) {
  box-shadow: 0 0 0 4px color-mix(in srgb, var(--h-acc) 30%, transparent), var(--shadow-sm);
}
.map-canvas :deep(.map-pin-hit:hover .map-pin-symbol),
.map-canvas :deep(.map-pin-hit:active .map-pin-symbol) { transform: scale(1.08); }
.map-canvas :deep(.map-pin-hit:focus-visible) { outline: none; }
.map-canvas :deep(.map-pin-hit:focus-visible .map-pin-symbol) { outline: 2px solid var(--h-acc); outline-offset: 2px; }
@media (prefers-reduced-motion: reduce) {
  .map-canvas :deep(.map-pin-symbol) { transition: none; }
}
</style>