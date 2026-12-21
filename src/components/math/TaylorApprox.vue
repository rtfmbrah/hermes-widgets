<script setup lang="ts">
import { computed } from 'vue'
import LinePlot from '@/components/chart/LinePlot.vue'

type Term = (t: number) => number

const props = withDefaults(defineProps<{
  f: (x: number) => number
  terms: Term[]
  count?: number
  center?: number
  xDomain?: [number, number]
  yDomain?: [number, number]
  height?: number
  samples?: number
  targetName?: string
  approxName?: string
  showLegend?: boolean
}>(), {
  count: 1,
  center: 0,
  xDomain: () => [-6, 6],
  yDomain: () => [-2.2, 2.2],
  height: 200,
  samples: 420,
  targetName: 'f(x)',
  approxName: 'partial sum',
  showLegend: true,
})

const series = computed(() => {
  const [x0, x1] = props.xDomain
  const n = Math.max(24, Math.round(props.samples))
  const active = props.terms.slice(0, Math.max(0, Math.min(props.count, props.terms.length)))
  const [yLo, yHi] = props.yDomain
  const span = yHi - yLo
  const clampLo = yLo - span * 2
  const clampHi = yHi + span * 2

  const target: Array<[number, number]> = []
  const approx: Array<[number, number]> = []

  for (let i = 0; i <= n; i += 1) {
    const x = x0 + ((x1 - x0) * i) / n
    const t = x - props.center
    const fy = props.f(x)
    target.push([x, Number.isFinite(fy) ? fy : Number.NaN])

    let sum = 0
    let ok = true
    for (const term of active) {
      const value = term(t)
      if (!Number.isFinite(value)) {
        ok = false
        break
      }
      sum += value
    }
    if (!ok) {
      approx.push([x, Number.NaN])
    } else {
      approx.push([x, Math.min(clampHi, Math.max(clampLo, sum))])
    }
  }

  return [
    {
      name: props.targetName,
      color: 'var(--h-mut)',
      points: target,
      width: 1.9,
      dashed: true,
    },
    {
      name: props.approxName,
      color: 'var(--h-acc)',
      points: approx,
      width: 2.3,
    },
  ]
})
</script>

<template>
  <LinePlot
    :series="series"
    :x-domain="xDomain"
    :y-domain="yDomain"
    :height="height"
    :show-legend="showLegend"
  />
</template>
