<script setup lang="ts">
import { computed, ref } from 'vue'

type Vec2 = [number, number]

const props = withDefaults(defineProps<{
  dx: (x: number, y: number) => number
  dy: (x: number, y: number) => number
  xDomain?: Vec2
  yDomain?: Vec2
  seeds?: Vec2[]
  interactive?: boolean
  maxTrajectories?: number
  density?: Vec2
  steps?: number
  stepSize?: number
  xLabel?: string
  yLabel?: string
  label?: string
}>(), {
  xDomain: () => [-3, 3],
  yDomain: () => [-2, 2],
  seeds: () => [],
  interactive: true,
  maxTrajectories: 6,
  density: () => [10, 7],
  steps: 260,
  stepSize: 0.03,
  xLabel: '',
  yLabel: '',
  label: 'Vector field with phase trajectories',
})

const emit = defineEmits<{
  (e: 'update:seeds', value: Vec2[]): void
}>()

const W = 360
const H = 240
const PAD = 14
const COLORS = ['var(--h-acc)', '#2fa36b', '#e0a43e', '#4a9bd8', '#d65f7c']

const svgRef = ref<SVGSVGElement | null>(null)

const xMin = computed(() => props.xDomain[0])
const xMax = computed(() => props.xDomain[1])
const yMin = computed(() => props.yDomain[0])
const yMax = computed(() => props.yDomain[1])

const plotW = W - PAD * 2
const plotH = H - PAD * 2

const scaleX = computed(() => plotW / (xMax.value - xMin.value))
const scaleY = computed(() => plotH / (yMax.value - yMin.value))

function sx(x: number) {
  return PAD + (x - xMin.value) * scaleX.value
}

function sy(y: number) {
  return H - PAD - (y - yMin.value) * scaleY.value
}

const xTicks = computed(() => {
  const out: number[] = []
  for (let v = Math.ceil(xMin.value); v <= Math.floor(xMax.value); v += 1) out.push(v)
  return out
})

const yTicks = computed(() => {
  const out: number[] = []
  for (let v = Math.ceil(yMin.value); v <= Math.floor(yMax.value); v += 1) out.push(v)
  return out
})

const arrows = computed(() => {
  const [nx, ny] = props.density
  const list: { line: string; head: string }[] = []
  for (let ix = 0; ix < nx; ix += 1) {
    for (let iy = 0; iy < ny; iy += 1) {
      const x = xMin.value + ((ix + 0.5) / nx) * (xMax.value - xMin.value)
      const y = yMin.value + ((iy + 0.5) / ny) * (yMax.value - yMin.value)
      const vx = props.dx(x, y)
      const vy = props.dy(x, y)
      const magnitude = Math.hypot(vx, vy)
      if (!Number.isFinite(magnitude) || magnitude < 0.04) continue

      const px = vx * scaleX.value
      const py = -vy * scaleY.value
      const plen = Math.hypot(px, py)
      if (!Number.isFinite(plen) || plen < 1e-6) continue

      const ux = px / plen
      const uy = py / plen
      const length = 5.5 + 7.0 * Math.tanh(magnitude / 1.2)
      const cx = sx(x)
      const cy = sy(y)
      const tx = cx + ux * length * 0.5
      const ty = cy + uy * length * 0.5
      const bx = tx - ux * length * 0.42
      const by = ty - uy * length * 0.42
      const pxPerp = -uy * 2.4
      const pyPerp = ux * 2.4

      list.push({
        line: `M${(tx - ux * length).toFixed(1)} ${(ty - uy * length).toFixed(1)} L${tx.toFixed(1)} ${ty.toFixed(1)}`,
        head: `${tx.toFixed(1)},${ty.toFixed(1)} ${(bx + pxPerp).toFixed(1)},${(by + pyPerp).toFixed(1)} ${(bx - pxPerp).toFixed(1)},${(by - pyPerp).toFixed(1)}`,
      })
    }
  }
  return list
})

function trace(seed: Vec2, sign: 1 | -1): Vec2[] {
  const points: Vec2[] = [seed]
  let [x, y] = seed
  const limit = sign === 1 ? props.steps : Math.round(props.steps * 0.65)
  for (let i = 0; i < limit; i += 1) {
    let vx = props.dx(x, y)
    let vy = props.dy(x, y)
    let magnitude = Math.hypot(vx, vy)
    if (!Number.isFinite(magnitude) || magnitude < 1e-4) break
    x += sign * props.stepSize * (vx / magnitude)
    y += sign * props.stepSize * (vy / magnitude)
    if (x < xMin.value || x > xMax.value || y < yMin.value || y > yMax.value) break
    points.push([x, y])
  }
  return points
}

const trajectories = computed(() =>
  props.seeds.map((seed, index) => {
    const points = [...trace(seed, -1).reverse(), ...trace(seed, 1)]
    const d = points
      .map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${sx(x).toFixed(1)} ${sy(y).toFixed(1)}`)
      .join(' ')
    return { d, color: COLORS[index % COLORS.length], seed }
  }),
)

const seedDots = computed(() =>
  props.seeds.map(([x, y], index) => ({
    cx: sx(x),
    cy: sy(y),
    color: COLORS[index % COLORS.length],
  })),
)

function addSeed(event: PointerEvent) {
  if (!props.interactive || !svgRef.value) return
  const rect = svgRef.value.getBoundingClientRect()
  if (!rect.width || !rect.height) return
  const px = ((event.clientX - rect.left) / rect.width) * W
  const py = ((event.clientY - rect.top) / rect.height) * H
  if (px < PAD || px > W - PAD || py < PAD || py > H - PAD) return
  const x = xMin.value + ((px - PAD) / plotW) * (xMax.value - xMin.value)
  const y = yMin.value + ((H - PAD - py) / plotH) * (yMax.value - yMin.value)
  const next: Vec2[] = [...props.seeds, [x, y]]
  if (next.length > props.maxTrajectories) next.splice(0, next.length - props.maxTrajectories)
  emit('update:seeds', next)
}

const xAxis = computed(() =>
  xMin.value <= 0 && xMax.value >= 0
    ? { x1: PAD, y1: sy(0), x2: W - PAD, y2: sy(0) }
    : null,
)

const yAxis = computed(() =>
  yMin.value <= 0 && yMax.value >= 0
    ? { x1: sx(0), y1: PAD, x2: sx(0), y2: H - PAD }
    : null,
)
</script>

<template>
  <svg
    ref="svgRef"
    :viewBox="`0 0 ${W} ${H}`"
    class="block h-auto w-full touch-none select-none rounded-lg border border-border"
    :class="interactive ? 'cursor-crosshair' : ''"
    role="img"
    :aria-label="label"
    @pointerdown="addSeed"
  >
    <title>{{ label }}</title>

    <line
      v-for="t in xTicks"
      :key="`gx${t}`"
      :x1="sx(t)"
      :y1="PAD"
      :x2="sx(t)"
      :y2="H - PAD"
      stroke="var(--h-bd)"
      stroke-width="0.7"
      opacity="0.55"
    />
    <line
      v-for="t in yTicks"
      :key="`gy${t}`"
      :x1="PAD"
      :y1="sy(t)"
      :x2="W - PAD"
      :y2="sy(t)"
      stroke="var(--h-bd)"
      stroke-width="0.7"
      opacity="0.55"
    />

    <template v-if="xAxis">
      <line v-bind="xAxis" stroke="var(--h-mut)" stroke-width="1.2" opacity="0.85" />
    </template>
    <template v-if="yAxis">
      <line v-bind="yAxis" stroke="var(--h-mut)" stroke-width="1.2" opacity="0.85" />
    </template>

    <g v-for="(arrow, i) in arrows" :key="`a${i}`" fill="var(--h-mut)" stroke="var(--h-mut)" opacity="0.9">
      <path :d="arrow.line" fill="none" stroke-width="1.3" />
      <polygon :points="arrow.head" stroke="none" />
    </g>

    <path
      v-for="(trajectory, i) in trajectories"
      :key="`t${i}`"
      :d="trajectory.d"
      fill="none"
      :stroke="trajectory.color"
      stroke-width="1.7"
      stroke-linecap="round"
      stroke-linejoin="round"
      opacity="0.9"
    />

    <circle
      v-if="xAxis && yAxis"
      :cx="sx(0)"
      :cy="sy(0)"
      r="2.2"
      fill="var(--h-fg)"
      opacity="0.65"
    />

    <circle
      v-for="(dot, i) in seedDots"
      :key="`s${i}`"
      :cx="dot.cx"
      :cy="dot.cy"
      r="2.8"
      :fill="dot.color"
      stroke="var(--h-panel)"
      stroke-width="1.2"
    />

    <text
      v-if="xLabel && xAxis"
      :x="W - PAD - 2"
      :y="sy(0) - 5"
      fill="var(--h-mut)"
      font-size="10"
      font-weight="600"
      font-style="italic"
      text-anchor="end"
    >{{ xLabel }}</text>
    <text
      v-if="yLabel && yAxis"
      :x="sx(0) + 5"
      :y="PAD + 9"
      fill="var(--h-mut)"
      font-size="10"
      font-weight="600"
      font-style="italic"
    >{{ yLabel }}</text>
  </svg>
</template>
