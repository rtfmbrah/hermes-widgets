<script setup lang="ts">
import { computed, ref } from 'vue'
import { Slider } from '@/components/ui/slider'
import { Switch } from '@/components/ui/switch'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import Formula from '@/components/math/Formula.vue'
import SurfacePlot from '@/components/math/SurfacePlot.vue'

type Surface = 'ripple' | 'saddle' | 'peak'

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

function setSurface(value: unknown) {
  if (value === 'ripple' || value === 'saddle' || value === 'peak') surface.value = value
}

function setHeightScale(values: number[] | undefined) {
  heightScale.value = values?.[0] ?? heightScale.value
}

function setWireframe(value: boolean) {
  wireframe.value = value
}
</script>

<template>
  <div class="hw-scope @container p-4 pb-3">
    <div class="flex flex-wrap items-start justify-between gap-2">
      <div class="min-w-0">
        <h2 class="text-[15px] font-semibold">
          Surface Plot
        </h2>
        <p class="mt-0.5 text-xs text-muted-foreground">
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
      <ToggleGroup
        type="single"
        :model-value="surface"
        variant="outline"
        size="sm"
        aria-label="Surface"
        @update:model-value="setSurface"
      >
        <ToggleGroupItem value="ripple">
          Ripple
        </ToggleGroupItem>
        <ToggleGroupItem value="saddle">
          Saddle
        </ToggleGroupItem>
        <ToggleGroupItem value="peak">
          Peak
        </ToggleGroupItem>
      </ToggleGroup>

      <div class="flex min-w-[150px] flex-1 items-center gap-2">
        <span class="text-[11px] text-muted-foreground">Height</span>
        <Slider
          class="flex-1"
          :model-value="[heightScale]"
          :min="0.4"
          :max="2"
          :step="0.05"
          aria-label="Height scale"
          @update:model-value="setHeightScale"
        />
        <span class="w-9 text-right font-mono text-[11px] tabular-nums">{{ heightScale.toFixed(2) }}×</span>
      </div>

      <label class="flex cursor-pointer items-center gap-2 text-[11px] text-muted-foreground">
        <Switch :model-value="wireframe" size="sm" @update:model-value="setWireframe" />
        Wireframe
      </label>
    </div>
  </div>
</template>

<style scoped>
:deep([data-slot="switch-thumb"]) {
  background: var(--h-panel);
}
</style>
