<script setup lang="ts">
import MemoryMap from '@/components/diagram/MemoryMap.vue'
import type { MemorySegment } from '@/components/diagram/memory'

const segments: MemorySegment[] = [
  {
    id: 'stack',
    label: 'Stack',
    detail: 'locals, return addresses',
    address: '0xBFFFE000 – 0xC0000000',
    color: '#b95032',
    weight: 1.05,
    growth: 'down',
  },
  {
    id: 'free',
    label: 'Free space',
    detail: 'unused address space',
    address: '0x0844C000 – 0xBFFFE000',
    kind: 'free',
    weight: 1.55,
  },
  {
    id: 'heap',
    label: 'Heap',
    detail: 'malloc / new allocations',
    address: '0x0804C000 – 0x0844C000',
    color: '#2f8f63',
    weight: 1.15,
    growth: 'up',
  },
  {
    id: 'bss',
    label: 'BSS',
    detail: 'zero-initialised globals',
    address: '0x0804B000 – 0x0804C000',
    color: '#7556cf',
  },
  {
    id: 'data',
    label: 'Data',
    detail: 'initialised globals',
    address: '0x0804A000 – 0x0804B000',
    color: '#3b6fe0',
  },
  {
    id: 'text',
    label: 'Text',
    detail: 'machine code (read-only)',
    address: '0x08048000 – 0x0804A000',
    color: '#5b6b7a',
  },
]
</script>

<template>
  <div class="hw-scope @container p-4 pb-3">
    <div class="min-w-0">
      <h2 class="text-[15px] font-semibold">
        Process Memory Layout
      </h2>
      <p class="mt-0.5 text-xs text-muted-foreground">
        32-bit address space · high addresses at the top · schematic, not to scale
      </p>
    </div>

    <div class="mt-3">
      <MemoryMap
        :segments="segments"
        :height="238"
        label="Process memory layout from high to low addresses: stack, free space, heap, BSS, data and text"
      />
    </div>

    <p class="mt-1.5 text-[11px] leading-snug text-muted-foreground">
      Ranges reflect current heap and stack usage; the dashed band is the unmapped gap between them.
    </p>
  </div>
</template>
