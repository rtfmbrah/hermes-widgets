<script setup lang="ts">
import { computed, useId } from 'vue'

type Matrix2 = [number, number, number, number]

const props = withDefaults(defineProps<{
  matrix: Matrix2
  range?: number
  label?: string
}>(), {
  range: 3,
  label: 'Linear transformation of the plane',
})

const VIEW = 240
const CENTER = VIEW / 2
const PAD = 12

const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '')
const clipId = `mt-clip-${uid}`
const arrowA = `mt-a-${uid}`
const arrowB = `mt-b-${uid}`

const scale = computed(() => (CENTER - PAD) / props.range)
const determinant = computed(() => props.matrix[0] * props.matrix[3] - props.matrix[1] * props.matrix[2])

const squareColor = computed(() => {
  if (Math.abs(determinant.value) < 0.05) return '#d65f7c'
  if (determinant.value < 0) return '#e0a43e'
  return 'var(--h-acc)'
})

function point(x: number, y: number) {
  return { x: CENTER + x * scale.value, y: CENTER - y * scale.value }
}

function transformed(x: number, y: number) {
  const [a, b, c, d] = props.matrix
  return point(a * x + b * y, c * x + d * y)
}

function line(p: { x: number; y: number }, q: { x: number; y: number }) {
  return { x1: p.x, y1: p.y, x2: q.x, y2: q.y }
}

const ticks = computed(() => {
  const r = Math.round(props.range)
  return Array.from({ length: r * 2 + 1 }, (_, i) => i - r)
})

const originalGrid = computed(() =>
  ticks.value.flatMap((k) => [
    line(point(-props.range, k), point(props.range, k)),
    line(point(k, -props.range), point(k, props.range)),
  ]),
)

const transformedGrid = computed(() =>
  ticks.value.flatMap((k) => [
    line(transformed(-props.range, k), transformed(props.range, k)),
    line(transformed(k, -props.range), transformed(k, props.range)),
  ]),
)

const originalSquare = computed(() => {
  const corners = [point(0, 0), point(1, 0), point(1, 1), point(0, 1)]
  return corners.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')
})

const transformedSquare = computed(() => {
  const corners = [transformed(0, 0), transformed(1, 0), transformed(1, 1), transformed(0, 1)]
  return corners.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')
})

const origin = computed(() => point(0, 0))
const vectorA = computed(() => transformed(1, 0))
const vectorB = computed(() => transformed(0, 1))
const showA = computed(() => Math.hypot(props.matrix[0], props.matrix[2]) > 0.04)
const showB = computed(() => Math.hypot(props.matrix[1], props.matrix[3]) > 0.04)

function labelPos(tip: { x: number; y: number }, length: number) {
  const dx = (tip.x - origin.value.x) / (length * scale.value)
  const dy = (tip.y - origin.value.y) / (length * scale.value)
  return { x: tip.x + dx * 9, y: tip.y + dy * 9 }
}

const labelA = computed(() => labelPos(vectorA.value, Math.hypot(props.matrix[0], props.matrix[2])))
const labelB = computed(() => labelPos(vectorB.value, Math.hypot(props.matrix[1], props.matrix[3])))
const axisX = computed(() => line(point(-props.range, 0), point(props.range, 0)))
const axisY = computed(() => line(point(0, -props.range), point(0, props.range)))

const accent = 'var(--h-acc)'
const second = '#2fa36b'
</script>

<template>
  <div class="overflow-hidden rounded-lg border border-border">
    <svg
      :viewBox="`0 0 ${VIEW} ${VIEW}`"
      class="block h-auto w-full select-none"
      role="img"
      :aria-label="label"
    >
      <title>{{ label }}</title>
      <defs>
        <clipPath :id="clipId">
          <rect x="0" y="0" :width="VIEW" :height="VIEW" />
        </clipPath>
        <marker
          :id="arrowA"
          viewBox="0 0 8 8"
          refX="6"
          refY="4"
          markerWidth="5"
          markerHeight="5"
          orient="auto"
        >
          <path d="M0 0L8 4L0 8Z" :fill="accent" />
        </marker>
        <marker
          :id="arrowB"
          viewBox="0 0 8 8"
          refX="6"
          refY="4"
          markerWidth="5"
          markerHeight="5"
          orient="auto"
        >
          <path d="M0 0L8 4L0 8Z" :fill="second" />
        </marker>
      </defs>

      <g :clip-path="`url(#${clipId})`">
        <line
          v-for="(l, i) in originalGrid"
          :key="`g${i}`"
          v-bind="l"
          stroke="var(--h-bd)"
          stroke-width="0.7"
          opacity="0.7"
        />
        <line v-bind="axisX" stroke="var(--h-mut)" stroke-width="1" opacity="0.65" />
        <line v-bind="axisY" stroke="var(--h-mut)" stroke-width="1" opacity="0.65" />

        <line
          v-for="(l, i) in transformedGrid"
          :key="`t${i}`"
          v-bind="l"
          :stroke="accent"
          stroke-width="0.7"
          opacity="0.25"
        />

        <polygon
          :points="originalSquare"
          fill="none"
          stroke="var(--h-mut)"
          stroke-width="1"
          stroke-dasharray="3 3"
          opacity="0.5"
        />

        <polygon
          :points="transformedSquare"
          :fill="squareColor"
          fill-opacity="0.16"
          :stroke="squareColor"
          stroke-width="1.4"
        />

        <line
          v-if="showA"
          :x1="origin.x"
          :y1="origin.y"
          :x2="vectorA.x"
          :y2="vectorA.y"
          :stroke="accent"
          stroke-width="2"
          :marker-end="`url(#${arrowA})`"
        />
        <line
          v-if="showB"
          :x1="origin.x"
          :y1="origin.y"
          :x2="vectorB.x"
          :y2="vectorB.y"
          :stroke="second"
          stroke-width="2"
          :marker-end="`url(#${arrowB})`"
        />

        <circle :cx="origin.x" :cy="origin.y" r="2" fill="var(--h-fg)" />

        <text
          v-if="showA"
          :x="labelA.x"
          :y="labelA.y"
          :fill="accent"
          font-size="9"
          font-weight="600"
          text-anchor="middle"
          dominant-baseline="middle"
        >e₁′</text>
        <text
          v-if="showB"
          :x="labelB.x"
          :y="labelB.y"
          :fill="second"
          font-size="9"
          font-weight="600"
          text-anchor="middle"
          dominant-baseline="middle"
        >e₂′</text>
      </g>
    </svg>
  </div>
</template>
