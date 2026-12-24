<script setup lang="ts">
import { computed, nextTick, ref, shallowRef, watch } from 'vue'
import { Route, X } from '@lucide/vue'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import MapAddressField from './MapAddressField.vue'
import MapCanvas from './MapCanvas.vue'
import MapDirections from './MapDirections.vue'
import MapPlaceDetails from './MapPlaceDetails.vue'
import { loadRoute, routeEndpoints } from './services'
import type { MapMode, MapPinData, MapPlace, MapPoint, MapRoute } from './types'

const props = withDefaults(defineProps<{
  center?: MapPoint
  zoom?: number
  height?: number
  mobileHeight?: number
  label?: string
}>(), { center: () => [6.9569, 50.9413], zoom: 13, height: 420, mobileHeight: 360, label: 'Interactive map' })

const frame = ref<HTMLElement>()
const map = ref<InstanceType<typeof MapCanvas>>()
const sheets = ref<HTMLDivElement>()
const explored = shallowRef<MapPlace>()
const focused = shallowRef<MapPlace>()
const planning = ref(false)
const inspected = shallowRef<MapPinData>()
const start = shallowRef<MapPlace>()
const destination = shallowRef<MapPlace>()
const mode = ref<MapMode>('drive')
const route = shallowRef<MapRoute>()
const loading = ref(false)
const failed = ref(false)
const retries = ref(0)
const view = computed(() => planning.value ? 'route' : focused.value ? 'focus' : 'explore')
const endpoints = computed(() => routeEndpoints(start.value, destination.value))
const sameEndpoint = computed(() => start.value && destination.value && !endpoints.value)
const pins = computed<MapPinData[]>(() => {
  if (!planning.value) return focused.value ? [{ id: 'place', place: focused.value }] : []
  const markers: MapPinData[] = []
  if (start.value) markers.push({ id: 'start', place: start.value, role: 'A' })
  if (destination.value && !sameEndpoint.value) markers.push({ id: 'destination', place: destination.value, role: 'B' })
  return markers
})
const status = computed(() => {
  if (!start.value && !destination.value) return 'Choose a start and destination.'
  if (!start.value) return 'Choose a starting point.'
  if (!destination.value) return 'Choose a destination.'
  if (sameEndpoint.value) return 'Start and destination are the same.'
  if (loading.value) return 'Finding a route…'
  if (failed.value) return 'Directions are temporarily unavailable.'
  return mode.value === 'transit' ? 'No transit connection found.' : 'No route found for this mode.'
})
const suggestionLimit = computed(() => Math.min(props.height, props.mobileHeight) < 460 ? 3 : undefined)
const viewHeights = computed(() => ({ '--map-height': `${props.height}px`, '--map-mobile-height': `${props.mobileHeight}px` }))

async function focusControl(selector: string) {
  await nextTick()
  sheets.value?.querySelector<HTMLElement>(selector)?.focus({ preventScroll: true })
}

function focusPlace(place: MapPlace) {
  const entering = !focused.value
  focused.value = place
  explored.value = place
  if (entering) void focusControl('[data-focus-sheet]')
}

function clearFocus() {
  focused.value = undefined
  explored.value = undefined
  void focusControl('input[aria-label="Place search"]')
}

function openPlanner() {
  if (!focused.value) return
  destination.value = focused.value
  mode.value = 'drive'
  planning.value = true
  void focusControl('input[aria-label="Starting point"]')
}

function closePlanner() {
  planning.value = false
  start.value = undefined
  destination.value = undefined
  explored.value = focused.value
  void focusControl('[data-plan-route]')
}

function selectPin(pin: MapPinData) {
  if (planning.value) {
    inspected.value = pin
    void focusControl('[data-place-overlay]')
  } else {
    focusPlace(pin.place)
    fitView()
  }
}

async function closeDetails() {
  const id = inspected.value?.id
  inspected.value = undefined
  await nextTick()
  if (id) map.value?.focusPin(id)
}

function onEscape(event: KeyboardEvent) {
  if (event.defaultPrevented) return
  if (inspected.value) void closeDetails()
  else if (planning.value) closePlanner()
  else if (focused.value) clearFocus()
  else return
  event.preventDefault()
}

function fitView() {
  if (!frame.value || !sheets.value) return
  const active = inspected.value ? frame.value.querySelector<HTMLElement>('[data-place-overlay]') : sheets.value
  const covered = active ? frame.value.clientHeight - active.offsetTop : 0
  const points = inspected.value ? [inspected.value.place.point]
    : [...pins.value.map(pin => pin.place.point), ...(route.value?.points ?? [])]
  map.value?.fit(points, covered)
}

watch([planning, endpoints, mode, retries], async ([enabled, points, travelMode], _, onCleanup) => {
  route.value = undefined
  failed.value = false
  loading.value = false
  if (!enabled || !points) return
  const request = new AbortController()
  onCleanup(() => request.abort())
  loading.value = true
  try {
    const result = await loadRoute(travelMode, ...points, AbortSignal.any([request.signal, AbortSignal.timeout(16000)]))
    if (!request.signal.aborted) route.value = result
  } catch {
    if (!request.signal.aborted) failed.value = true
  } finally {
    if (!request.signal.aborted) loading.value = false
  }
})

watch([pins, inspected, route], ([nextPins, details, nextRoute], [previousPins, previousDetails, previousRoute]) => {
  if (details !== previousDetails || (!details && (nextPins !== previousPins || nextRoute))) fitView()
  if (nextRoute !== previousRoute) map.value?.drawRoute(nextRoute, endpoints.value)
}, { flush: 'post' })
</script>

<template>
  <section ref="frame" class="map-frame relative isolate min-w-0 overflow-hidden rounded-[10px] border border-border bg-card"
    :style="viewHeights" :data-map-view="view" :aria-label="label" @keydown.esc="onEscape">
    <MapCanvas ref="map" :label="label" :center="center" :zoom="zoom" :pins="pins" :active-pin="inspected?.id ?? (focused && !planning ? 'place' : undefined)"
      @select="selectPin" @reset="fitView" />

    <div ref="sheets" class="map-sheets pointer-events-none absolute inset-x-0 bottom-0 z-20 grid">
      <Transition name="map-sheet">
        <Card v-if="!planning" :key="view" data-focus-sheet :tabindex="focused ? -1 : undefined"
          :class="focused
            ? 'pointer-events-auto col-start-1 row-start-1 grid w-full min-w-0 overflow-hidden rounded-t-xl rounded-b-none border-0 border-t border-border bg-card p-0 shadow-sm ring-0 outline-none'
            : 'pointer-events-auto col-start-1 row-start-1 mx-auto mb-4 grid w-[calc(100%-1.25rem)] max-w-xl min-w-0 overflow-visible rounded-lg border border-border bg-card p-2.5 shadow-sm ring-0'">
          <div :class="focused ? 'mx-auto grid w-full max-w-xl gap-2 px-2.5 py-3' : 'min-w-0'">
            <MapAddressField v-model="explored" label="Place search" placeholder="Search addresses or places" :limit="suggestionLimit" @select="focusPlace">
              <template v-if="focused" #action>
                <Button type="button" variant="ghost" size="icon" class="absolute top-0 right-0 size-11 text-muted-foreground"
                  aria-label="Clear place focus" title="Clear focus" @click="clearFocus"><X aria-hidden="true" /></Button>
              </template>
            </MapAddressField>
            <template v-if="focused">
              <Separator />
              <div class="flex min-w-0 flex-wrap items-center justify-between gap-2 px-0.5 pb-0.5">
                <MapPlaceDetails class="min-w-0 flex-[1_1_10rem]" :place="focused" />
                <Button type="button" class="h-11 shrink-0 px-3" data-plan-route @click="openPlanner"><Route aria-hidden="true" />Route</Button>
              </div>
            </template>
          </div>
        </Card>
        <Card v-else-if="!inspected" key="route" data-route-sheet
          class="pointer-events-auto col-start-1 row-start-1 grid w-full min-w-0 overflow-hidden rounded-t-xl rounded-b-none border-0 border-t border-border bg-card p-0 shadow-sm ring-0">
          <div class="mx-auto w-full max-w-xl px-2.5 py-3">
            <MapDirections v-model:start="start" v-model:destination="destination" v-model:mode="mode"
              :route="route" :status="status" :failed="failed" :loading="loading" :suggestion-limit="suggestionLimit" @retry="retries++" @close="closePlanner" />
          </div>
        </Card>
      </Transition>
    </div>

    <Transition name="map-sheet">
      <Card v-if="inspected" data-place-overlay tabindex="-1" class="pointer-events-auto absolute inset-x-0 bottom-0 z-30 w-full min-w-0 overflow-hidden rounded-t-xl rounded-b-none border-0 border-t border-border bg-card p-0 shadow-sm ring-0 outline-none" aria-live="polite">
        <div class="relative mx-auto w-full max-w-xl px-2.5 py-3 pr-14">
          <MapPlaceDetails :place="inspected.place" :role="inspected.role" />
          <Button type="button" variant="ghost" size="icon" class="absolute top-2 right-2 size-11" aria-label="Close place details" @click="closeDetails"><X aria-hidden="true" /></Button>
        </div>
      </Card>
    </Transition>

    <footer class="absolute top-2.5 left-2.5 z-10 max-w-[calc(100%-4.5rem)] rounded-md border border-border bg-card/90 px-2 py-1 text-[11px] leading-tight text-muted-foreground shadow-sm">
      <a href="https://www.esri.com/" class="hover:underline focus-visible:underline" target="_blank" rel="noopener noreferrer">Tiles © Esri</a> — Esri, HERE, Garmin, <a href="https://www.openstreetmap.org/copyright" class="hover:underline focus-visible:underline" target="_blank" rel="noopener noreferrer">© OpenStreetMap contributors</a>
    </footer>
  </section>
</template>

<style scoped>
.map-frame { height: var(--map-mobile-height); }
@container (min-width: 620px) { .map-frame { height: var(--map-height); } }
.map-sheet-enter-active { transition: transform 230ms ease-out, opacity 180ms ease-out; }
.map-sheet-leave-active { position: absolute; inset: auto 0 0; pointer-events: none; transition: opacity 140ms ease-out; }
.map-sheet-enter-from { transform: translateY(100%); opacity: 0; }
.map-sheet-leave-to { opacity: 0; }
</style>
