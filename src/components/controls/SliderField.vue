<script setup lang="ts">
import { computed } from 'vue'
import { cn } from 'cn'
import { Slider } from '@/components/ui/slider'

const props = withDefaults(defineProps<{
  label: string
  modelValue: number
  min?: number
  max?: number
  step?: number
  ariaLabel?: string
  format?: (value: number) => string
  layout?: 'stacked' | 'inline'
  labelClass?: string
  valueClass?: string
  class?: string
}>(), {
  min: 0,
  max: 100,
  step: 1,
  layout: 'stacked',
})

const emit = defineEmits<{
  'update:modelValue': [value: number]
}>()

const display = computed(() => props.format ? props.format(props.modelValue) : String(props.modelValue))

const resolvedLabelClass = computed(() => {
  if (props.labelClass) return props.labelClass
  return props.layout === 'inline' ? 'text-[11px] text-muted-foreground' : 'text-muted-foreground'
})

const resolvedValueClass = computed(() => {
  if (props.valueClass) return props.valueClass
  return props.layout === 'inline'
    ? 'text-right font-mono text-[11px] tabular-nums'
    : 'font-mono text-[11.5px] font-medium tabular-nums'
})

function onUpdate(values: number[] | undefined) {
  const value = values?.[0]
  if (value !== undefined) emit('update:modelValue', value)
}
</script>

<template>
  <div v-if="layout === 'inline'" :class="cn('flex items-center', props.class)">
    <span :class="resolvedLabelClass">{{ label }}</span>
    <Slider
      class="flex-1"
      :model-value="[modelValue]"
      :min="min"
      :max="max"
      :step="step"
      :aria-label="ariaLabel"
      @update:model-value="onUpdate"
    />
    <span :class="resolvedValueClass">{{ display }}</span>
  </div>
  <div v-else :class="props.class">
    <div class="flex items-baseline justify-between gap-2 text-[11px]">
      <span :class="resolvedLabelClass">
        <slot name="label">{{ label }}</slot>
      </span>
      <span :class="resolvedValueClass">{{ display }}</span>
    </div>
    <Slider
      class="mt-1.5"
      :model-value="[modelValue]"
      :min="min"
      :max="max"
      :step="step"
      :aria-label="ariaLabel"
      @update:model-value="onUpdate"
    />
  </div>
</template>
