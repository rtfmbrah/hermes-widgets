<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue'
import { Navigation, X } from '@lucide/vue'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import MapAddressField from './MapAddressField.vue'
import MapCanvas from './MapCanvas.vue'
import MapDirections from './MapDirections.vue'
import MapPlaceDetails from './MapPlaceDetails.vue'
import { loadRoute, routeEndpoints, searchPlacesInBounds } from './services'
import type { MapMarker, MapMode, MapPinData, MapPlace, MapPoint, MapRoute } from './types'

const props = withDefaults(defineProps<{
  center?: MapPoint
  zoom?: number
  height?: number
  mobileHeight?: number
  label?: string
  places?: MapPlace[]
  placesLabel?: string
  areaSearchEndpoint?: string
}>(), { center: () => [6.9569, 50.9413], zoom: 13, height: 420, mobileHeight: 360, label: 'Interactive map', places: () => [] })

const map = ref<InstanceType<typeof MapCanvas>>()
const content = ref<HTMLDivElement>()
const suggestions = ref<HTMLDivElement>()
const sheetHeight = ref<number>()
const searchPlace = shallowRef<MapPlace>()
const results = shallowRef<MapPlace[]>([...props.places])
const generated = ref(results.value.length > 0)
const areaSearch = shallowRef<{ query: string; selected?: MapMarker }>()
const searchStatus = ref('')
const submitting = ref(false)
let areaRequest: AbortController | undefined
let moveTimer: ReturnType<typeof setTimeout> | undefined
const focused = shallowRef<MapPlace | null>(null)
const planning = ref(false)
const inspected = shallowRef<MapPinData>()
const start = shallowRef<MapPlace>()
const destination = shallowRef<MapPlace>()
const mode = ref<MapMode>('drive')
const route = shallowRef<MapRoute>()
const loading = ref(false)
const failed = ref(false)
const retries = ref(0)
let observer: ResizeObserver | undefined
const view = computed(() => inspected.value ? 'endpoint' : planning.value ? 'route'
  : focused.value ? 'focus' : results.value.length ? 'results' : 'explore')
const summary = computed(() => (generated.value && props.placesLabel)
  || `${results.value.length} ${results.value.length === 1 ? 'place' : 'places'}`)
const endpoints = computed(() => routeEndpoints(start.value, destination.value))
const sameEndpoint = computed(() => start.value && destination.value && !endpoints.value)
const placePins = computed(() => results.value.map((place, index) => ({ id: `place-${index}`, place })))
const pins = computed<MapPinData[]>(() => {
  if (!planning.value) return placePins.value
  const markers: MapPinData[] = []
  if (start.value) markers.push({ id: 'start', place: start.value, role: 'A' })
  if (destination.value && !sameEndpoint.value) markers.push({ id: 'destination', place: destination.value, role: 'B' })
  return markers
})
const activePin = computed(() => inspected.value?.id ?? (!planning.value && focused.value
  ? placePins.value.find(pin => pin.place === focused.value)?.id : undefined))
const status = computed(() => {
  if (!start.value && !destination.value) return 'Choose a start and destination.'
  if (!start.value) return 'Choose a starting point.'
  if (!destination.value) return 'Choose a destination.'
  if (sameEndpoint.value) return 'Start and destination are the same.'
  if (loading.value) return 'Finding a route…'
  if (failed.value) return 'Directions are temporarily unavailable.'
  return mode.value === 'transit' ? 'No transit connection found.' : 'No route found for this mode.'
})
const suggestionLimit = computed(() => Math.min(props.height, props.mobileHeight) < 460 ? 2 : undefined)
const viewHeights = computed(() => ({ '--map-height': `${props.height}px`, '--map-mobile-height': `${props.mobileHeight}px` }))

async function focusControl(selector: string) {
  await nextTick()
  for (const element of content.value?.querySelectorAll<HTMLElement>(selector) ?? []) {
    if (element.closest('[inert]')) continue
    element.focus({ preventScroll: true })
    break
  }
}

function deactivate(element: Element) {
  element.setAttribute('inert', '')
}

function searchCenter() {
  return map.value?.centerPoint() ?? props.center
}

function cancelAreaSearch() {
  clearTimeout(moveTimer)
  areaRequest?.abort()
  areaRequest = undefined
  submitting.value = false
}

function clearResults() {
  cancelAreaSearch()
  areaSearch.value = undefined
  searchStatus.value = ''
  generated.value = false
  results.value = []
  void nextTick(fitView)
}

function editSearch(query: string) {
  cancelAreaSearch()
  searchStatus.value = ''
  if (!query && !focused.value) clearResults()
}

async function runAreaSearch(search: { query: string; selected?: MapMarker }, refresh = false) {
  cancelAreaSearch()
  const bounds = map.value?.bounds()
  const endpoint = props.areaSearchEndpoint
  if (!bounds || !endpoint) return
  const request = new AbortController()
  areaRequest = request
  submitting.value = !refresh
  if (!refresh) searchStatus.value = ''
  try {
    const places = await searchPlacesInBounds(endpoint, search.query, bounds, searchCenter(), request.signal, search.selected)
    if (request.signal.aborted) return
    if (refresh) {
      results.value = places
      searchStatus.value = places.length ? '' : 'No places found in this map area.'
    } else {
      areaSearch.value = search
      showResults(places)
      searchStatus.value = places.length ? '' : 'No places found in this map area.'
    }
  } catch {
    if (!request.signal.aborted && !refresh) searchStatus.value = 'Search unavailable. Try again.'
  } finally {
    if (areaRequest === request) {
      areaRequest = undefined
      submitting.value = false
    }
  }
}

function submitSearch(query: string, selected?: MapMarker) {
  void runAreaSearch({ query, selected })
}

function chooseWithoutAreaSearch(place?: MapPlace) {
  if (place && !props.areaSearchEndpoint) showResults([place])
}

function movedMap() {
  const search = areaSearch.value
  if (!search || focused.value || planning.value || submitting.value) return
  cancelAreaSearch()
  moveTimer = setTimeout(() => void runAreaSearch(search.selected ? { query: search.selected.name } : search, true), 350)
}

function focusPlace(place: MapPlace) {
  cancelAreaSearch()
  searchStatus.value = ''
  if (focused.value === place) fitView()
  focused.value = place
  searchPlace.value = place
  void focusControl('[data-focus-content]')
}

function showResults(places: MapPlace[]) {
  generated.value = false
  results.value = places
  focused.value = null
  searchPlace.value = undefined
  if (places.length === 1 && places[0]) focusPlace(places[0])
  else if (places.length > 1) void nextTick(fitView)
}

function clearFocus() {
  focused.value = null
  searchPlace.value = undefined
  if (!generated.value && results.value.length === 1) clearResults()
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
  searchPlace.value = focused.value ?? undefined
  void focusControl('[data-plan-route]')
}

function selectPin(pin: MapPinData) {
  if (planning.value) {
    inspected.value = pin
    void focusControl('[data-endpoint-details]')
  } else {
    focusPlace(pin.place)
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

function measureSheet() {
  if (content.value) sheetHeight.value = content.value.offsetHeight
}

function fitView() {
  measureSheet()
  const selected = inspected.value?.place ?? (!planning.value ? focused.value : null)
  const points = selected ? [selected.point] : [...pins.value.map(pin => pin.place.point), ...(route.value?.points ?? [])]
  map.value?.fit(points, (sheetHeight.value ?? 0) + 1)
}

onMounted(() => {
  fitView()
  if (!content.value) return
  observer = new ResizeObserver(measureSheet)
  observer.observe(content.value)
})
onBeforeUnmount(() => {
  observer?.disconnect()
  cancelAreaSearch()
})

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

watch([planning, start, destination, focused, inspected, route], ([, , , , , nextRoute], [, , , , , previousRoute]) => {
  fitView()
  if (nextRoute !== previousRoute) map.value?.drawRoute(nextRoute, endpoints.value)
}, { flush: 'post' })
</script>

<template>
  <section class="map-frame relative isolate min-w-0 overflow-hidden rounded-[10px] border border-border bg-card"
    :style="viewHeights" :data-map-view="view" :aria-label="label" @keydown.esc="onEscape">
    <MapCanvas ref="map" :label="label" :center="center" :zoom="zoom" :pins="pins" :active-pin="activePin"
      @select="selectPin" @reset="fitView" @moveend="movedMap" />

    <div class="map-dock absolute inset-x-0 bottom-0 z-20">
      <Card data-map-sheet class="map-sheet min-w-0 overflow-hidden rounded-t-xl rounded-b-none border-0 border-t border-border bg-card p-0 shadow-sm ring-0"
        :style="{ height: sheetHeight === undefined ? undefined : `${sheetHeight}px` }">
        <div ref="content" class="relative w-full min-w-0 shrink-0">
          <Transition name="map-content" @before-leave="deactivate">
            <div v-if="!planning" key="search" class="map-panel grid min-w-0 gap-2 px-2.5 py-3">
              <MapAddressField v-model="searchPlace" label="Place search" placeholder="Search addresses or places"
                :search-center="searchCenter" :limit="suggestionLimit" :suggestion-target="suggestions" :area-search="Boolean(areaSearchEndpoint)"
                :restored-query="areaSearch?.selected?.name ?? areaSearch?.query" @submit="submitSearch" @edit="editSearch" @update:model-value="chooseWithoutAreaSearch">
                <template v-if="focused" #action>
                  <Button type="button" variant="ghost" size="icon" class="absolute top-0 right-0 size-11 text-muted-foreground"
                    aria-label="Clear place focus" title="Clear focus" @click="clearFocus"><X aria-hidden="true" /></Button>
                </template>
              </MapAddressField>
              <p v-if="submitting || searchStatus" class="px-0.5 text-[13px] text-muted-foreground" role="status">{{ submitting ? 'Searching this map area…' : searchStatus }}</p>
              <div class="relative min-w-0">
                <Transition name="map-content" @before-leave="deactivate">
                  <div v-if="focused" :key="activePin" data-focus-content tabindex="-1" class="map-panel grid min-w-0 gap-2 outline-none">
                    <Separator />
                    <div class="flex min-w-0 flex-wrap items-center justify-between gap-2 px-0.5 pb-0.5">
                      <MapPlaceDetails class="min-w-0 flex-[1_1_10rem]" :place="focused" />
                      <Button type="button" class="h-11 shrink-0 px-3" data-plan-route @click="openPlanner"><Navigation aria-hidden="true" />Route</Button>
                    </div>
                  </div>
                  <p v-else-if="results.length" key="results" class="map-panel px-0.5 text-[13px] text-muted-foreground" role="status">{{ summary }}</p>
                </Transition>
              </div>
            </div>
            <div v-else-if="!inspected" key="route" data-route-panel class="map-panel px-2.5 py-3">
              <MapDirections v-model:start="start" v-model:destination="destination" v-model:mode="mode"
                :route="route" :status="status" :failed="failed" :loading="loading" :suggestion-limit="suggestionLimit" :suggestion-target="suggestions" @retry="retries++" @close="closePlanner" />
            </div>
            <div v-else :key="inspected.id" data-endpoint-details tabindex="-1" class="map-panel relative px-2.5 py-3 pr-14 outline-none" aria-live="polite">
              <MapPlaceDetails :place="inspected.place" :role="inspected.role" />
              <Button type="button" variant="ghost" size="icon" class="absolute top-2 right-2 size-11" aria-label="Close place details" @click="closeDetails"><X aria-hidden="true" /></Button>
            </div>
          </Transition>
        </div>
      </Card>
      <div ref="suggestions" class="pointer-events-none absolute inset-x-2.5 bottom-full pb-1.5 empty:hidden" />
    </div>

    <footer class="absolute top-2.5 left-2.5 z-10 max-w-[calc(100%-4.5rem)] rounded-md border border-border bg-card/90 px-2 py-1 text-[11px] leading-tight text-muted-foreground shadow-sm">
      <a href="https://www.esri.com/" class="hover:underline focus-visible:underline" target="_blank" rel="noopener noreferrer">Tiles © Esri</a> — Esri, HERE, Garmin, <a href="https://www.openstreetmap.org/copyright" class="hover:underline focus-visible:underline" target="_blank" rel="noopener noreferrer">© OpenStreetMap contributors</a>
    </footer>
  </section>
</template>

<style scoped>
.map-frame { height: var(--map-mobile-height); }
@container (min-width: 620px) { .map-frame { height: var(--map-height); } }
.map-dock { animation: map-sheet-in 220ms ease-out both; }
.map-sheet {
  box-sizing: content-box;
  transition: height 220ms ease-out;
}
@keyframes map-sheet-in {
  from { transform: translateY(100%); opacity: 0; }
  to { transform: translateY(0); opacity: 1; }
}
.map-content-enter-active { transition: opacity 180ms ease-out 35ms, transform 200ms ease-out; }
.map-content-leave-active { position: absolute; inset: 0 0 auto; pointer-events: none; transition: opacity 140ms ease-out; }
.map-content-enter-from { transform: translateY(4px); opacity: 0; }
.map-content-leave-to { opacity: 0; }
@media (prefers-reduced-motion: reduce) {
  .map-dock { animation: none; }
  .map-sheet { transition: none; }
  .map-content-enter-active, .map-content-leave-active { transition: none; }
}
</style>