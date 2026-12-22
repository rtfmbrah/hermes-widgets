<script setup lang="ts">
import { computed, ref } from 'vue'
import SegmentedControl from '@/components/controls/SegmentedControl.vue'
import SwitchField from '@/components/controls/SwitchField.vue'
import MoleculeViewer from '@/components/chemistry/MoleculeViewer.vue'
import { MOLECULES, type MoleculeName } from '@/components/chemistry/molecules'
import type { MoleculeMode } from '@/components/chemistry/types'

const moleculeOptions: { value: MoleculeName; label: string }[] = [
  { value: 'water', label: 'Water' },
  { value: 'ethanol', label: 'Ethanol' },
  { value: 'caffeine', label: 'Caffeine' },
]

const modeOptions: { value: MoleculeMode; label: string }[] = [
  { value: 'ball-stick', label: 'Ball & stick' },
  { value: 'space-filling', label: 'Space filling' },
]

const moleculeName = ref<MoleculeName>('caffeine')
const mode = ref<MoleculeMode>('ball-stick')
const autoRotate = ref(false)
const vdw = ref(false)

const current = computed(() => MOLECULES[moleculeName.value])

function setMode(value: MoleculeMode) {
  mode.value = value
  if (value === 'space-filling') vdw.value = false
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
        :show-vdw="vdw"
        :label="`${current.name} molecule`"
      />
    </div>

    <div class="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-2">
      <SegmentedControl
        v-model="moleculeName"
        :options="moleculeOptions"
        aria-label="Molecule"
      />

      <SegmentedControl
        :model-value="mode"
        :options="modeOptions"
        aria-label="Representation"
        @update:model-value="setMode"
      />

      <div class="ml-auto flex items-center gap-4">
        <SwitchField
          v-model="vdw"
          label="vdW"
          :disabled="mode === 'space-filling'"
          :title="mode === 'space-filling' ? 'Space filling already uses vdW radii' : 'Van der Waals radii'"
          aria-label="Show van der Waals radii"
        />
        <SwitchField
          v-model="autoRotate"
          label="Spin"
          aria-label="Spin"
        />
      </div>
    </div>
  </div>
</template>
