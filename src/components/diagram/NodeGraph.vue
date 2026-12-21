<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { edgeKey } from './graph'
import type { EdgeState, GraphEdge, GraphNode, NodeState } from './graph'

const props = withDefaults(defineProps<{
  nodes: GraphNode[]
  edges: GraphEdge[]
  directed?: boolean
  nodeStates?: Record<string, NodeState>
  edgeStates?: Record<string, EdgeState>
  nodeBadges?: Record<string, string>
  layout?: 'auto' | 'force' | 'circle' | 'manual'
  mirror?: boolean
  height?: number | string
  label?: string
}>(), {
  directed: true,
  mirror: false,
  nodeStates: () => ({}),
  edgeStates: () => ({}),
  nodeBadges: () => ({}),
  layout: 'auto',
  height: 240,
  label: 'Node graph',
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

const hasBadges = computed(() => props.nodes.some(node => {
  const badge = props.nodeBadges[node.id]
  return badge !== undefined && badge !== ''
}))
const nodeRadius = computed(() => compact.value ? (hasBadges.value ? 16.5 : 13.5) : (hasBadges.value ? 19.5 : 16))
const fontSize = computed(() => compact.value ? (hasBadges.value ? 10.5 : 10) : (hasBadges.value ? 11.5 : 11))

const bounds = computed(() => {
  const r = nodeRadius.value
  const padX = compact.value ? 20 : 34
  const padTop = compact.value ? 30 : 34
  const padBottom = compact.value ? 18 : 24
  return {
    left: padX + r,
    right: Math.max(padX + r + 1, width.value - padX - r),
    top: padTop + r,
    bottom: Math.max(padTop + r + 1, heightPx.value - padBottom - r),
  }
})

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value))
}

function circleLayout(nodes: GraphNode[]): Map<string, { x: number, y: number }> {
  const b = bounds.value
  const cx = (b.left + b.right) / 2
  const cy = (b.top + b.bottom) / 2
  const rx = Math.max(1, (b.right - b.left) / 2)
  const ry = Math.max(1, (b.bottom - b.top) / 2)
  const map = new Map<string, { x: number, y: number }>()
  if (nodes.length === 1) {
    map.set(nodes[0]!.id, { x: cx, y: cy })
    return map
  }
  if (nodes.length === 2) {
    map.set(nodes[0]!.id, { x: b.left, y: cy })
    map.set(nodes[1]!.id, { x: b.right, y: cy })
    return map
  }
  nodes.forEach((node, index) => {
    const angle = (2 * Math.PI * index) / nodes.length - Math.PI / 2
    map.set(node.id, { x: cx + Math.cos(angle) * rx, y: cy + Math.sin(angle) * ry })
  })
  return map
}

function forceLayout(nodes: GraphNode[]): Map<string, { x: number, y: number }> {
  const n = nodes.length
  const b = bounds.value
  const cx = (b.left + b.right) / 2
  const cy = (b.top + b.bottom) / 2
  const bw = Math.max(10, b.right - b.left)
  const bh = Math.max(10, b.bottom - b.top)
  const index = new Map(nodes.map((node, i) => [node.id, i]))
  const links: Array<[number, number]> = []
  for (const edge of props.edges) {
    const a = index.get(edge.from)
    const c = index.get(edge.to)
    if (a === undefined || c === undefined || a === c) continue
    links.push([a, c])
  }
  const pos = nodes.map((_, i) => {
    const angle = (2 * Math.PI * i) / n - Math.PI / 2
    return {
      x: cx + Math.cos(angle) * bw * 0.3,
      y: cy + Math.sin(angle) * bh * 0.3,
    }
  })
  const k = Math.sqrt((bw * bh) / n) * (compact.value ? 0.66 : 0.72)
  const minDist = nodeRadius.value * 2 + 14
  const iterations = 260

  for (let iter = 0; iter < iterations; iter += 1) {
    const disp = pos.map(() => ({ x: 0, y: 0 }))
    for (let i = 0; i < n; i += 1) {
      for (let j = i + 1; j < n; j += 1) {
        let dx = pos[i]!.x - pos[j]!.x
        let dy = pos[i]!.y - pos[j]!.y
        let dist = Math.hypot(dx, dy)
        if (dist < 0.01) {
          dx = Math.cos(i * 1.7 + j)
          dy = Math.sin(i * 1.3 + j)
          dist = 0.01
        }
        let force = (k * k) / dist
        if (dist < minDist) force += (minDist - dist) * 6
        const fx = (dx / dist) * force
        const fy = (dy / dist) * force
        disp[i]!.x += fx
        disp[i]!.y += fy
        disp[j]!.x -= fx
        disp[j]!.y -= fy
      }
    }
    for (const [a, c] of links) {
      let dx = pos[c]!.x - pos[a]!.x
      let dy = pos[c]!.y - pos[a]!.y
      let dist = Math.hypot(dx, dy)
      if (dist < 0.01) {
        dx = 0.01
        dy = 0
        dist = 0.01
      }
      const force = (dist * dist) / k
      const fx = (dx / dist) * force
      const fy = (dy / dist) * force
      disp[a]!.x += fx
      disp[a]!.y += fy
      disp[c]!.x -= fx
      disp[c]!.y -= fy
    }
    const temp = Math.max(0.3, bw * 0.09 * Math.pow(0.975, iter))
    for (let i = 0; i < n; i += 1) {
      disp[i]!.x += (cx - pos[i]!.x) * 0.035
      disp[i]!.y += (cy - pos[i]!.y) * 0.035
      const len = Math.hypot(disp[i]!.x, disp[i]!.y)
      if (len > 0.0001) {
        const step = Math.min(len, temp)
        pos[i]!.x += (disp[i]!.x / len) * step
        pos[i]!.y += (disp[i]!.y / len) * step
      }
      pos[i]!.x = Math.min(b.right, Math.max(b.left, pos[i]!.x))
      pos[i]!.y = Math.min(b.bottom, Math.max(b.top, pos[i]!.y))
    }
  }

  let minX = Infinity
  let maxX = -Infinity
  let minY = Infinity
  let maxY = -Infinity
  for (const p of pos) {
    minX = Math.min(minX, p.x)
    maxX = Math.max(maxX, p.x)
    minY = Math.min(minY, p.y)
    maxY = Math.max(maxY, p.y)
  }
  const spanX = Math.max(1, maxX - minX)
  const spanY = Math.max(1, maxY - minY)
  const scaleX = (bw * 0.96) / spanX
  const scaleY = (bh * 0.96) / spanY
  const centerX = (minX + maxX) / 2
  const centerY = (minY + maxY) / 2
  const map = new Map<string, { x: number, y: number }>()
  nodes.forEach((node, i) => {
    map.set(node.id, {
      x: Math.min(b.right, Math.max(b.left, cx + (pos[i]!.x - centerX) * scaleX)),
      y: Math.min(b.bottom, Math.max(b.top, cy + (pos[i]!.y - centerY) * scaleY)),
    })
  })
  return map
}

const rawPositions = computed<Map<string, { x: number, y: number }>>(() => {
  const nodes = props.nodes
  if (!nodes.length) return new Map()
  const b = bounds.value
  const allManual = nodes.every(node => Number.isFinite(node.x) && Number.isFinite(node.y))
  if ((props.layout === 'manual' || props.layout === 'auto') && allManual) {
    const map = new Map<string, { x: number, y: number }>()
    nodes.forEach(node => {
      map.set(node.id, {
        x: b.left + clamp01(node.x ?? 0.5) * (b.right - b.left),
        y: b.top + clamp01(node.y ?? 0.5) * (b.bottom - b.top),
      })
    })
    return map
  }
  if (props.layout === 'manual' || props.layout === 'circle') return circleLayout(nodes)
  return forceLayout(nodes)
})

const positions = computed<Map<string, { x: number, y: number }>>(() => {
  const map = rawPositions.value
  if (!props.mirror) return map
  const flipped = new Map<string, { x: number, y: number }>()
  for (const [id, point] of map) flipped.set(id, { x: width.value - point.x, y: point.y })
  return flipped
})

interface NodeStyle {
  fill: string
  fillOpacity: number
  stroke: string
  strokeWidth: number
  strokeOpacity: number
  dash?: string
  textFill: string
  textOpacity: number
  opacity: number
  badgeFill: string
  badgeOpacity: number
}

function nodeStyle(state: NodeState): NodeStyle {
  switch (state) {
    case 'active':
      return {
        fill: 'var(--h-acc)',
        fillOpacity: 1,
        stroke: 'var(--h-acc)',
        strokeWidth: 2,
        strokeOpacity: 1,
        textFill: '#ffffff',
        textOpacity: 1,
        opacity: 1,
        badgeFill: '#ffffff',
        badgeOpacity: 0.95,
      }
    case 'visited':
      return {
        fill: 'var(--h-acc)',
        fillOpacity: 0.16,
        stroke: 'var(--h-acc)',
        strokeWidth: 1.7,
        strokeOpacity: 1,
        textFill: 'var(--h-fg)',
        textOpacity: 1,
        opacity: 1,
        badgeFill: 'var(--h-fg)',
        badgeOpacity: 0.88,
      }
    case 'frontier':
      return {
        fill: 'var(--h-acc)',
        fillOpacity: 0.05,
        stroke: 'var(--h-acc)',
        strokeWidth: 1.6,
        strokeOpacity: 0.9,
        dash: '3 3',
        textFill: 'var(--h-fg)',
        textOpacity: 1,
        opacity: 1,
        badgeFill: 'var(--h-fg)',
        badgeOpacity: 0.88,
      }
    case 'path':
      return {
        fill: '#e0a43e',
        fillOpacity: 0.22,
        stroke: '#e0a43e',
        strokeWidth: 2,
        strokeOpacity: 1,
        textFill: 'var(--h-fg)',
        textOpacity: 1,
        opacity: 1,
        badgeFill: 'var(--h-fg)',
        badgeOpacity: 0.88,
      }
    case 'dimmed':
      return {
        fill: 'var(--h-panel)',
        fillOpacity: 0.5,
        stroke: 'var(--h-bd)',
        strokeWidth: 1.2,
        strokeOpacity: 1,
        textFill: 'var(--h-mut)',
        textOpacity: 0.65,
        opacity: 0.55,
        badgeFill: 'var(--h-mut)',
        badgeOpacity: 0.55,
      }
    default:
      return {
        fill: 'var(--h-panel)',
        fillOpacity: 1,
        stroke: 'var(--h-bd)',
        strokeWidth: 1.4,
        strokeOpacity: 1,
        textFill: 'var(--h-fg)',
        textOpacity: 1,
        opacity: 1,
        badgeFill: 'var(--h-fg)',
        badgeOpacity: 0.9,
      }
  }
}

const placedNodes = computed(() => {
  const pos = positions.value
  return props.nodes.map(node => {
    const p = pos.get(node.id) ?? { x: width.value / 2, y: heightPx.value / 2 }
    const state = props.nodeStates[node.id] ?? 'idle'
    const style = nodeStyle(state)
    const label = node.label ?? node.id
    const badge = props.nodeBadges[node.id]
    const labelSize = label.length > 2 ? fontSize.value - 1.5 : fontSize.value
    return {
      node,
      id: node.id,
      x: p.x,
      y: p.y,
      label,
      labelSize,
      labelY: p.y + (badge ? (compact.value ? -3.5 : -4.5) : labelSize * 0.35),
      state,
      style,
      badge,
      badgeY: p.y + (compact.value ? 10 : 11),
    }
  })
})

interface EdgeLayout {
  edge: GraphEdge
  key: string
  state: EdgeState
  x1: number
  y1: number
  x2: number
  y2: number
  labelX: number
  labelY: number
  label: string
  stroke: string
  strokeOpacity: number
  strokeWidth: number
  dash?: string
  marker: string
  labelFill: string
  labelOpacity: number
}

function edgeStyle(state: EdgeState): { stroke: string, strokeOpacity: number, strokeWidth: number, dash?: string, marker: string, labelFill: string, labelOpacity: number } {
  switch (state) {
    case 'active':
      return { stroke: 'var(--h-acc)', strokeOpacity: 1, strokeWidth: 2, marker: 'active', labelFill: 'var(--h-acc)', labelOpacity: 1 }
    case 'chosen':
      return { stroke: '#e0a43e', strokeOpacity: 1, strokeWidth: 2.2, marker: 'chosen', labelFill: '#e0a43e', labelOpacity: 1 }
    case 'rejected':
      return { stroke: '#d65f7c', strokeOpacity: 0.65, strokeWidth: 1.4, dash: '4 3', marker: 'rejected', labelFill: '#d65f7c', labelOpacity: 0.85 }
    case 'dimmed':
      return { stroke: 'var(--h-mut)', strokeOpacity: 0.22, strokeWidth: 1.1, marker: 'dimmed', labelFill: 'var(--h-mut)', labelOpacity: 0.25 }
    default:
      return { stroke: 'var(--h-mut)', strokeOpacity: 0.65, strokeWidth: 1.4, marker: 'idle', labelFill: 'var(--h-fg)', labelOpacity: 0.88 }
  }
}

const placedEdges = computed<EdgeLayout[]>(() => {
  const pos = positions.value
  const r = nodeRadius.value
  const out: EdgeLayout[] = []
  for (const edge of props.edges) {
    const a = pos.get(edge.from)
    const b = pos.get(edge.to)
    if (!a || !b) continue
    const dx = b.x - a.x
    const dy = b.y - a.y
    const len = Math.hypot(dx, dy)
    if (len < 1) continue
    const ux = dx / len
    const uy = dy / len
    const x1 = a.x + ux * (r + 1.5)
    const y1 = a.y + uy * (r + 1.5)
    const x2 = b.x - ux * (r + (props.directed ? 3 : 1.5))
    const y2 = b.y - uy * (r + (props.directed ? 3 : 1.5))
    const rawLabel = edge.label ?? (edge.weight !== undefined ? String(edge.weight) : '')
    const normalOffset = rawLabel ? 10 : 0
    const state = props.edgeStates[edgeKey(edge)] ?? 'idle'
    const style = edgeStyle(state)
    out.push({
      edge,
      key: edgeKey(edge),
      state,
      x1,
      y1,
      x2,
      y2,
      labelX: (x1 + x2) / 2 - uy * normalOffset,
      labelY: (y1 + y2) / 2 + ux * normalOffset + 3,
      label: rawLabel,
      stroke: style.stroke,
      strokeOpacity: style.strokeOpacity,
      strokeWidth: style.strokeWidth,
      dash: style.dash,
      marker: style.marker,
      labelFill: style.labelFill,
      labelOpacity: style.labelOpacity,
    })
  }
  return out
})

const uid = `ng-${Math.random().toString(36).slice(2, 9)}`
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
          v-for="stateName in ['idle', 'active', 'chosen', 'rejected', 'dimmed']"
          :id="`${uid}-arrow-${stateName}`"
          :key="stateName"
          viewBox="0 0 10 10"
          markerWidth="9"
          markerHeight="9"
          refX="9"
          refY="5"
          orient="auto"
          markerUnits="userSpaceOnUse"
        >
          <path
            d="M0 0 L10 5 L0 10 Z"
            :fill="stateName === 'active' ? 'var(--h-acc)' : stateName === 'chosen' ? '#e0a43e' : stateName === 'rejected' ? '#d65f7c' : 'var(--h-mut)'"
            :fill-opacity="stateName === 'dimmed' ? 0.25 : stateName === 'rejected' ? 0.75 : stateName === 'idle' ? 0.85 : 1"
          />
        </marker>
      </defs>

      <g>
        <template v-for="edge in placedEdges" :key="`edge-${edge.key}`">
          <line
            class="ng-edge"
            :x1="edge.x1"
            :y1="edge.y1"
            :x2="edge.x2"
            :y2="edge.y2"
            :stroke="edge.stroke"
            :stroke-opacity="edge.strokeOpacity"
            :stroke-width="edge.strokeWidth"
            :stroke-dasharray="edge.dash"
            stroke-linecap="round"
            :marker-end="directed ? `url(#${uid}-arrow-${edge.marker})` : undefined"
          />
        </template>
      </g>

      <g>
        <template v-for="edge in placedEdges" :key="`weight-${edge.key}`">
          <text
            v-if="edge.label"
            :x="edge.labelX"
            :y="edge.labelY"
            text-anchor="middle"
            :fill="edge.labelFill"
            :fill-opacity="edge.labelOpacity"
            :font-size="compact ? 9.5 : 10"
            font-weight="600"
            stroke="var(--h-panel)"
            stroke-width="3"
            stroke-linejoin="round"
            paint-order="stroke"
          >
            {{ edge.label }}
          </text>
        </template>
      </g>

      <g>
        <template v-for="item in placedNodes" :key="`node-${item.id}`">
          <g :opacity="item.style.opacity">
            <circle
              v-if="item.state === 'active'"
              :cx="item.x"
              :cy="item.y"
              :r="nodeRadius + 4"
              fill="none"
              stroke="var(--h-acc)"
              stroke-width="1.5"
              stroke-opacity="0.4"
            />
            <circle
              class="ng-node"
              :cx="item.x"
              :cy="item.y"
              :r="nodeRadius"
              :fill="item.style.fill"
              :fill-opacity="item.style.fillOpacity"
              :stroke="item.style.stroke"
              :stroke-width="item.style.strokeWidth"
              :stroke-opacity="item.style.strokeOpacity"
              :stroke-dasharray="item.style.dash"
            />
            <text
              :x="item.x"
              :y="item.labelY"
              text-anchor="middle"
              :fill="item.style.textFill"
              :fill-opacity="item.style.textOpacity"
              :font-size="item.labelSize"
              font-weight="600"
            >
              {{ item.label }}
            </text>
            <text
              v-if="item.badge"
              :x="item.x"
              :y="item.badgeY"
              text-anchor="middle"
              :fill="item.style.badgeFill"
              :fill-opacity="item.style.badgeOpacity"
              :font-size="compact ? 9.5 : 10"
              font-weight="600"
            >
              {{ item.badge }}
            </text>
          </g>
        </template>
      </g>
    </svg>
  </div>
</template>

<style scoped>
.ng-edge {
  transition: stroke 0.25s ease, stroke-opacity 0.25s ease, stroke-width 0.25s ease;
}
.ng-node {
  transition: fill 0.25s ease, fill-opacity 0.25s ease, stroke 0.25s ease, stroke-width 0.25s ease;
}
</style>
