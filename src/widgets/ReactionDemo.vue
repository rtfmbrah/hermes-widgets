<script setup lang="ts">
import { computed, ref } from 'vue'
import StepStage from '@/components/scrolly/StepStage.vue'
import Formula from '@/components/math/Formula.vue'
import ReactionViewer from '@/components/chemistry/ReactionViewer.vue'
import { ZINC_COPPER_REDOX } from '@/components/chemistry/reactions'

const reaction = ZINC_COPPER_REDOX
const step = ref(0)
const current = computed(() => reaction.steps[step.value] ?? reaction.steps[0]!)
const currentEquation = computed(() => {
  if (step.value < 1) return null
  return reaction.derivation[step.value - 1]?.tex ?? null
})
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

          <div class="pointer-events-none absolute bottom-2.5 left-2.5 right-2.5 @min-[520px]:bottom-3 @min-[520px]:left-3 @min-[520px]:right-auto @min-[520px]:w-max @min-[520px]:max-w-[min(56%,460px)]">
            <div class="rounded-[10px] border border-border/80 bg-card/90 px-3 py-2 backdrop-blur-[2px]">
              <Transition name="rxn-eq" mode="out-in">
                <div :key="step" class="min-w-0">
                  <Formula
                    v-if="currentEquation"
                    :tex="currentEquation"
                    align="left"
                    class="text-[13px] @min-[520px]:text-[15px]"
                  />
                  <p class="mt-1 text-[10.5px] leading-snug text-muted-foreground @min-[520px]:text-[11px]">
                    {{ current.caption }}
                  </p>
                </div>
              </Transition>
            </div>
          </div>

          <div class="pointer-events-none absolute bottom-2.5 right-3 hidden text-[10px] text-muted-foreground @min-[520px]:block">
            Drag to rotate · Scroll to zoom
          </div>
        </div>
      </StepStage>
    </div>
  </div>
</template>

<style scoped>
.reaction-stage :deep(.hw-stepstage > div:last-child > .sv-timeline) {
  margin-top: 0.5rem;
}

.rxn-eq-enter-active,
.rxn-eq-leave-active {
  transition: opacity 0.28s ease, transform 0.28s ease;
}

.rxn-eq-enter-from {
  opacity: 0;
  transform: translateY(4px);
}

.rxn-eq-leave-to {
  opacity: 0;
  transform: translateY(-3px);
}
</style>
