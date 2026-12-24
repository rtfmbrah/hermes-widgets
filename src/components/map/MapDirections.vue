<script setup lang="ts">
import { computed } from 'vue'
import { ArrowDownUp, ArrowLeftRight, Car, ChevronDown } from '@lucide/vue'
import { Button } from '@/components/ui/button'
import type { MapMarker, MapRoute, MapRouteSelection } from './types'

const props = defineProps<{
  route?: MapRoute
  selection?: MapRouteSelection
  places?: readonly MapMarker[]
  narrow: boolean
}>()

const emit = defineEmits<{ 'update:selection': [selection: MapRouteSelection] }>()
const fields = [
  { key: 'startId', label: 'Start', badge: 'A' },
  { key: 'endId', label: 'Destination', badge: 'B' },
] as const
const number = new Intl.NumberFormat('en', { maximumFractionDigits: 1 })
const metrics = computed(() => {
  const { distanceMeters: meters, durationSeconds: seconds } = props.route ?? {}
  return [
    meters === undefined ? '' : meters < 1000 ? `${number.format(meters)} m` : `${number.format(meters / 1000)} km`,
    seconds === undefined ? '' : seconds < 60 ? `${number.format(seconds)} sec` : `${number.format(seconds / 60)} min`,
  ].filter(Boolean).join(' · ')
})

function update(key: keyof MapRouteSelection, event: Event) {
  if (!props.selection) return
  emit('update:selection', { ...props.selection, [key]: (event.target as HTMLSelectElement).value })
}

function swap() {
  if (!props.selection) return
  emit('update:selection', { startId: props.selection.endId, endId: props.selection.startId })
}
</script>

<template>
  <div class="grid min-w-0 gap-2 border-t border-border px-3 py-2" role="group" aria-label="Directions">
    <div
      v-if="selection"
      class="grid min-w-0 items-center gap-x-2 gap-y-1.5"
      :class="narrow ? 'grid-cols-[minmax(0,1fr)_2.5rem]' : 'grid-cols-[minmax(0,1fr)_2.5rem_minmax(0,1fr)]'"
    >
      <label v-for="(field, index) in fields" :key="field.key" class="grid min-w-0 gap-0.5" :class="index ? (narrow ? 'col-start-1 row-start-2' : 'col-start-3 row-start-1') : 'col-start-1 row-start-1'">
        <span class="text-xs font-medium text-muted-foreground">{{ field.label }}</span>
        <span class="relative block min-w-0">
          <span class="pointer-events-none absolute inset-y-0 left-2.5 flex items-center text-xs font-bold" :class="index ? 'text-primary' : 'text-foreground'" aria-hidden="true">{{ field.badge }}</span>
          <select
            :value="selection[field.key]"
            :aria-label="field.label"
            class="h-9 w-full min-w-0 appearance-none truncate rounded-md border border-border bg-card pr-8 pl-7 text-sm font-medium text-foreground focus-visible:outline-2 focus-visible:outline-ring"
            @change="update(field.key, $event)"
          >
            <option v-if="!places?.some(place => place.id === selection?.[field.key])" value="" disabled>Choose a place</option>
            <option v-for="place in places" :key="place.id" :value="place.id">{{ place.name }}</option>
          </select>
          <ChevronDown class="pointer-events-none absolute top-1/2 right-2.5 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
        </span>
      </label>
      <Button
        type="button"
        variant="outline"
        size="icon"
        class="col-start-2 row-start-1 justify-self-center bg-card"
        :class="narrow ? 'row-span-2' : 'self-end'"
        aria-label="Swap start and destination"
        title="Swap start and destination"
        :disabled="!selection.startId || !selection.endId || selection.startId === selection.endId"
        @click="swap"
      >
        <ArrowDownUp v-if="narrow" aria-hidden="true" />
        <ArrowLeftRight v-else aria-hidden="true" />
      </Button>
    </div>
    <div class="flex min-w-0 items-center gap-2.5" role="status">
      <span class="grid size-9 shrink-0 place-items-center rounded-lg bg-secondary text-primary" aria-hidden="true"><Car class="size-[18px]" /></span>
      <div v-if="route" class="min-w-0">
        <p class="flex flex-wrap items-baseline gap-x-2 leading-tight">
          <strong class="text-lg font-semibold tabular-nums text-foreground">{{ metrics || route.label || 'Route' }}</strong>
          <span v-if="metrics" class="text-xs font-medium text-muted-foreground">{{ route.label ?? 'Route' }}</span>
        </p>
        <p class="line-clamp-2 text-sm leading-tight wrap-break-word text-foreground">{{ route.start.name }} → {{ route.end.name }}</p>
      </div>
      <p v-else class="text-sm text-muted-foreground">
        {{ !selection?.startId || !selection?.endId ? 'Choose a start and destination.' : selection.startId === selection.endId ? 'Choose two different places.' : 'No offline route for this pair.' }}
      </p>
    </div>
  </div>
</template>
