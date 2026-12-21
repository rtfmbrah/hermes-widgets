<script setup lang="ts">
import FunctionPlot from './FunctionPlot.vue'
import ThreePlayground from './ThreePlayground.vue'
</script>

<template>
  <div class="hw-scope @container p-4 pb-3">
    <h2 class="text-[15px] font-semibold">
      Fest eingebettet
    </h2>
    <p class="mt-0.5 text-xs text-muted-foreground">
      Dieselben Templates ohne Eingaben und ohne Controls: Funktion fest eingespeist, 3D-Modell fest gewählt.
    </p>

    <div class="mt-2.5">
      <div class="text-[11px] text-muted-foreground">
        Integralsinus <span class="font-mono">Si(x) = ∫₀ˣ sin(t)/t dt</span> mit Asymptote π/2
      </div>
      <FunctionPlot
        :curves="[
          { expr: '\\int_{0}^{x} \\frac{\\sin(t)}{t}\\,dt', color: 'var(--h-acc)', name: 'Si(x)' },
          { expr: '\\frac{\\pi}{2}', color: '#8a94a6', name: 'π/2' },
        ]"
        x-min="-12"
        x-max="12"
        :editable="false"
        :show-header="false"
        :height="150"
      />
    </div>

    <div class="mt-2 rounded-[10px] border border-border">
      <ThreePlayground
        :show-controls="false"
        :show-header="false"
        :show-hint="false"
        initial-shape="box"
        :height="170"
      />
    </div>
  </div>
</template>
