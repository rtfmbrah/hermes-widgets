<script setup lang="ts">
import { computed } from 'vue'
import { ArrowDownUp, ArrowLeftRight, Bike, Car, Footprints, LoaderCircle, TrainFront, X } from '@lucide/vue'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import MapAddressField from './MapAddressField.vue'
import type { MapMode, MapPlace, MapRoute } from './types'

const props = defineProps<{ route?: MapRoute; status: string; failed: boolean; loading: boolean; suggestionLimit?: number; suggestionTarget?: HTMLElement }>()
const emit = defineEmits<{ retry: []; close: [] }>()
const start = defineModel<MapPlace | undefined>('start')
const destination = defineModel<MapPlace | undefined>('destination')
const mode = defineModel<MapMode>('mode', { required: true })
const modes = [
  { key: 'drive', label: 'Drive', icon: Car },
  { key: 'bike', label: 'Bike', icon: Bike },
  { key: 'walk', label: 'Walk', icon: Footprints },
  { key: 'transit', label: 'Transit', icon: TrainFront },
] as const
const indicator = computed(() => `translateX(${100 * modes.findIndex(item => item.key === mode.value)}%)`)
const distance = computed(() => {
  const meters = props.route?.distanceMeters
  if (meters === undefined) return ''
  return meters < 1000 ? `${Math.round(meters)} m` : `${new Intl.NumberFormat('en', { maximumFractionDigits: 1 }).format(meters / 1000)} km`
})
const duration = computed(() => {
  const seconds = props.route?.durationSeconds
  if (seconds === undefined) return ''
  if (seconds < 60) return `${Math.round(seconds)} sec`
  const minutes = Math.round(seconds / 60)
  const hours = Math.floor(minutes / 60)
  return hours ? `${hours} h${minutes % 60 ? ` ${minutes % 60} min` : ''}` : `${minutes} min`
})

function selectMode(value: unknown) {
  const match = modes.find(item => item.key === value)
  if (match) mode.value = match.key
}

function swap() {
  const previous = start.value
  start.value = destination.value
  destination.value = previous
}
</script>

<template>
  <div class="grid min-w-0 gap-2" role="group" aria-label="Route planner">
    <div class="-mt-1 flex items-center justify-between">
      <h3 class="text-[15px] font-semibold">Route</h3>
      <Button type="button" variant="ghost" size="icon" class="size-11" aria-label="Close route planner" @click="emit('close')"><X aria-hidden="true" /></Button>
    </div>
    <div class="grid min-w-0 grid-cols-[minmax(0,1fr)_44px] items-center gap-1.5 @min-[620px]:grid-cols-[minmax(0,1fr)_44px_minmax(0,1fr)]">
      <MapAddressField v-model="start" label="Starting point" placeholder="Starting point" badge="A" :limit="suggestionLimit" :suggestion-target="suggestionTarget" class="col-start-1 row-start-1" />
      <MapAddressField v-model="destination" label="Destination" placeholder="Destination" badge="B" :limit="suggestionLimit" :suggestion-target="suggestionTarget" class="col-start-1 row-start-2 @min-[620px]:col-start-3 @min-[620px]:row-start-1" />
      <Button type="button" variant="outline" size="icon" class="col-start-2 row-span-2 row-start-1 size-11 @min-[620px]:row-span-1"
        aria-label="Swap start and destination" title="Swap start and destination" :disabled="!start || !destination" @click="swap">
        <ArrowDownUp class="@min-[620px]:hidden" aria-hidden="true" />
        <ArrowLeftRight class="hidden @min-[620px]:block" aria-hidden="true" />
      </Button>
    </div>
    <Tabs :model-value="mode" class="min-w-0 gap-1" @update:model-value="selectMode">
      <TabsList variant="line" class="relative grid !h-auto w-full grid-cols-4 gap-0 border-b border-border p-0" aria-label="Transport mode">
        <span aria-hidden="true" class="map-mode-indicator pointer-events-none absolute bottom-0 left-0 h-0.5 w-1/4 bg-primary" :style="{ transform: indicator }" />
        <TabsTrigger v-for="item in modes" :key="item.key" :value="item.key"
          class="h-11 min-w-0 gap-1 px-0.5 text-xs after:hidden data-active:text-primary @min-[620px]:text-[13px]">
          <component :is="item.icon" class="size-4" aria-hidden="true" /><span>{{ item.label }}</span>
        </TabsTrigger>
      </TabsList>
      <TabsContent v-for="item in modes" :key="item.key" :value="item.key" class="min-w-0">
        <div v-if="mode === item.key" class="flex min-h-8 min-w-0 items-center justify-between gap-2">
          <div class="min-w-0" role="status" aria-atomic="true" :aria-busy="loading">
            <template v-if="route">
              <p class="flex items-baseline gap-2 text-sm leading-tight tabular-nums text-muted-foreground">
                <strong class="shrink-0 text-base font-semibold text-foreground">{{ duration }}</strong>
                <span v-if="distance" class="shrink-0">{{ distance }}</span>
                <span v-if="route.transitLines?.length" class="truncate" :title="route.transitLines.join(' · ')">{{ route.transitLines.join(' · ') }}</span>
              </p>
            </template>
            <p v-else class="flex items-center gap-2 text-sm text-muted-foreground">
              <LoaderCircle v-if="loading" class="size-4 shrink-0 motion-safe:animate-spin" aria-hidden="true" />{{ status }}
            </p>
          </div>
          <Button v-if="failed" type="button" variant="outline" class="h-11" @click="emit('retry')">Retry</Button>
        </div>
      </TabsContent>
    </Tabs>
  </div>
</template>

<style scoped>
.map-mode-indicator { transition: transform 200ms ease-out; }
@media (prefers-reduced-motion: reduce) { .map-mode-indicator { transition: none; } }
</style>
