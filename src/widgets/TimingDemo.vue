<script setup lang="ts">
import Formula from '@/components/math/Formula.vue'
import TimingDiagram from '@/components/diagram/TimingDiagram.vue'
import type { TimingMarker, TimingSegment, TimingSignal } from '@/components/diagram/timing'

const DURATION = 9

const csSegments: TimingSegment[] = [
  { from: 0, to: 0.5, value: 1 },
  { from: 0.5, to: 8.5, value: 0 },
  { from: 8.5, to: DURATION, value: 1 },
]

const clockSegments: TimingSegment[] = [{ from: 0, to: 0.5, value: 0 }]
for (let i = 0; i < 8; i += 1) {
  const start = 0.5 + i
  clockSegments.push({ from: start, to: start + 0.5, value: 0 })
  clockSegments.push({ from: start + 0.5, to: start + 1, value: 1 })
}
clockSegments.push({ from: 8.5, to: DURATION, value: 0 })

function bitsToSegments(bits: string): TimingSegment[] {
  return [...bits].map((bit, index) => ({
    from: 0.5 + index,
    to: 1.5 + index,
    label: bit,
  }))
}

const signals: TimingSignal[] = [
  { id: 'cs', name: 'CS_N', kind: 'bit', color: '#e0a43e', segments: csSegments },
  { id: 'sclk', name: 'SCLK', kind: 'bit', color: 'var(--h-acc)', segments: clockSegments },
  { id: 'mosi', name: 'MOSI', kind: 'bus', color: '#3aa87a', segments: bitsToSegments('10100110') },
  { id: 'miso', name: 'MISO', kind: 'bus', color: '#4a9bd8', segments: bitsToSegments('01011001') },
]

const markers: TimingMarker[] = Array.from({ length: 8 }, (_, index) => ({
  t: 1 + index,
  color: 'var(--h-mut)',
}))
</script>

<template>
  <div class="hw-scope @container p-4 pb-3">
    <div class="flex flex-wrap items-start justify-between gap-2">
      <div class="min-w-0">
        <h2 class="text-[15px] font-semibold">
          SPI Mode 0 Transaction
        </h2>
        <p class="mt-0.5 text-xs text-muted-foreground">
          Master sends 0xA6, slave answers 0x59 — MSB first
        </p>
      </div>
      <Formula tex="\text{CPOL}=0,\ \text{CPHA}=0" inline class="text-[12px]" />
    </div>

    <div class="mt-2">
      <TimingDiagram
        :signals="signals"
        :duration="DURATION"
        :markers="markers"
        label="SPI mode 0 timing diagram: chip select, clock, MOSI 0xA6 and MISO 0x59 across eight clock cycles"
      />
    </div>

    <p class="mt-1 text-[10.5px] text-muted-foreground">
      Dashed guides mark rising SCLK edges, where data is sampled.
    </p>
  </div>
</template>
