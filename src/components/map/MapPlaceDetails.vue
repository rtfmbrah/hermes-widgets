<script setup lang="ts">
import { computed } from 'vue'
import { Clock, Phone } from '@lucide/vue'
import type { MapPlace } from './types'

const props = defineProps<{ place: MapPlace; role?: 'A' | 'B' }>()
const street = computed(() => [props.place.street, props.place.houseNumber].filter(Boolean).join(' '))
const locality = computed(() => [props.place.postcode, props.place.city].filter(Boolean).join(' '))
</script>

<template>
  <div class="min-w-0 wrap-break-word text-[13px] leading-snug text-muted-foreground">
    <p v-if="role" class="mb-1 text-xs font-medium text-muted-foreground">{{ role === 'A' ? 'Route start' : 'Route destination' }}</p>
    <h3 class="mb-0.5 text-[15px] font-semibold text-foreground">{{ place.name }}</h3>
    <p v-if="street && street !== place.name">{{ street }}</p>
    <p v-else-if="!street && !locality && place.address">{{ place.address }}</p>
    <p v-if="locality">{{ locality }}</p>
    <p v-if="place.district">{{ place.district }}</p>
    <div v-if="place.hours?.length || place.phone" class="mt-1.5 grid gap-1 border-t border-border pt-1.5">
      <div v-if="place.hours?.length" class="flex items-start gap-1.5">
        <Clock class="mt-px size-3 shrink-0" aria-hidden="true" />
        <div>
          <span class="sr-only">Opening hours</span>
          <p v-for="hour in place.hours" :key="hour">{{ hour }}</p>
        </div>
      </div>
      <p v-if="place.phone" class="flex items-center gap-1.5"><Phone class="size-3 shrink-0" aria-hidden="true" /><span class="sr-only">Phone</span>{{ place.phone }}</p>
    </div>
  </div>
</template>
