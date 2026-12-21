<script setup lang="ts">
import { ref } from 'vue'
import { RotateCcw } from '@lucide/vue'
import { Button } from '@/components/ui/button'
import Formula from '@/components/math/Formula.vue'
import VectorField from '@/components/math/VectorField.vue'

type Vec2 = [number, number]

const INITIAL_SEEDS: Vec2[] = [
  [1.9, -0.8],
  [-2.2, 1.0],
]

const seeds = ref<Vec2[]>(INITIAL_SEEDS.map((s) => [...s] as Vec2))

function resetSeeds() {
  seeds.value = INITIAL_SEEDS.map((s) => [...s] as Vec2)
}

const dx = (_x: number, y: number) => y
const dy = (x: number, y: number) => -Math.sin(x) - 0.25 * y
</script>

<template>
  <div class="hw-scope @container p-4 pb-3">
    <div class="flex items-start justify-between gap-3">
      <div class="min-w-0">
        <h2 class="text-[15px] font-semibold">
          Phase Portrait
        </h2>
        <p class="mt-0.5 text-xs text-muted-foreground">
          Damped pendulum — click the plane to add a trajectory
        </p>
      </div>
      <Button
        variant="ghost"
        size="sm"
        class="h-7 shrink-0 gap-1.5 px-2 text-[11px]"
        @click="resetSeeds"
      >
        <RotateCcw class="h-3 w-3" />
        Reset
      </Button>
    </div>

    <div class="mt-2.5 flex justify-center">
      <div class="w-full max-w-[420px]">
        <VectorField
          v-model:seeds="seeds"
          :dx="dx"
          :dy="dy"
          :x-domain="[-3, 3]"
          :y-domain="[-2, 2]"
          :max-trajectories="5"
          x-label="θ"
          y-label="ω"
          label="Phase portrait of a damped pendulum with click-to-add trajectories"
        />
      </div>
    </div>

    <div class="mt-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
      <Formula
        tex="\dot{\theta} = \omega,\quad \dot{\omega} = -\sin\theta - 0.25\,\omega"
        inline
        class="text-[12.5px]"
      />
      <span class="text-[10.5px] text-muted-foreground">
        Dots mark start points; trajectories spiral into the origin.
      </span>
    </div>
  </div>
</template>
