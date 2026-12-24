<script setup lang="ts">
import MapView from '@/components/map/MapView.vue'
import type { MapDirectionsOptions } from '@/components/map/types'
import { markers, station } from './map-demo-data'

const directions: MapDirectionsOptions = {
  start: station,
  destination: markers.find(marker => marker.id === 'osm-node-2419064718'),
}
</script>

<template>
  <div class="hw-scope hw-widget !p-0">
    <MapView :markers="markers" :directions="directions" :height="690" :mobile-height="580" label="Cologne interactive map" />
  </div>
</template>
