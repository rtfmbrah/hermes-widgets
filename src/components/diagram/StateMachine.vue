<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { transitionKey } from './statemachine'
import type { MachineState, MachineTransition, StateVisualState, TransitionState } from './statemachine'

const props = withDefaults(defineProps<{
  states: MachineState[]
  transitions: MachineTransition[]
  current?: string
  stateStates?: Record<string, StateVisualState>
  transitionStates?: Record<string, TransitionState>
  layout?: 'auto' | 'circle' | 'manual'
  height?: number | string
  label?: string
}>(), {
  stateStates: () => ({}),
  transitionStates: () => ({}),
  layout: 'auto',
  height: 240,
  label: 'State machine',
})

const host = ref<HTMLDivElement | null>(null)
const width = ref(360)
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
  if (h) heightPx.value = Math.max(160, Math.round(h))
}

const compact = computed(() => width.value < 480)
const stateHeight = computed(() => compact.value ? 30 : 34)
const stateFont = computed(() => compact.value ? 9.5 : 10.5)

function stateWidth(label: string): number {
  if (compact.value) return Math.max(54, label.length * 5.4 + 20)
  return Math.max(60, label.length * 6.1 + 24)
}

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value))
}

const placedStates = computed(() => {
  const list = props.states
  if (!list.length) return []
  const h = stateHeight.value
  const widths = new Map(list.map(state => [state.id, stateWidth(state.label ?? state.id)]))
  const maxW = Math.max(...widths.values())
  const padX = compact.value ? 26 : 44
  const padTop = compact.value ? 62 : 70
  const padBottom = compact.value ? 18 : 24
  const left = padX + maxW / 2
  const right = Math.max(left + 1, width.value - padX - maxW / 2)
  const top = padTop + h / 2
  const bottom = Math.max(top + 1, heightPx.value - padBottom - h / 2)
  const cx = (left + right) / 2
  const cy = (top + bottom) / 2
  const rx = Math.min((right - left) / 2, compact.value ? 140 : 320)
  const ry = Math.max(1, (bottom - top) / 2)
  const positions = new Map<string, { x: number, y: number }>()
  const allManual = list.every(state => Number.isFinite(state.x) && Number.isFinite(state.y))
  if (props.layout === 'manual' || (props.layout === 'auto' && allManual)) {
    for (const state of list) {
      positions.set(state.id, {
        x: left + clamp01(state.x ?? 0.5) * (right - left),
        y: top + clamp01(state.y ?? 0.5) * (bottom - top),
      })
    }
  } else if (list.length === 1) {
    positions.set(list[0]!.id, { x: cx, y: cy })
  } else {
    list.forEach((state, index) => {
      const angle = (2 * Math.PI * index) / list.length - Math.PI / 2
      positions.set(state.id, {
        x: cx + Math.cos(angle) * rx,
        y: cy + Math.sin(angle) * ry,
      })
    })
  }
  return list.map(state => {
    const pos = positions.get(state.id) ?? { x: cx, y: cy }
    const w = widths.get(state.id) ?? 60
    const visual: StateVisualState = props.current === state.id
      ? 'active'
      : (props.stateStates[state.id] ?? 'idle')
    return {
      id: state.id,
      label: state.label ?? state.id,
      x: pos.x,
      y: pos.y,
      w,
      h,
      initial: state.initial ?? false,
      accepting: state.accepting ?? false,
      visual,
    }
  })
})

const stateById = computed(() => new Map(placedStates.value.map(state => [state.id, state])))

interface TransitionLayout {
  transition: MachineTransition
  key: string
  state: TransitionState
  path: string
  loop: boolean
  labelX: number
  labelY: number
  label: string
  stroke: string
  strokeOpacity: number
  strokeWidth: number
  marker: string
  labelFill: string
  labelOpacity: number
}

function transitionStyle(state: TransitionState) {
  switch (state) {
    case 'active':
      return { stroke: 'var(--h-acc)', strokeOpacity: 1, strokeWidth: 2.1, marker: 'active', labelFill: 'var(--h-acc)', labelOpacity: 1 }
    case 'taken':
      return { stroke: 'var(--h-acc)', strokeOpacity: 0.55, strokeWidth: 1.7, marker: 'taken', labelFill: 'var(--h-acc)', labelOpacity: 0.82 }
    case 'dimmed':
      return { stroke: 'var(--h-mut)', strokeOpacity: 0.25, strokeWidth: 1.2, marker: 'dimmed', labelFill: 'var(--h-mut)', labelOpacity: 0.3 }
    default:
      return { stroke: 'var(--h-mut)', strokeOpacity: 0.6, strokeWidth: 1.4, marker: 'idle', labelFill: 'var(--h-fg)', labelOpacity: 0.78 }
  }
}

function borderPoint(from: { x: number, y: number, w: number, h: number }, dx: number, dy: number): { x: number, y: number } {
  const ax = Math.abs(dx)
  const ay = Math.abs(dy)
  const tx = ax > 1e-6 ? (from.w / 2) / ax : Infinity
  const ty = ay > 1e-6 ? (from.h / 2) / ay : Infinity
  const t = Math.min(tx, ty)
  return { x: from.x + dx * t, y: from.y + dy * t }
}

const placedTransitions = computed<TransitionLayout[]>(() => {
  const out: TransitionLayout[] = []
  for (const transition of props.transitions) {
    const a = stateById.value.get(transition.from)
    const b = stateById.value.get(transition.to)
    if (!a || !b) continue
    const key = transitionKey(transition)
    const state = props.transitionStates[key] ?? 'idle'
    const style = transitionStyle(state)
    const label = transition.label ?? ''
    let path = ''
    let labelX = 0
    let labelY = 0
    let loop = false

    if (a.id === b.id) {
      loop = true
      const topY = a.y - a.h / 2
      const x0 = a.x - a.w * 0.24
      const x1 = a.x + a.w * 0.24
      const c1 = a.x - a.w * 0.62
      const c2 = a.x + a.w * 0.62
      const ctrlY = topY - (compact.value ? 38 : 46)
      path = `M ${x0.toFixed(1)} ${topY.toFixed(1)} C ${c1.toFixed(1)} ${ctrlY.toFixed(1)}, ${c2.toFixed(1)} ${ctrlY.toFixed(1)}, ${x1.toFixed(1)} ${topY.toFixed(1)}`
      labelX = a.x
      labelY = topY - (compact.value ? 41 : 49)
    } else {
      const dx = b.x - a.x
      const dy = b.y - a.y
      const len = Math.hypot(dx, dy)
      if (len < 1) continue
      const ux = dx / len
      const uy = dy / len
      const p1 = borderPoint(a, dx, dy)
      const p2raw = borderPoint(b, -dx, -dy)
      const gapStart = 4
      const gapEnd = 3
      const x1 = p1.x + ux * gapStart
      const y1 = p1.y + uy * gapStart
      const x2 = p2raw.x - ux * gapEnd
      const y2 = p2raw.y - uy * gapEnd
      path = `M ${x1.toFixed(1)} ${y1.toFixed(1)} L ${x2.toFixed(1)} ${y2.toFixed(1)}`
      const mx = (x1 + x2) / 2
      const my = (y1 + y2) / 2
      const nx = uy
      const ny = -ux
      labelX = mx + nx * 11
      labelY = my + ny * 11 + 3
    }

    out.push({
      transition,
      key,
      state,
      path,
      loop,
      labelX,
      labelY,
      label,
      stroke: style.stroke,
      strokeOpacity: style.strokeOpacity,
      strokeWidth: style.strokeWidth,
      marker: style.marker,
      labelFill: style.labelFill,
      labelOpacity: style.labelOpacity,
    })
  }
  return out
})

function stateStyle(state: StateVisualState) {
  switch (state) {
    case 'active':
      return { fill: 'var(--h-acc)', fillOpacity: 1, stroke: 'var(--h-acc)', strokeWidth: 1.8, textFill: '#ffffff', opacity: 1 }
    case 'visited':
      return { fill: 'var(--h-acc)', fillOpacity: 0.14, stroke: 'var(--h-acc)', strokeWidth: 1.4, textFill: 'var(--h-fg)', opacity: 1 }
    case 'dimmed':
      return { fill: 'var(--h-panel)', fillOpacity: 0.6, stroke: 'var(--h-bd)', strokeWidth: 1.2, textFill: 'var(--h-mut)', opacity: 0.55 }
    default:
      return { fill: 'var(--h-panel)', fillOpacity: 1, stroke: 'var(--h-bd)', strokeWidth: 1.4, textFill: 'var(--h-fg)', opacity: 1 }
  }
}

const uid = `sm-${Math.random().toString(36).slice(2, 9)}`
</script>

<template>
  <div
    ref="host"
    class="relative w-full"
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
      <defs>
        <marker
          v-for="stateName in ['idle', 'active', 'taken', 'dimmed', 'init']"
          :id="`${uid}-arrow-${stateName}`"
          :key="stateName"
          viewBox="0 0 10 10"
          markerWidth="8"
          markerHeight="8"
          refX="9"
          refY="5"
          orient="auto"
          markerUnits="userSpaceOnUse"
        >
          <path
            d="M0 0 L10 5 L0 10 Z"
            :fill="stateName === 'active' || stateName === 'taken' ? 'var(--h-acc)' : stateName === 'init' ? 'var(--h-fg)' : 'var(--h-mut)'"
            :fill-opacity="stateName === 'dimmed' ? 0.25 : stateName === 'idle' ? 0.75 : stateName === 'taken' ? 0.55 : stateName === 'init' ? 0.8 : 1"
          />
        </marker>
      </defs>

      <g>
        <template v-for="edge in placedTransitions" :key="`tr-${edge.key}`">
          <path
            class="sm-edge"
            :d="edge.path"
            fill="none"
            :stroke="edge.stroke"
            :stroke-opacity="edge.strokeOpacity"
            :stroke-width="edge.strokeWidth"
            stroke-linecap="round"
            :marker-end="`url(#${uid}-arrow-${edge.marker})`"
          />
        </template>
      </g>

      <g>
        <template v-for="edge in placedTransitions" :key="`tr-label-${edge.key}`">
          <text
            v-if="edge.label"
            :x="edge.labelX"
            :y="edge.labelY"
            text-anchor="middle"
            :fill="edge.labelFill"
            :fill-opacity="edge.labelOpacity"
            :font-size="compact ? 9.5 : 10"
            font-weight="500"
            stroke="var(--h-panel)"
            stroke-width="3.2"
            stroke-linejoin="round"
            paint-order="stroke"
          >
            {{ edge.label }}
          </text>
        </template>
      </g>

      <g>
        <template v-for="item in placedStates" :key="`state-${item.id}`">
          <g :opacity="stateStyle(item.visual).opacity">
            <template v-if="item.initial">
              <circle
                :cx="item.x - item.w / 2 - (compact ? 18 : 22)"
                :cy="item.y - item.h * 0.2"
                r="3.4"
                fill="var(--h-fg)"
                fill-opacity="0.8"
              />
              <line
                :x1="item.x - item.w / 2 - (compact ? 14 : 18)"
                :y1="item.y - item.h * 0.2"
                :x2="item.x - item.w / 2 - 1"
                :y2="item.y - item.h * 0.2"
                stroke="var(--h-fg)"
                stroke-opacity="0.7"
                stroke-width="1.3"
                :marker-end="`url(#${uid}-arrow-init)`"
              />
            </template>
            <rect
              class="sm-state"
              :x="item.x - item.w / 2"
              :y="item.y - item.h / 2"
              :width="item.w"
              :height="item.h"
              :rx="item.h / 2"
              :fill="stateStyle(item.visual).fill"
              :fill-opacity="stateStyle(item.visual).fillOpacity"
              :stroke="stateStyle(item.visual).stroke"
              :stroke-width="stateStyle(item.visual).strokeWidth"
            />
            <rect
              v-if="item.accepting"
              :x="item.x - item.w / 2 + 3"
              :y="item.y - item.h / 2 + 3"
              :width="item.w - 6"
              :height="item.h - 6"
              :rx="Math.max(6, item.h / 2 - 3)"
              fill="none"
              :stroke="stateStyle(item.visual).stroke"
              stroke-width="1.1"
            />
            <text
              :x="item.x"
              :y="item.y + stateFont * 0.35"
              text-anchor="middle"
              :fill="stateStyle(item.visual).textFill"
              :font-size="stateFont"
              font-weight="600"
            >
              {{ item.label }}
            </text>
          </g>
        </template>
      </g>
    </svg>
  </div>
</template>

<style scoped>
.sm-edge {
  transition: stroke 0.25s ease, stroke-opacity 0.25s ease, stroke-width 0.25s ease;
}
.sm-state {
  transition: fill 0.25s ease, fill-opacity 0.25s ease, stroke 0.25s ease, stroke-width 0.25s ease;
}
</style>
