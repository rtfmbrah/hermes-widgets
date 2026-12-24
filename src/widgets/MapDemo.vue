<script setup lang="ts">
import MapView from '@/components/map/MapView.vue'
import { areas, labels, lines, markers, route } from './map-demo-data'
</script>

<template>
  <div class="hw-scope hw-widget">
    <h2 class="hw-title">Burger King in Cologne</h2>
    <p class="hw-lead">Select a pin to explore locations within 8 km.</p>

    <MapView
      class="mt-2"
      :areas="areas"
      :lines="lines"
      :labels="labels"
      :markers="markers"
      :route="route"
      :height="225"
      label="Cologne locations and driving route"
      attribution="© OpenStreetMap contributors"
    />
  </div>
</template>
