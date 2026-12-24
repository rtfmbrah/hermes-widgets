<script setup lang="ts">
import { computed, onBeforeUnmount, ref, useId, watch } from 'vue'
import { LoaderCircle, Search, X } from '@lucide/vue'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { searchPlaces } from './services'
import type { MapMarker, MapPlace, MapPoint } from './types'

const props = defineProps<{ label: string; placeholder: string; badge?: 'A' | 'B'; limit?: number; searchCenter?: () => MapPoint; suggestionTarget?: HTMLElement; areaSearch?: boolean; restoredQuery?: string }>()
const emit = defineEmits<{ submit: [query: string, selected?: MapMarker]; edit: [query: string] }>()
const place = defineModel<MapPlace | undefined>()
const id = useId()
const field = ref<HTMLDivElement>()
const query = ref('')
const open = ref(false)
const active = ref(-1)
const results = ref<MapMarker[]>([])
const state = ref<'idle' | 'loading' | 'ready' | 'error'>('idle')
let request: AbortController | undefined
let timer: ReturnType<typeof setTimeout> | undefined
const canSearch = computed(() => query.value.trim().length >= 2 && !place.value)
const allPlaces = computed(() => props.areaSearch && canSearch.value)
const optionCount = computed(() => results.value.length + Number(allPlaces.value))
const expanded = computed(() => open.value && (allPlaces.value || state.value !== 'idle'))

watch(place, (value, previous) => {
  if (!value && query.value !== previous?.name) return
  query.value = value?.name ?? props.restoredQuery ?? ''
  reset()
}, { immediate: true })

function cancel() {
  clearTimeout(timer)
  request?.abort()
  request = undefined
}

function reset() {
  cancel()
  results.value = []
  state.value = 'idle'
  active.value = -1
  open.value = false
}

function update(value: string | number) {
  const text = String(value)
  if (text === query.value) return
  reset()
  query.value = text
  place.value = undefined
  emit('edit', text)
  if (!canSearch.value) return
  open.value = true
  state.value = 'loading'
  timer = setTimeout(() => void search(), 275)
}

async function search() {
  cancel()
  open.value = true
  state.value = 'loading'
  const controller = new AbortController()
  request = controller
  try {
    const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(12000)])
    const center = props.searchCenter?.()
    const matches = await searchPlaces(query.value, signal, center)
    if (controller.signal.aborted) return
    results.value = matches.slice(0, props.limit ?? matches.length)
    state.value = 'ready'
  } catch {
    if (!controller.signal.aborted) state.value = 'error'
  } finally {
    if (request === controller) request = undefined
  }
}

function focusInput() {
  field.value?.querySelector('input')?.focus({ preventScroll: true })
}

function submit(result?: MapMarker) {
  query.value = result?.name ?? query.value.trim()
  focusInput()
  reset()
  emit('submit', query.value, result)
}

function choose(result: MapMarker) {
  if (props.areaSearch) {
    submit(result)
    return
  }
  place.value = result
  query.value = result.name
  reset()
  focusInput()
}

function keydown(event: KeyboardEvent) {
  if (event.isComposing) return
  if (event.key === 'Escape' && expanded.value) {
    reset()
    event.preventDefault()
  } else if (event.key === 'Enter') {
    const index = allPlaces.value ? active.value - 1 : Math.max(0, active.value)
    const result = expanded.value ? results.value[index] : undefined
    if (result) choose(result)
    else if (allPlaces.value) submit()
    event.preventDefault()
  } else if (['ArrowDown', 'ArrowUp'].includes(event.key) && optionCount.value) {
    open.value = true
    const direction = event.key === 'ArrowDown' ? 1 : -1
    active.value = active.value < 0 && direction < 0 ? optionCount.value - 1
      : (active.value + direction + optionCount.value) % optionCount.value
    event.preventDefault()
  }
}

function onBlur(event: FocusEvent) {
  if (!(event.currentTarget as HTMLElement).contains(event.relatedTarget as Node | null)) open.value = false
}

onBeforeUnmount(reset)
</script>

<template>
  <div ref="field" class="relative min-w-0" @focusout="onBlur">
    <div class="relative">
      <span aria-hidden="true" class="pointer-events-none absolute inset-y-0 left-0 grid w-9 place-items-center text-xs font-semibold text-muted-foreground">
        <template v-if="badge">{{ badge }}</template>
        <Search v-else class="size-4" />
      </span>
      <Input
        :id="id" :model-value="query" :aria-label="props.label" :placeholder="placeholder"
        class="h-11 truncate pr-11 pl-9 text-base text-foreground @min-[620px]:text-[13px]"
        role="combobox" autocomplete="off" enterkeyhint="done" aria-autocomplete="list"
        aria-haspopup="listbox" :aria-expanded="expanded" :aria-controls="`${id}-results`"
        :aria-activedescendant="expanded && active >= 0 ? `${id}-option-${active}` : undefined"
        @update:model-value="update" @keydown="keydown" @focus="open = canSearch && state !== 'idle'"
      />
      <slot name="action" :clear="() => { update(''); focusInput() }">
        <Button v-if="query" type="button" variant="ghost" size="icon" class="absolute top-0 right-0 size-11 text-muted-foreground"
          :aria-label="`Clear ${label.toLowerCase()}`" title="Clear" @click="update(''); focusInput()">
          <X aria-hidden="true" />
        </Button>
      </slot>
    </div>
    <Teleport v-if="suggestionTarget && expanded" :to="suggestionTarget">
      <div class="pointer-events-auto overflow-hidden rounded-lg border border-border bg-card text-foreground shadow-sm">
        <ul :id="`${id}-results`" role="listbox" :aria-label="`${label} suggestions`" :aria-busy="state === 'loading'">
          <li v-if="allPlaces" :id="`${id}-option-0`" role="option" :aria-selected="active === 0"
            class="grid min-h-11 cursor-pointer content-center border-b border-border px-3 py-1 text-[13px] font-medium hover:bg-accent"
            :class="active === 0 && 'bg-accent text-accent-foreground'" @mousedown.prevent @click="submit()">
            <span class="truncate">Search all places for “{{ query.trim() }}”</span>
          </li>
          <li v-for="(result, index) in results" :id="`${id}-option-${index + Number(allPlaces)}`" :key="result.id" role="option"
            :aria-selected="active === index + Number(allPlaces)"
            class="grid min-h-11 cursor-pointer content-center gap-0.5 px-3 py-1 text-[13px] leading-tight hover:bg-accent"
            :class="active === index + Number(allPlaces) && 'bg-accent text-accent-foreground'"
            @mousedown.prevent @click="choose(result)">
            <span class="truncate font-medium">{{ result.name }}</span>
            <span v-if="result.address" class="truncate text-xs text-muted-foreground">{{ result.address }}</span>
          </li>
        </ul>
        <p v-if="state === 'loading'" class="flex items-center gap-2 p-3 text-sm text-muted-foreground" role="status">
          <LoaderCircle class="size-4 shrink-0 motion-safe:animate-spin" aria-hidden="true" />Searching…
        </p>
        <p v-else-if="state === 'error'" class="px-3 py-3 text-sm" role="status">{{ areaSearch ? 'Suggestions unavailable.' : 'Search unavailable. Try again.' }}</p>
        <p v-else-if="state === 'ready' && !optionCount" class="px-3 py-3 text-sm text-muted-foreground" role="status">No places found.</p>
        <span v-else-if="state === 'ready'" class="sr-only" role="status">{{ optionCount }} results. Use the arrow keys to browse.</span>
      </div>
    </Teleport>
  </div>
</template>