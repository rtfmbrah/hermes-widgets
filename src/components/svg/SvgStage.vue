<script setup lang="ts">
withDefaults(defineProps<{
  viewBox?: string
  label?: string
}>(), {
  viewBox: '0 0 520 200',
})
</script>

<template>
  <div class="relative w-full select-none">
    <svg
      :viewBox="viewBox"
      class="block h-auto w-full"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      :aria-label="label"
      fill="none"
    >
      <slot />
    </svg>
  </div>
</template>

<style scoped>
:slotted(.sg-box) {
  fill: var(--h-card);
  stroke: var(--h-bd);
  stroke-width: 1.2;
}
:slotted(.sg-line) {
  stroke: var(--h-bd);
  stroke-width: 1.2;
  stroke-linecap: round;
  stroke-linejoin: round;
}
:slotted(.sg-acc) {
  stroke: var(--h-acc);
}
:slotted(.sg-acc-fill) {
  fill: var(--h-acc);
  stroke: none;
}
:slotted(.sg-mut) {
  stroke: var(--h-mut);
}
:slotted(.sg-mut-fill) {
  fill: var(--h-mut);
}
:slotted(.sg-panel) {
  fill: var(--h-panel);
}
:slotted(.sg-dashed) {
  stroke-dasharray: 4 3;
}
:slotted(.sg-dotted) {
  stroke-dasharray: 1 3;
}
:slotted(.sg-text) {
  fill: var(--h-fg);
  font-size: 13px;
  font-family: inherit;
}
:slotted(.sg-text-mut) {
  fill: var(--h-mut);
  font-size: 11.5px;
  font-family: inherit;
}
:slotted(.sg-text-xs) {
  fill: var(--h-mut);
  font-size: 9px;
  font-family: inherit;
}
:slotted(.sg-mono) {
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
}
</style>
