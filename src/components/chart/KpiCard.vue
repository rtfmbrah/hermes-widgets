<script setup lang="ts">
import { computed } from 'vue'

const props = withDefaults(defineProps<{
  label: string
  value: string | number
  unit?: string
  delta?: string
  deltaTone?: 'good' | 'bad' | 'neutral'
  hint?: string
  color?: string
}>(), {
  deltaTone: 'neutral',
})

const deltaStyle = computed(() => {
  if (props.deltaTone === 'good') return { color: '#2fa36b', backgroundColor: 'rgba(47, 163, 107, 0.12)' }
  if (props.deltaTone === 'bad') return { color: '#d65f7c', backgroundColor: 'rgba(214, 95, 124, 0.12)' }
  return { color: 'var(--h-mut)', backgroundColor: 'rgba(127, 127, 127, 0.12)' }
})
</script>

<template>
  <div class="min-w-0 rounded-lg border border-border bg-card px-3 py-2.5">
    <div class="flex items-start justify-between gap-2">
      <span class="inline-flex min-w-0 items-center gap-1.5 text-[10.5px] font-medium uppercase tracking-[0.08em] text-muted-foreground">
        <span v-if="color" class="inline-block size-1.5 shrink-0 rounded-full" :style="{ background: color }" />
        <span class="truncate">{{ label }}</span>
      </span>
      <span
        v-if="delta"
        class="shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-medium tabular-nums"
        :style="deltaStyle"
      >
        {{ delta }}
      </span>
    </div>

    <div class="mt-1 flex items-baseline gap-1">
      <span class="text-[22px] font-semibold leading-none tabular-nums">{{ value }}</span>
      <span v-if="unit" class="text-[11px] text-muted-foreground">{{ unit }}</span>
    </div>

    <div class="mt-2">
      <slot />
    </div>

    <p v-if="hint" class="mt-1 text-[10px] text-muted-foreground">
      {{ hint }}
    </p>
  </div>
</template>
