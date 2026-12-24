<script setup lang="ts">
import { computed } from 'vue'
import { ArrowDownUp, ArrowLeftRight, Bike, Car, Footprints, LoaderCircle, TrainFront } from '@lucide/vue'
import { Button } from '@/components/ui/button'
import MapAddressField from './MapAddressField.vue'
import type { MapMode, MapPlace, MapRoute } from './types'

const props = defineProps<{ route?: MapRoute; status: string; failed: boolean; loading: boolean }>()
const emit = defineEmits<{ retry: [] }>()
const start = defineModel<MapPlace | undefined>('start')
const destination = defineModel<MapPlace | undefined>('destination')
const mode = defineModel<MapMode>('mode', { required: true })
const modes = [
  { key: 'drive', label: 'Drive', icon: Car },
  { key: 'bike', label: 'Bike', icon: Bike },
  { key: 'walk', label: 'Walk', icon: Footprints },
  { key: 'transit', label: 'Transit', icon: TrainFront },
] as const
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

function swap() {
  const previous = start.value
  start.value = destination.value
  destination.value = previous
}
</script>

<template>
  <div class="relative z-10 grid min-w-0 gap-1 border-t border-border bg-card px-2.5 py-1.5 @min-[620px]:px-3" role="group" aria-label="Directions">
    <div class="grid min-w-0 grid-cols-[minmax(0,1fr)_44px] items-center gap-1 @min-[620px]:grid-cols-[minmax(0,1fr)_44px_minmax(0,1fr)]">
      <MapAddressField v-model="start" label="Start" badge="A" class="col-start-1 row-start-1" />
      <MapAddressField v-model="destination" label="Destination" badge="B" class="col-start-1 row-start-2 @min-[620px]:col-start-3 @min-[620px]:row-start-1" />
      <Button type="button" variant="ghost" size="icon" class="col-start-2 row-span-2 row-start-1 size-11 @min-[620px]:row-span-1"
        aria-label="Swap start and destination" title="Swap start and destination" :disabled="!start || !destination" @click="swap">
        <ArrowDownUp class="@min-[620px]:hidden" aria-hidden="true" />
        <ArrowLeftRight class="hidden @min-[620px]:block" aria-hidden="true" />
      </Button>
    </div>
    <div class="grid min-w-0 grid-cols-4 gap-1" role="group" aria-label="Transport mode">
      <Button v-for="item in modes" :key="item.key" type="button" variant="ghost"
        class="h-11 min-w-0 gap-1 px-1 text-xs text-muted-foreground @min-[620px]:gap-2 @min-[620px]:text-sm"
        :class="mode === item.key && 'bg-accent font-semibold text-accent-foreground ring-1 ring-inset ring-border'"
        :aria-pressed="mode === item.key" @click="mode = item.key">
        <component :is="item.icon" class="!size-4 shrink-0" aria-hidden="true" /><span>{{ item.label }}</span>
      </Button>
    </div>
    <div class="flex min-h-[50px] min-w-0 items-center justify-between gap-2 px-0.5">
      <div class="min-w-0" role="status" aria-atomic="true" :aria-busy="loading">
        <template v-if="route">
          <p class="flex items-baseline gap-2 text-sm leading-tight tabular-nums text-muted-foreground">
            <strong class="text-xl font-semibold text-foreground">{{ duration }}</strong>
            <span v-if="distance">{{ distance }}</span>
            <span v-if="route.transitLines?.length" class="truncate" :title="route.transitLines.join(' · ')">{{ route.transitLines.join(' · ') }}</span>
          </p>
          <p v-if="start && destination" class="truncate text-xs leading-tight text-muted-foreground" :title="`${start.name} → ${destination.name}`">{{ start.name }} → {{ destination.name }}</p>
        </template>
        <p v-else class="flex items-center gap-2 text-sm text-muted-foreground">
          <LoaderCircle v-if="loading" class="size-4 shrink-0 animate-spin" aria-hidden="true" />{{ status }}
        </p>
      </div>
      <Button v-if="failed" type="button" variant="outline" class="h-11" @click="emit('retry')">Retry</Button>
    </div>
  </div>
</template>
