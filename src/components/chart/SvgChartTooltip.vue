<script setup lang="ts">
import type { SvgTooltipLine } from '@/lib/chart/tooltip'

withDefaults(defineProps<{
  x: number
  y: number
  width: number
  height: number
  title?: string
  lines?: SvgTooltipLine[]
  variant?: 'lines' | 'dot' | 'square'
}>(), {
  lines: () => [],
  variant: 'lines',
})
</script>

<template>
  <g :transform="`translate(${x} ${y})`" pointer-events="none">
    <rect
      :width="width"
      :height="height"
      rx="6"
      fill="var(--h-panel)"
      stroke="var(--h-bd)"
    />
    <template v-if="variant === 'lines'">
      <text
        v-for="(line, i) in lines"
        :key="`line-${i}`"
        x="9"
        :y="13 + i * 13"
        :fill="line.muted ? 'var(--h-mut)' : 'var(--h-fg)'"
        font-size="10"
        :font-weight="line.bold ? 600 : 400"
      >
        {{ line.text }}
      </text>
    </template>
    <template v-else>
      <text
        v-if="title !== undefined"
        x="8"
        :y="variant === 'dot' ? 12 : 13"
        fill="var(--h-fg)"
        font-size="10"
        font-weight="600"
      >
        {{ title }}
      </text>
      <g v-for="(line, i) in lines" :key="`row-${i}`">
        <template v-if="variant === 'dot'">
          <circle v-if="line.color" cx="12" :cy="21 + i * 13" r="3" :fill="line.color" />
          <text x="19" :y="24 + i * 13" fill="var(--h-mut)" font-size="10">
            {{ line.text }}
          </text>
        </template>
        <template v-else>
          <rect
            v-if="line.color"
            x="8"
            :y="22 + i * 13"
            width="7"
            height="7"
            rx="1.5"
            :fill="line.color"
          />
          <text x="20" :y="29 + i * 13" fill="var(--h-mut)" font-size="10">
            {{ line.text }}
          </text>
        </template>
      </g>
    </template>
  </g>
</template>
