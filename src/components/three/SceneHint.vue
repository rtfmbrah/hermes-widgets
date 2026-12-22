<script setup lang="ts">
withDefaults(defineProps<{
  text?: string
}>(), {
  text: 'Drag to rotate · Scroll to zoom',
})
</script>

<template>
  <span class="rounded-md bg-card/80 px-1.5 py-0.5 text-[10.5px] text-muted-foreground backdrop-blur-[2px]">
    {{ text }}
  </span>
</template>
