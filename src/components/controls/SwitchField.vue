<script setup lang="ts">
import { Switch } from '@/components/ui/switch'

const props = withDefaults(defineProps<{
  label: string
  modelValue: boolean
  disabled?: boolean
  title?: string
  ariaLabel?: string
}>(), {
  disabled: false,
})

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
}>()

function onUpdate(value: boolean) {
  emit('update:modelValue', value)
}
</script>

<template>
  <label
    class="flex items-center gap-2 text-[11px] text-muted-foreground"
    :class="props.disabled ? 'cursor-default opacity-50' : 'cursor-pointer'"
    :title="props.title"
  >
    <Switch
      :model-value="modelValue"
      :disabled="props.disabled"
      size="sm"
      :aria-label="props.ariaLabel"
      @update:model-value="onUpdate"
    />
    <slot>{{ props.label }}</slot>
  </label>
</template>
