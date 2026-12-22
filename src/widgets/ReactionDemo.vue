<script setup lang="ts">
import { computed, ref } from 'vue'
import { ChevronLeft, ChevronRight } from '@lucide/vue'
import { Button } from '@/components/ui/button'
import Derivation from '@/components/math/Derivation.vue'
import ReactionViewer from '@/components/chemistry/ReactionViewer.vue'
import { ZINC_COPPER_REDOX } from '@/components/chemistry/reactions'

const reaction = ZINC_COPPER_REDOX
const step = ref(0)
const count = computed(() => reaction.steps.length)
const current = computed(() => reaction.steps[step.value] ?? reaction.steps[0]!)
const activeDerivation = computed<number | null>(() => {
  if (step.value === 1) return 0
  if (step.value === 2) return 1
  if (step.value === 3) return 2
  return null
})

function prev() {
  if (step.value > 0) step.value -= 1
}

function next() {
  if (step.value < count.value - 1) step.value += 1
}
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
      <span class="font-mono text-[11px] text-muted-foreground">
        {{ reaction.formula }}
      </span>
    </div>

    <div class="mt-2.5 grid gap-3 @min-[640px]:grid-cols-[minmax(0,1.25fr)_minmax(230px,0.85fr)]">
      <div class="min-w-0">
        <ReactionViewer
          :reaction="reaction"
          :step="step"
          height="clamp(196px, 48cqw, 250px)"
          :label="`${reaction.name} redox reaction`"
        />

        <div class="mt-2 flex items-center gap-1.5">
          <Button
            variant="outline"
            size="icon-sm"
            :disabled="step <= 0"
            aria-label="Previous step"
            @click="prev"
          >
            <ChevronLeft class="h-3.5 w-3.5" />
          </Button>
          <Button
            variant="outline"
            size="icon-sm"
            :disabled="step >= count - 1"
            aria-label="Next step"
            @click="next"
          >
            <ChevronRight class="h-3.5 w-3.5" />
          </Button>
          <span class="ml-1 truncate text-[11px] text-muted-foreground">{{ current.label }}</span>
          <span class="ml-auto text-[10.5px] tabular-nums text-muted-foreground">{{ step + 1 }} / {{ count }}</span>
        </div>
      </div>

      <div class="min-w-0 rounded-[10px] border border-border bg-card p-3">
        <div class="flex items-baseline justify-between gap-2">
          <span class="text-[11px] font-medium text-foreground">{{ current.label }}</span>
          <span class="text-[10px] tabular-nums text-muted-foreground">Step {{ step + 1 }}</span>
        </div>
        <p class="mt-1 text-[11px] leading-snug text-muted-foreground" aria-live="polite">
          {{ current.caption }}
        </p>
        <div class="reaction-ledger mt-2 border-t border-border pt-1.5">
          <Derivation
            :steps="reaction.derivation"
            :active="activeDerivation"
            :reveal="3"
            label="Electron ledger"
          />
        </div>
      </div>
    </div>
  </div>
</template>


<style scoped>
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
