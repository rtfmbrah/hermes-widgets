<script setup lang="ts" generic="T extends string">
import type { Component } from 'vue'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'

const props = defineProps<{
  options: ReadonlyArray<{ value: T; label: string; icon?: Component }>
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
      :aria-label="option.label"
      :title="option.label"
      :class="option.icon ? 'text-muted-foreground data-[state=on]:text-foreground' : undefined"
    >
      <component
        :is="option.icon"
        v-if="option.icon"
        class="size-3.5 shrink-0"
        aria-hidden="true"
      />
      <template v-else>
        {{ option.label }}
      </template>
    </ToggleGroupItem>
  </ToggleGroup>
</template>
