<script setup lang="ts">
import { computed, ref } from 'vue'
import SliderField from '@/components/controls/SliderField.vue'
import SwitchField from '@/components/controls/SwitchField.vue'
import SegmentedControl from '@/components/controls/SegmentedControl.vue'
import Formula from '@/components/math/Formula.vue'
import SurfacePlot from '@/components/math/SurfacePlot.vue'

type Surface = 'ripple' | 'saddle' | 'peak'

const surfaceOptions: { value: Surface; label: string }[] = [
  { value: 'ripple', label: 'Ripple' },
  { value: 'saddle', label: 'Saddle' },
  { value: 'peak', label: 'Peak' },
]

const presets: Record<Surface, { tex: string; f: (x: number, y: number) => number }> = {
  ripple: {
    tex: 'z = \\sin\\sqrt{x^2 + y^2}',
    f: (x, y) => Math.sin(Math.hypot(x, y)),
  },
  saddle: {
    tex: 'z = 0.22\\,(x^2 - y^2)',
    f: (x, y) => 0.22 * (x * x - y * y),
  },
  peak: {
    tex: 'z = 2.2\\,e^{-(x^2 + y^2)/2}',
    f: (x, y) => 2.2 * Math.exp(-(x * x + y * y) / 2),
  },
}

const surface = ref<Surface>('ripple')
const heightScale = ref(1)
const wireframe = ref(true)

const current = computed(() => presets[surface.value])
</script>

<template>
  <div class="hw-scope hw-widget">
    <div class="flex flex-wrap items-start justify-between gap-2">
      <div class="min-w-0">
        <h2 class="hw-title">
          Surface Plot
        </h2>
        <p class="hw-lead">
          Three surfaces — switch below and drag to explore
        </p>
      </div>
      <Formula :tex="current.tex" inline class="text-[12.5px]" />
    </div>

    <div class="mt-2.5">
      <SurfacePlot
        :f="current.f"
        :height-scale="heightScale"
        :wireframe="wireframe"
        :height="230"
      />
    </div>

    <div class="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-2">
      <SegmentedControl
        v-model="surface"
        :options="surfaceOptions"
        aria-label="Surface"
      />

      <SliderField
        v-model="heightScale"
        layout="inline"
        label="Height"
        :min="0.4"
        :max="2"
        :step="0.05"
        aria-label="Height scale"
        :format="(v) => `${v.toFixed(2)}×`"
        class="min-w-[150px] flex-1 gap-2"
        value-class="w-9 text-right font-mono text-[11px] tabular-nums"
      />

      <SwitchField v-model="wireframe" label="Wireframe" />
    </div>
  </div>
</template>
