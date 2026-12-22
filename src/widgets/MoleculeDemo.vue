<script setup lang="ts">
import { computed, ref } from 'vue'
import { Switch } from '@/components/ui/switch'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import MoleculeViewer from '@/components/chemistry/MoleculeViewer.vue'
import { MOLECULES, type MoleculeName } from '@/components/chemistry/molecules'
import type { MoleculeMode } from '@/components/chemistry/types'

const moleculeName = ref<MoleculeName>('caffeine')
const mode = ref<MoleculeMode>('ball-stick')
const autoRotate = ref(false)

const current = computed(() => MOLECULES[moleculeName.value])

function setMolecule(value: unknown) {
  if (value === 'water' || value === 'ethanol' || value === 'caffeine')
    moleculeName.value = value
}

function setMode(value: unknown) {
  if (value === 'ball-stick' || value === 'space-filling')
    mode.value = value
}

function setAutoRotate(value: boolean) {
  autoRotate.value = value
}
</script>

<template>
  <div class="hw-scope hw-widget">
    <div class="flex flex-wrap items-start justify-between gap-2">
      <div class="min-w-0">
        <h2 class="hw-title">
          Molecule Viewer
        </h2>
        <p class="hw-lead">
          Three small molecules in 3D
        </p>
      </div>
      <span class="font-mono text-[11px] text-muted-foreground tabular-nums">
        {{ current.formula }} · {{ current.atoms.length }} atoms
      </span>
    </div>

    <div class="mt-2.5">
      <MoleculeViewer
        :molecule="current"
        :mode="mode"
        :height="260"
        :auto-rotate="autoRotate"
        :label="`${current.name} molecule`"
      />
    </div>

    <div class="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-2">
      <ToggleGroup
        type="single"
        :model-value="moleculeName"
        variant="outline"
        size="sm"
        aria-label="Molecule"
        @update:model-value="setMolecule"
      >
        <ToggleGroupItem value="water">
          Water
        </ToggleGroupItem>
        <ToggleGroupItem value="ethanol">
          Ethanol
        </ToggleGroupItem>
        <ToggleGroupItem value="caffeine">
          Caffeine
        </ToggleGroupItem>
      </ToggleGroup>

      <ToggleGroup
        type="single"
        :model-value="mode"
        variant="outline"
        size="sm"
        aria-label="Representation"
        @update:model-value="setMode"
      >
        <ToggleGroupItem value="ball-stick">
          Ball &amp; stick
        </ToggleGroupItem>
        <ToggleGroupItem value="space-filling">
          Space filling
        </ToggleGroupItem>
      </ToggleGroup>

      <label class="ml-auto flex cursor-pointer items-center gap-2 text-[11px] text-muted-foreground">
        <Switch :model-value="autoRotate" size="sm" aria-label="Spin" @update:model-value="setAutoRotate" />
        Spin
      </label>
    </div>
  </div>
</template>

<style scoped>
:deep([data-slot="switch-thumb"]) {
  background: var(--h-panel);
}
</style>
