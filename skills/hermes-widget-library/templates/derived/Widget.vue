<script setup lang="ts">
const rows = [
  { label: 'First item', value: '1.7 s' },
  { label: 'Second item', value: '14 s' },
  { label: 'Third item', value: '57 s' },
]
</script>

<template>
  <div class="hw-scope hw-widget">
    <div class="hw-title">Replace with the finding</div>
    <p class="hw-lead">One sentence that tells the reader what the visual proves.</p>
    <div class="mt-3 flex flex-col gap-2">
      <div
        v-for="row in rows"
        :key="row.label"
        class="flex flex-wrap items-baseline justify-between gap-x-3 text-[12.5px] leading-4"
      >
        <span class="min-w-0">{{ row.label }}</span>
        <span class="font-mono text-[11px] tabular-nums text-muted-foreground">{{ row.value }}</span>
      </div>
    </div>
    <p class="mt-3 text-[11.5px] leading-4 text-muted-foreground">
      Takeaway line or the next lever.
    </p>
  </div>
</template>
