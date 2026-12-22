<script setup lang="ts" generic="T extends string">
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'

const props = defineProps<{
  options: ReadonlyArray<{ value: T; label: string }>
  modelValue: T
  ariaLabel?: string
}>()

const emit = defineEmits<{
  'update:modelValue': [value: T]
}>()

function onUpdate(value: unknown) {
  if (typeof value === 'string' && props.options.some(option => option.value === value)) {
    emit('update:modelValue', value as T)
  }
}
</script>

<template>
  <ToggleGroup
    type="single"
    :model-value="modelValue"
    variant="outline"
    size="sm"
    :aria-label="ariaLabel"
    @update:model-value="onUpdate"
  >
    <ToggleGroupItem
      v-for="option in options"
      :key="option.value"
      :value="option.value"
    >
      {{ option.label }}
    </ToggleGroupItem>
  </ToggleGroup>
</template>
