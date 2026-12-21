<script setup lang="ts">
import { computed } from 'vue'
import katex from 'katex'
import '@/assets/katex.css'

const props = withDefaults(defineProps<{
  tex: string
  inline?: boolean
  align?: 'left' | 'center'
}>(), {
  inline: false,
  align: 'center',
})

const html = computed(() => katex.renderToString(props.tex, {
  displayMode: !props.inline,
  throwOnError: false,
  strict: 'ignore',
  trust: false,
}))
</script>

<template>
  <span v-if="inline" class="math-formula math-inline" v-html="html" />
  <div v-else class="math-formula math-block" :class="align === 'left' ? 'math-left' : 'math-center'" v-html="html" />
</template>

<style scoped>
.math-inline {
  display: inline-block;
  vertical-align: middle;
}

.math-inline :deep(.katex) {
  font-size: 1.05em;
}

.math-block {
  display: block;
  max-width: 100%;
  overflow-x: auto;
  overflow-y: hidden;
  scrollbar-width: none;
}

.math-block::-webkit-scrollbar {
  display: none;
}

.math-block :deep(.katex-display) {
  margin: 0;
}

.math-left :deep(.katex-display),
.math-left :deep(.katex-display > .katex) {
  text-align: left;
}

.math-block :deep(.katex) {
  font-size: 1.08em;
}
</style>
