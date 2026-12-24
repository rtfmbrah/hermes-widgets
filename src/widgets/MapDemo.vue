<script setup lang="ts">
import MapView from '@/components/map/MapView.vue'
import { cologneRestaurants } from './map-demo-places'

const areaSearchEndpoint = typeof document === 'undefined' ? undefined
  : document.querySelector<HTMLMetaElement>('meta[name=map-area-search]')?.content
    ?? 'https://nominatim.openstreetmap.org/search'
</script>

<template>
  <div class="hw-scope hw-widget">
    <MapView :height="840" :mobile-height="795" label="Cologne interactive map"
      :area-search-endpoint="areaSearchEndpoint" :places="cologneRestaurants" places-label="Restaurants near Cologne" />
  </div>
</template>