<script setup lang="ts">
import MapView from '@/components/map/MapView.vue'
import type { MapRoutePlanner } from '@/components/map/types'
import { areas, labels, lines, markers, station } from './map-demo-data'
import { routes } from './map-demo-routes'

const routePlanner: MapRoutePlanner = {
  places: [station, ...markers],
  routes,
  initial: { startId: station.id, endId: 'osm-node-2419064718' },
  label: 'Driving',
}
</script>

<template>
  <div class="hw-scope hw-widget !p-0">
    <MapView
      :areas="areas"
      :lines="lines"
      :labels="labels"
      :markers="markers"
      :route-planner="routePlanner"
      :height="296"
      :mobile-height="368"
      map-title="Burger King in Cologne"
      label="Burger King locations and driving directions in Cologne"
      attribution="© OpenStreetMap contributors · Routes by OSRM"
    />
  </div>
</template>
