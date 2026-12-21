<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'

interface SequenceActor {
  id: string
  label: string
  subtitle?: string
  color?: string
}

interface SequenceMessage {
  from: string
  to: string
  label: string
  detail?: string
  kind?: 'call' | 'reply'
  dashed?: boolean
  color?: string
}

const props = withDefaults(defineProps<{
  actors: SequenceActor[]
  messages: SequenceMessage[]
  rowGap?: number
  label?: string
}>(), {
  rowGap: 10,
  label: 'Sequence diagram',
})

const host = ref<HTMLDivElement | null>(null)
const width = ref(600)
let observer: ResizeObserver | null = null
let context: CanvasRenderingContext2D | null = null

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
  if (w) width.value = Math.max(240, Math.round(w))
}

function textWidth(text: string, fontSize: number, weight: number): number {
  if (!context) context = document.createElement('canvas').getContext('2d')
  if (!context) return text.length * fontSize * 0.56
  context.font = `${weight} ${fontSize}px ui-sans-serif, system-ui, -apple-system, Segoe UI, sans-serif`
  return context.measureText(text).width
}

function wrapText(text: string, maxWidth: number, fontSize: number, weight: number): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean)
  if (!words.length) return [text]
  const lines: string[] = []
  let line = ''
  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word
    if (textWidth(candidate, fontSize, weight) <= maxWidth || !line) {
      line = candidate
    } else {
      lines.push(line)
      line = word
    }
  }
  if (line) lines.push(line)
  return lines
}

const compact = computed(() => width.value < 470)
const labelFont = computed(() => compact.value ? 9 : 10.5)
const detailFont = computed(() => compact.value ? 8 : 9.5)
const actorFont = computed(() => compact.value ? 9.5 : 11.5)
const subtitleFont = computed(() => compact.value ? 8 : 9)
const hasSubtitle = computed(() => props.actors.some(a => a.subtitle))
const boxHeight = computed(() => compact.value ? 28 : hasSubtitle.value ? 38 : 32)
const topPad = 6

interface LayoutRow {
  index: number
  fromIndex: number
  toIndex: number
  x1: number
  x2: number
  self: boolean
  dir: number
  dashed: boolean
  color: string
  labelLines: string[]
  labelBaselines: number[]
  labelX: number
  labelAnchor: 'start' | 'middle' | 'end'
  detailLines: string[]
  detailBaselines: number[]
  arrowY: number
}

const layout = computed(() => {
  const w = width.value
  const n = Math.max(1, props.actors.length)
  const side = compact.value ? 4 : 10
  const colW = (w - side * 2) / n
  const centers = props.actors.map((_, i) => side + colW * (i + 0.5))
  const boxW = Math.max(36, Math.min(compact.value ? 116 : 150, colW - (compact.value ? 8 : 16)))
  const idToIndex = new Map(props.actors.map((a, i) => [a.id, i]))
  const fLabel = labelFont.value
  const fDetail = detailFont.value
  const labelLineH = fLabel + 1.5
  const detailLineH = fDetail + 1.5
  let y = topPad + boxHeight.value + (compact.value ? 12 : 14)

  const rows: LayoutRow[] = props.messages.map((message, index) => {
    const fromIndex = idToIndex.get(message.from) ?? 0
    const toIndex = idToIndex.get(message.to) ?? 0
    const x1 = centers[fromIndex] ?? side + colW * 0.5
    const x2 = centers[toIndex] ?? x1
    const self = fromIndex === toIndex
    const dir = self ? (x1 + 140 > w - side ? -1 : 1) : (x2 >= x1 ? 1 : -1)

    let labelX: number
    let labelAnchor: 'start' | 'middle' | 'end'
    let maxLabelW: number
    if (self) {
      labelX = x1 + dir * 34
      labelAnchor = dir > 0 ? 'start' : 'end'
      maxLabelW = dir > 0 ? Math.max(56, w - labelX - side - 4) : Math.max(56, labelX - side - 4)
    } else {
      labelX = (x1 + x2) / 2
      labelAnchor = 'middle'
      maxLabelW = Math.max(44, Math.abs(x2 - x1) - 10)
    }

    const labelLines = wrapText(message.label, maxLabelW, fLabel, 500)
    const detailLines = message.detail ? wrapText(message.detail, maxLabelW, fDetail, 400) : []
    const labelH = labelLines.length * labelLineH
    const arrowExtra = self ? 16 : 0
    const detailH = detailLines.length ? detailLines.length * detailLineH + 2 : 0
    const labelBaselines = labelLines.map((_, i) => y + fLabel + i * labelLineH)
    const arrowY = y + labelH + 4
    const detailBaselines = detailLines.map((_, i) => arrowY + arrowExtra + detailLineH + 1 + i * detailLineH)
    const rowHeight = labelH + 4 + arrowExtra + detailH + props.rowGap
    const color = message.color ?? (message.kind === 'reply' || message.dashed ? 'var(--h-mut)' : 'var(--h-acc)')
    const row: LayoutRow = {
      index,
      fromIndex,
      toIndex,
      x1,
      x2,
      self,
      dir,
      dashed: message.kind === 'reply' || Boolean(message.dashed),
      color,
      labelLines,
      labelBaselines,
      labelX,
      labelAnchor,
      detailLines,
      detailBaselines,
      arrowY,
    }
    y += rowHeight
    return row
  })

  const height = Math.max(topPad + boxHeight.value + 14, Math.round(y - props.rowGap + 8))
  return { centers, boxW, rows, height }
})

const actorBaselines = computed(() => {
  const top = topPad
  const bh = boxHeight.value
  const showSub = !compact.value && hasSubtitle.value
  return props.actors.map((actor, i) => ({
    id: actor.id,
    color: actor.color ?? 'var(--h-acc)',
    center: layout.value.centers[i] ?? 0,
    labelY: showSub ? top + 17 : top + bh / 2 + 4,
    subtitleY: showSub ? top + 29 : 0,
    subtitle: showSub ? actor.subtitle : undefined,
  }))
})

function selfPath(row: LayoutRow): string {
  const x = row.x1
  const d = row.dir
  const y = row.arrowY
  return `M${x} ${y} L${x + d * 26} ${y} L${x + d * 26} ${y + 16} L${x + d * 8} ${y + 16}`
}
</script>

<template>
  <div ref="host" class="relative w-full select-none">
    <svg
      :width="width"
      :height="layout.height"
      :viewBox="`0 0 ${width} ${layout.height}`"
      class="block"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      :aria-label="label"
      fill="none"
    >
      <title>{{ label }}</title>

      <g>
        <template v-for="(actor, i) in actors" :key="`life-${actor.id}`">
          <line
            :x1="layout.centers[i]"
            :x2="layout.centers[i]"
            :y1="topPad + boxHeight"
            :y2="layout.height - 4"
            stroke="var(--h-bd)"
            stroke-width="1"
            stroke-dasharray="3 4"
          />
        </template>
      </g>

      <g>
        <template v-for="(actor, i) in actors" :key="`actor-${actor.id}`">
          <rect
            :x="(layout.centers[i] ?? 0) - layout.boxW / 2"
            :y="topPad"
            :width="layout.boxW"
            :height="boxHeight"
            rx="8"
            fill="var(--h-card)"
            stroke="var(--h-bd)"
            stroke-width="1.1"
          />
          <rect
            :x="(layout.centers[i] ?? 0) - 11"
            :y="topPad + boxHeight - 3"
            width="22"
            height="2"
            rx="1"
            :fill="actor.color ?? 'var(--h-acc)'"
          />
          <text
            :x="layout.centers[i]"
            :y="actorBaselines[i]?.labelY"
            text-anchor="middle"
            fill="var(--h-fg)"
            :font-size="actorFont"
            font-weight="600"
          >
            {{ actor.label }}
          </text>
          <text
            v-if="actorBaselines[i]?.subtitle"
            :x="layout.centers[i]"
            :y="actorBaselines[i]?.subtitleY"
            text-anchor="middle"
            fill="var(--h-mut)"
            :font-size="subtitleFont"
          >
            {{ actorBaselines[i]?.subtitle }}
          </text>
        </template>
      </g>

      <g>
        <template v-for="row in layout.rows" :key="`msg-${row.index}`">
          <template v-if="row.self">
            <path
              :d="selfPath(row)"
              :stroke="row.color"
              stroke-width="1.4"
              stroke-linecap="round"
              stroke-linejoin="round"
              :stroke-dasharray="row.dashed ? '4 3' : undefined"
            />
            <polygon
              :points="`${row.x1 + row.dir * 2},${row.arrowY + 16} ${row.x1 + row.dir * 10},${row.arrowY + 12} ${row.x1 + row.dir * 10},${row.arrowY + 20}`"
              :fill="row.color"
            />
          </template>
          <template v-else>
            <circle :cx="row.x1" :cy="row.arrowY" r="2.4" :fill="row.color" />
            <line
              :x1="row.x1"
              :x2="row.x2 - row.dir * 7"
              :y1="row.arrowY"
              :y2="row.arrowY"
              :stroke="row.color"
              stroke-width="1.4"
              stroke-linecap="round"
              :stroke-dasharray="row.dashed ? '4 3' : undefined"
            />
            <polygon
              :points="`${row.x2},${row.arrowY} ${row.x2 - row.dir * 8},${row.arrowY - 4} ${row.x2 - row.dir * 8},${row.arrowY + 4}`"
              :fill="row.color"
            />
          </template>

          <text
            v-for="(line, li) in row.labelLines"
            :key="`label-${row.index}-${li}`"
            :x="row.labelX"
            :y="row.labelBaselines[li]"
            :text-anchor="row.labelAnchor"
            fill="var(--h-fg)"
            :font-size="labelFont"
            font-weight="500"
            stroke="var(--h-panel)"
            stroke-width="3"
            paint-order="stroke"
            stroke-linejoin="round"
          >
            {{ line }}
          </text>

          <text
            v-for="(line, li) in row.detailLines"
            :key="`detail-${row.index}-${li}`"
            :x="row.labelX"
            :y="row.detailBaselines[li]"
            :text-anchor="row.labelAnchor"
            fill="var(--h-mut)"
            :font-size="detailFont"
            stroke="var(--h-panel)"
            stroke-width="2.5"
            paint-order="stroke"
            stroke-linejoin="round"
          >
            {{ line }}
          </text>
        </template>
      </g>
    </svg>
  </div>
</template>
