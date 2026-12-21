<script setup lang="ts">
import { computed, reactive } from 'vue'
import { Slider } from '@/components/ui/slider'
import Formula from '@/components/math/Formula.vue'
import MatrixTransform from '@/components/math/MatrixTransform.vue'

type Entry = 'a' | 'b' | 'c' | 'd'

const entries = reactive<Record<Entry, number>>({ a: 1, b: -0.5, c: 0.5, d: 1 })

const fields: { key: Entry }[] = [
  { key: 'a' },
  { key: 'b' },
  { key: 'c' },
  { key: 'd' },
]

function fmt(v: number) {
  return (Math.abs(v) < 0.005 ? 0 : v).toFixed(2)
}

function setEntry(key: Entry, values: number[] | undefined) {
  const value = values?.[0]
  if (value !== undefined) entries[key] = value
}

const matrix = computed<[number, number, number, number]>(() => [entries.a, entries.b, entries.c, entries.d])
const determinant = computed(() => entries.a * entries.d - entries.b * entries.c)

const matrixTex = computed(
  () => `A = \\begin{pmatrix} ${fmt(entries.a)} & ${fmt(entries.b)} \\\\ ${fmt(entries.c)} & ${fmt(entries.d)} \\end{pmatrix}`,
)

const plotLabel = computed(
  () => `Linear transformation with matrix [[${fmt(entries.a)}, ${fmt(entries.b)}], [${fmt(entries.c)}, ${fmt(entries.d)}]], determinant ${fmt(determinant.value)}`,
)

const detStyle = computed(() => {
  if (Math.abs(determinant.value) < 0.05) return { color: '#d65f7c', borderColor: 'color-mix(in srgb, #d65f7c 50%, transparent)' }
  if (determinant.value < 0) return { color: '#e0a43e', borderColor: 'color-mix(in srgb, #e0a43e 50%, transparent)' }
  return { color: 'var(--h-acc)', borderColor: 'color-mix(in srgb, var(--h-acc) 45%, transparent)' }
})
</script>

<template>
  <div class="hw-scope @container p-4 pb-3">
    <div>
      <h2 class="text-[15px] font-semibold">
        Matrix Transform
      </h2>
      <p class="mt-0.5 text-xs text-muted-foreground">
        Move the entries of a 2×2 matrix and watch the grid follow
      </p>
    </div>

    <div class="mt-3 grid grid-cols-1 items-center gap-4 @min-[560px]:grid-cols-[220px_minmax(0,1fr)]">
      <div class="mx-auto w-full max-w-[230px] @min-[560px]:mx-0">
        <MatrixTransform :matrix="matrix" :label="plotLabel" />
      </div>

      <div class="min-w-0">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <Formula :tex="matrixTex" inline class="text-[13px]" />
          <span
            class="rounded-full border px-2 py-0.5 font-mono text-[11px] font-medium tabular-nums"
            :style="detStyle"
          >
            det {{ fmt(determinant) }}
          </span>
        </div>

        <div class="mt-3 grid grid-cols-2 gap-x-4 gap-y-2.5">
          <div v-for="f in fields" :key="f.key">
            <div class="flex items-baseline justify-between gap-2">
              <span class="font-serif text-[12px] italic text-muted-foreground">
                {{ f.key }}
              </span>
              <span class="font-mono text-[11px] tabular-nums">{{ fmt(entries[f.key]) }}</span>
            </div>
            <Slider
              class="mt-1.5"
              :model-value="[entries[f.key]]"
              :min="-2"
              :max="2"
              :step="0.25"
              :aria-label="`Matrix entry ${f.key}`"
              @update:model-value="(v) => setEntry(f.key, v)"
            />
          </div>
        </div>

        <p class="mt-3 text-[10.5px] leading-snug text-muted-foreground">
          <span class="font-medium" :style="{ color: 'var(--h-acc)' }">e₁′</span> is column 1,
          <span class="font-medium" :style="{ color: '#2fa36b' }">e₂′</span> is column 2.
          det &lt; 0 flips orientation, det = 0 collapses the plane.
        </p>
      </div>
    </div>
  </div>
</template>
