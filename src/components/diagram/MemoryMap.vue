<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import type { MemorySegment } from './memory'

const props = withDefaults(defineProps<{
  segments: MemorySegment[]
  height?: number | string
  label?: string
}>(), {
  height: 240,
  label: 'Memory layout',
})

const host = ref<HTMLDivElement | null>(null)
const width = ref(420)
const heightPx = ref(typeof props.height === 'number' ? props.height : 240)
let observer: ResizeObserver | null = null

onMounted(() => {
  measure()
  const el = host.value
  if (!el) return
  observer = new ResizeObserver(measure)
  observer.observe(el)
  window.addEventListener('resize', measure)
})

onBeforeUnmount(() => {
  observer?.disconnect()
  window.removeEventListener('resize', measure)
})

function measure() {
  const el = host.value
  if (!el) return
  const w = el.clientWidth
  const h = el.clientHeight
  if (w) width.value = Math.max(220, Math.round(w))
  if (h) heightPx.value = Math.max(150, Math.round(h))
}

const compact = computed(() => width.value < 480)
const padTop = computed(() => compact.value ? 5 : 7)
const padBottom = computed(() => compact.value ? 5 : 7)
const padX = computed(() => compact.value ? 4 : 6)
const gap = computed(() => compact.value ? 3 : 4)
const labelFont = computed(() => compact.value ? 9.5 : 10.5)
const detailFont = computed(() => compact.value ? 8 : 9)
const addressFont = computed(() => compact.value ? 8 : 9.5)
const mono = 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace'

const placed = computed(() => {
  const list = props.segments
  if (!list.length) return []
  const n = list.length
  const usable = Math.max(30, heightPx.value - padTop.value - padBottom.value - gap.value * (n - 1))
  const weights = list.map(segment => {
    if (segment.weight && segment.weight > 0) return segment.weight
    return segment.kind === 'free' ? 1.5 : 1
  })
  const total = weights.reduce((sum, value) => sum + value, 0)
  const bandX = padX.value
  const bandW = Math.max(20, width.value - padX.value * 2)
  let y = padTop.value
  return list.map((segment, index) => {
    const h = (usable * weights[index]!) / total
    const free = segment.kind === 'free'
    const label = segment.label
    const detail = segment.detail ?? ''
    const address = segment.address ?? ''
    const growth = segment.growth
    const hasArrow = growth === 'up' || growth === 'down'
    const leftPad = hasArrow ? (compact.value ? 19 : 23) : (compact.value ? 9 : 12)
    const rightPad = compact.value ? 10 : 12
    const available = bandW - leftPad - rightPad
    const addressW = address.length * addressFont.value * 0.61
    const labelW = label.length * labelFont.value * 0.58
    const detailW = detail.length * detailFont.value * 0.52
    const showAddress = address.length > 0 && addressW + labelW + 12 <= available
    const detailRoom = available - labelW - (showAddress ? addressW + 12 : 0)
    const showDetail = detail.length > 0 && detailRoom >= detailW && h >= labelFont.value + detailFont.value + 9
    const x = bandX
    const top = y
    y += h + gap.value
    return {
      segment,
      id: segment.id,
      x,
      y: top,
      w: bandW,
      h,
      free,
      label,
      detail,
      address,
      showAddress,
      showDetail,
      leftPad,
      rightPad,
      addressX: x + bandW - rightPad,
      labelX: x + leftPad,
      centerY: top + h / 2,
      labelY: showDetail ? top + h / 2 - 1.2 : top + h / 2 + labelFont.value * 0.35,
      detailY: top + h / 2 + detailFont.value + 1.4,
      addressY: top + h / 2 + addressFont.value * 0.35,
      fill: segment.color ?? 'var(--h-acc)',
      growth,
      hasArrow,
      arrowX: x + (compact.value ? 9 : 11),
      labelFont: labelFont.value,
      detailFont: detailFont.value,
      addressFont: addressFont.value,
      tooltip: [label, segment.detail, segment.address].filter(Boolean).join(' · '),
    }
  })
})

function arrowPath(item: { arrowX: number, y: number, h: number, growth?: string }): string {
  const x = item.arrowX
  if (item.growth === 'up') {
    const top = item.y + 8
    return `M ${x - 3.4} ${top + 4.6} L ${x} ${top} L ${x + 3.4} ${top + 4.6}`
  }
  const bottom = item.y + item.h - 8
  return `M ${x - 3.4} ${bottom - 4.6} L ${x} ${bottom} L ${x + 3.4} ${bottom - 4.6}`
}

function arrowLine(item: { arrowX: number, y: number, h: number, growth?: string }): { y1: number, y2: number } {
  if (item.growth === 'up') return { y1: item.y + 11, y2: item.y + item.h - 8 }
  return { y1: item.y + 8, y2: item.y + item.h - 11 }
}
</script>

<template>
  <div
    ref="host"
    class="w-full"
    :style="{ height: typeof height === 'number' ? `${height}px` : height }"
  >
    <svg
      :width="width"
      :height="heightPx"
      :viewBox="`0 0 ${width} ${heightPx}`"
      class="block h-full w-full"
      role="img"
      :aria-label="label"
    >
      <title>{{ label }}</title>
      <template v-for="item in placed" :key="item.id">
        <rect
          :x="item.x"
          :y="item.y"
          :width="item.w"
          :height="item.h"
          rx="5"
          :fill="item.free ? 'var(--h-panel)' : item.fill"
          :fill-opacity="item.free ? 0.85 : 1"
          :stroke="item.free ? 'var(--h-bd)' : item.fill"
          :stroke-width="item.free ? 1 : 0"
          :stroke-dasharray="item.free ? '4 3' : ''"
        >
          <title>{{ item.tooltip }}</title>
        </rect>

        <template v-if="item.hasArrow">
          <line
            :x1="item.arrowX"
            :y1="arrowLine(item).y1"
            :x2="item.arrowX"
            :y2="arrowLine(item).y2"
            stroke="#ffffff"
            stroke-opacity="0.85"
            stroke-width="1.4"
            stroke-linecap="round"
          />
          <path
            :d="arrowPath(item)"
            fill="none"
            stroke="#ffffff"
            stroke-opacity="0.9"
            stroke-width="1.4"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
        </template>

        <text
          :x="item.labelX"
          :y="item.labelY"
          :fill="item.free ? 'var(--h-fg)' : '#ffffff'"
          :fill-opacity="item.free ? 0.98 : 1"
          :font-size="item.labelFont"
          font-weight="600"
        >
          {{ item.label }}
        </text>

        <text
          v-if="item.showDetail"
          :x="item.labelX"
          :y="item.detailY"
          :fill="item.free ? 'var(--h-fg)' : '#ffffff'"
          :fill-opacity="item.free ? 0.78 : 0.88"
          :font-size="item.detailFont"
        >
          {{ item.detail }}
        </text>

        <text
          v-if="item.showAddress"
          :x="item.addressX"
          :y="item.addressY"
          text-anchor="end"
          :fill="item.free ? 'var(--h-fg)' : '#ffffff'"
          :fill-opacity="item.free ? 0.85 : 0.92"
          :font-size="item.addressFont"
          :font-family="mono"
        >
          {{ item.address }}
        </text>
      </template>
    </svg>
  </div>
</template>
