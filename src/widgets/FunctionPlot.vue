<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { Plus, X } from '@lucide/vue'
import LinePlot from '@/components/chart/LinePlot.vue'
import Formula from '@/components/math/Formula.vue'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { formatNumber } from '@/lib/format'
import { compileExpression } from '@/lib/math/expression'

interface Curve {
  id: number
  expr: string
  color: string
  name?: string
}

const palette = ['var(--h-acc)', '#e07a3c', '#3aa87a']
const SAMPLES = 480

const props = withDefaults(defineProps<{
  curves?: Array<{ expr: string, color?: string, name?: string }>
  xMin?: string
  xMax?: string
  editable?: boolean
  showHeader?: boolean
  height?: number
}>(), {
  editable: true,
  showHeader: true,
  height: 178,
})

const defaults: Array<{ expr: string, color?: string, name?: string }> = [
  { expr: '\\sin(x)' },
  { expr: '\\frac{x^2}{8} - 2' },
]
let nextId = 1
const curves = reactive<Curve[]>((props.curves && props.curves.length ? props.curves : defaults).map((c, i) => ({
  id: nextId++,
  expr: c.expr,
  color: c.color ?? palette[i % palette.length]!,
  name: c.name,
})))
const xMin = ref(props.xMin ?? '-10')
const xMax = ref(props.xMax ?? '10')

function parseNumber(text: string): number {
  return Number.parseFloat(text.replace(',', '.').trim())
}

const range = computed(() => {
  const a = parseNumber(xMin.value)
  const b = parseNumber(xMax.value)
  if (!Number.isFinite(a) || !Number.isFinite(b) || a === b)
    return { ok: false as const, message: 'x range needs two distinct numbers.' }
  const lo = Math.min(a, b)
  const hi = Math.max(a, b)
  if (hi - lo > 1e6)
    return { ok: false as const, message: 'x range is too large.' }
  return { ok: true as const, lo, hi }
})

const compiled = computed(() => curves.map(c => ({
  id: c.id,
  raw: c.expr,
  ...compileExpression(c.expr),
})))

const rawCurves = computed(() => {
  if (!range.value.ok) return []
  const { lo, hi } = range.value
  return compiled.value
    .filter(c => c.ok && c.evaluate)
    .map((c) => {
      const evaluate = c.evaluate!
      const pts: Array<[number, number]> = []
      for (let i = 0; i <= SAMPLES; i++) {
        const x = lo + ((hi - lo) * i) / SAMPLES
        let y: number
        try { y = evaluate(x) }
        catch { y = Number.NaN }
        pts.push([x, Number.isFinite(y) ? y : Number.NaN])
      }
      return { id: c.id, raw: c.raw, pts }
    })
})

const yView = computed<[number, number]>(() => {
  const ys: number[] = []
  for (const c of rawCurves.value)
    for (const [, y] of c.pts)
      if (Number.isFinite(y)) ys.push(y)
  if (!ys.length) return [-1, 1]
  ys.sort((a, b) => a - b)
  const quantile = (p: number) => ys[Math.min(ys.length - 1, Math.max(0, Math.floor(p * (ys.length - 1))))]!
  let lo = quantile(0.01)
  let hi = quantile(0.99)
  if (!(hi > lo)) {
    const mid = ys[Math.floor(ys.length / 2)]!
    lo = mid - 1
    hi = mid + 1
  }
  const robust = hi - lo
  const minY = ys[0]!
  const maxY = ys[ys.length - 1]!
  if (minY < lo && minY >= lo - robust * 1.5) lo = minY
  if (maxY > hi && maxY <= hi + robust * 1.5) hi = maxY
  const span = hi - lo
  lo -= span * 0.12
  hi += span * 0.12
  if (lo > 0 && lo < span * 0.6) lo = 0
  if (hi < 0 && hi > -span * 0.6) hi = 0
  return [lo, hi]
})

const plotSeries = computed(() => {
  const [yLo, yHi] = yView.value
  const span = yHi - yLo
  return rawCurves.value.map((c) => {
    const source = curves.find(k => k.id === c.id)
    const color = source?.color ?? palette[0]!
    const points: Array<[number, number]> = []
    let previous: number | null = null
    for (const [x, y] of c.pts) {
      if (!Number.isFinite(y)) {
        points.push([x, Number.NaN])
        previous = null
        continue
      }
      if (previous !== null && Math.abs(y - previous) > span * 1.6)
        points.push([x, Number.NaN])
      const clamped = Math.min(Math.max(y, yLo - span * 2), yHi + span * 2)
      points.push([x, clamped])
      previous = y
    }
    return { name: source?.name ?? c.raw, color, points }
  })
})

function addCurve() {
  if (curves.length >= 3) return
  curves.push({ id: nextId++, expr: '', color: palette[curves.length] ?? palette[0]! })
}

function removeCurve(id: number) {
  if (curves.length <= 1) return
  const index = curves.findIndex(c => c.id === id)
  if (index >= 0) curves.splice(index, 1)
}

const formatAxis = (v: number) => formatNumber(v, 2)

const legendEntries = computed(() => curves
  .map((c, i) => ({ curve: c, i, compiled: compiled.value[i] }))
  .filter(entry => entry.compiled?.ok && entry.curve.expr.trim())
  .map(entry => ({
    id: entry.curve.id,
    color: entry.curve.color,
    name: entry.curve.name,
    expr: entry.curve.expr,
    index: entry.i,
  })))

const FUNCTION_NAMES = 'sin|cos|tan|cot|sec|csc|asin|acos|atan|atan2|sinh|cosh|tanh|exp|ln|log|sqrt|abs|floor|ceil|round|min|max|pow|si|mod'

function previewTex(expr: string) {
  return expr
    .replace(new RegExp(`(?<!\\\\)\\b(${FUNCTION_NAMES})(?=\\s*\\()`, 'g'), '\\operatorname{$1}')
    .replace(/(?<!\\)\b(pi|tau)\b/g, '\\$1')
}
</script>

<template>
  <div class="hw-scope @container p-4 pb-3">
    <h2 v-if="showHeader" class="text-[15px] font-semibold">
      Function Plot
    </h2>
    <p v-if="showHeader" class="mt-0.5 text-xs text-muted-foreground">
      Enter functions as text or LaTeX, e.g. <span class="font-mono text-[11px]">\frac{\sin(x)}{x}</span>, <span class="font-mono text-[11px]">\operatorname{Si}(x)</span> or <span class="font-mono text-[11px]">\int_{0}^{x} \frac{\sin(t)}{t}\,dt</span>. x in radians.
    </p>

    <div v-if="editable" class="mt-2.5 flex flex-col gap-1.5">
      <div v-for="(c, i) in curves" :key="c.id">
        <div class="flex items-center gap-2">
          <span class="inline-block size-2 shrink-0 rounded-full" :style="{ background: c.color }" />
          <span class="shrink-0 whitespace-nowrap font-mono text-[11px] text-muted-foreground">f{{ i + 1 }}(x) =</span>
          <Input
            v-model="c.expr"
            class="h-7 flex-1 font-mono text-xs md:text-xs"
            placeholder="e.g. \sin(x) + x/3"
            spellcheck="false"
          />
          <Button
            v-if="curves.length > 1"
            variant="ghost"
            size="icon-sm"
            aria-label="Remove function"
            @click="removeCurve(c.id)"
          >
            <X />
          </Button>
        </div>
        <div
          v-if="c.expr.trim() && compiled[i]?.ok"
          class="mt-1 flex min-h-[20px] min-w-0 items-center overflow-hidden pl-[76px]"
          aria-hidden="true"
        >
          <Formula :tex="`\\displaystyle ${previewTex(c.expr)}`" inline class="text-[13px]" />
        </div>
        <p v-if="compiled[i] && !compiled[i]!.ok" class="mt-1 pl-[76px] text-[10.5px] text-destructive">
          {{ compiled[i]!.error }}
        </p>
      </div>

      <div class="flex flex-wrap items-center gap-2">
        <Button v-if="curves.length < 3" variant="outline" size="sm" class="h-7" @click="addCurve">
          <Plus /> Add function
        </Button>
        <div class="ml-auto flex items-center gap-1.5 text-[11px] text-muted-foreground">
          <span>x from</span>
          <Input
            v-model="xMin"
            class="h-7 w-[64px] px-1.5 text-center font-mono text-xs md:text-xs"
            inputmode="decimal"
            spellcheck="false"
          />
          <span>to</span>
          <Input
            v-model="xMax"
            class="h-7 w-[64px] px-1.5 text-center font-mono text-xs md:text-xs"
            inputmode="decimal"
            spellcheck="false"
          />
        </div>
      </div>
      <p v-if="!range.ok" class="text-[10.5px] text-destructive">
        {{ range.message }}
      </p>
    </div>

    <div class="mt-2">
      <LinePlot
        :series="plotSeries"
        :x-domain="range.ok ? [range.lo, range.hi] : undefined"
        :y-domain="yView"
        :height="height"
        :x-ticks="6"
        :y-ticks="5"
        :format-x="formatAxis"
        :format-y="formatAxis"
        :show-legend="false"
      />
    </div>

    <div v-if="legendEntries.length" class="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1.5">
      <span
        v-for="entry in legendEntries"
        :key="`legend-${entry.id}`"
        class="inline-flex min-w-0 items-center gap-1.5"
      >
        <span class="inline-block size-2 shrink-0 rounded-full" :style="{ background: entry.color }" />
        <span v-if="entry.name" class="text-[11px] text-muted-foreground">{{ entry.name }}</span>
        <Formula v-else :tex="previewTex(entry.expr)" inline class="text-[12px]" />
      </span>
    </div>
  </div>
</template>
