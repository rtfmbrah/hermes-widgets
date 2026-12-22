<script setup lang="ts">
import { computed, ref } from 'vue'
import StepStage from '@/components/scrolly/StepStage.vue'
import Derivation from '@/components/math/Derivation.vue'
import ReactionViewer from '@/components/chemistry/ReactionViewer.vue'
import { ZINC_COPPER_REDOX } from '@/components/chemistry/reactions'

const reaction = ZINC_COPPER_REDOX
const step = ref(0)
const current = computed(() => reaction.steps[step.value] ?? reaction.steps[0]!)
const activeDerivation = computed<number | null>(() => (step.value >= 1 ? step.value - 1 : null))
const derivationReveal = computed(() => Math.max(0, Math.min(step.value, reaction.derivation.length)))
const durations = [2600, 3200, 3200, 3800]
const stageSteps = reaction.steps.map((item, index) => ({
  label: item.label,
  duration: durations[index] ?? 3000,
}))
</script>

<template>
  <div class="hw-scope hw-widget">
    <div class="flex flex-wrap items-start justify-between gap-2">
      <div class="min-w-0">
        <h2 class="hw-title">
          Redox Reaction
        </h2>
        <p class="hw-lead">
          Schematic electron transfer from zinc to copper(II)
        </p>
      </div>
      <span class="shrink-0 rounded-full border border-border px-2.5 py-1 font-mono text-[11px] text-muted-foreground">
        {{ reaction.formula }}
      </span>
    </div>

    <div class="reaction-stage mt-3">
      <StepStage
        :steps="stageSteps"
        :height="240"
        :loop="true"
        :interval="2800"
        aria-label="Redox reaction electron transfer"
        @change="step = $event"
      >
        <div class="relative h-full w-full">
          <ReactionViewer
            :reaction="reaction"
            :step="step"
            bare
            height="100%"
            :show-hint="false"
            :label="`${reaction.name} redox reaction`"
          />
          <div class="pointer-events-none absolute bottom-2.5 right-3 hidden text-[10px] text-muted-foreground @min-[520px]:block">
            Drag to rotate · Scroll to zoom
          </div>
        </div>
      </StepStage>
    </div>

    <div class="mt-3 grid gap-4 rounded-[12px] border border-border bg-card p-4 @min-[820px]:grid-cols-[minmax(190px,0.38fr)_minmax(0,1fr)] @min-[820px]:gap-5">
      <div class="min-w-0">
        <span class="text-[11px] font-medium text-muted-foreground">Electron ledger</span>
        <p class="mt-1.5 text-[12.5px] leading-relaxed text-foreground" aria-live="polite">
          {{ current.caption }}
        </p>
      </div>

      <div class="reaction-ledger relative min-w-0 @min-[820px]:border-l @min-[820px]:border-border @min-[820px]:pl-5">
        <Derivation
          :steps="reaction.derivation"
          :active="activeDerivation"
          :reveal="derivationReveal"
          label="Oxidation, reduction and overall equation"
        />
        <div
          v-if="step === 0"
          class="pointer-events-none absolute inset-0 flex items-center justify-center px-3 text-center"
        >
          <p class="max-w-[34ch] text-[11.5px] leading-relaxed text-muted-foreground">
            Half-reactions build here as the electrons move.
          </p>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.reaction-stage :deep(.hw-stepstage > div:last-child > .sv-timeline) {
  margin-top: 0.5rem;
}

.reaction-ledger :deep(.derivation-row) {
  padding-top: 0.625rem;
  padding-bottom: 0.625rem;
}

@container (max-width: 639px) {
  .reaction-ledger :deep(.derivation-row) {
    padding-top: 0.375rem;
    padding-bottom: 0.375rem;
  }

  .reaction-ledger :deep(.derivation-row p) {
    display: none;
  }

  .reaction-ledger :deep(.math-formula) {
    font-size: 13.5px;
  }
}
</style>
