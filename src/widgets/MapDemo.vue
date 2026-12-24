<script setup lang="ts">
import MapView from '@/components/map/MapView.vue'
import { cologneRestaurants } from './map-demo-places'
</script>

<template>
  <div class="hw-scope hw-widget">
    <MapView :height="840" :mobile-height="795" label="Cologne interactive map" :places="cologneRestaurants" places-label="Restaurants near Cologne" />
  </div>
</template>
