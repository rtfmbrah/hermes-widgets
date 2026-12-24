<script setup lang="ts">
import { computed, onBeforeUnmount, ref, useId, watch } from 'vue'
import { LoaderCircle, Search, X } from '@lucide/vue'
import { Button } from '@/components/ui/button'
import { searchPlaces } from './services'
import type { MapMarker, MapPlace } from './types'

const props = defineProps<{ label: string; badge: 'A' | 'B' }>()
const place = defineModel<MapPlace | undefined>()
const id = useId()
const input = ref<HTMLInputElement>()
const query = ref('')
const open = ref(false)
const active = ref(-1)
const results = ref<MapMarker[]>([])
const state = ref<'idle' | 'loading' | 'ready' | 'error'>('idle')
let request: AbortController | undefined
const canSearch = computed(() => query.value.trim().length >= 3 && !place.value)
const expanded = computed(() => open.value && state.value !== 'idle')

watch(place, value => {
  if (value) {
    query.value = value.name
    reset()
  }
}, { immediate: true })

function reset() {
  request?.abort()
  results.value = []
  state.value = 'idle'
  active.value = -1
  open.value = false
}

function update(value: string) {
  query.value = value
  place.value = undefined
  reset()
}

async function search() {
  if (!canSearch.value || state.value === 'loading') return
  reset()
  const controller = new AbortController()
  request = controller
  state.value = 'loading'
  open.value = true
  try {
    const matches = await searchPlaces(query.value.trim(), AbortSignal.any([controller.signal, AbortSignal.timeout(12000)]))
    if (controller.signal.aborted) return
    results.value = matches
    state.value = 'ready'
  } catch {
    if (!controller.signal.aborted) state.value = 'error'
  }
}

function choose(result: MapMarker) {
  place.value = result
  reset()
  input.value?.focus()
}

function keydown(event: KeyboardEvent) {
  if (event.isComposing) return
  if (event.key === 'Escape' && expanded.value) {
    open.value = false
    event.preventDefault()
  } else if (event.key === 'Enter') {
    const result = expanded.value ? results.value[active.value] : undefined
    if (result) choose(result)
    else void search()
    event.preventDefault()
  } else if (['ArrowDown', 'ArrowUp'].includes(event.key) && results.value.length) {
    open.value = true
    const direction = event.key === 'ArrowDown' ? 1 : -1
    active.value = active.value < 0 && direction < 0 ? results.value.length - 1
      : (active.value + direction + results.value.length) % results.value.length
    event.preventDefault()
  }
}

function onBlur(event: FocusEvent) {
  if (!(event.currentTarget as HTMLElement).contains(event.relatedTarget as Node | null)) open.value = false
}

onBeforeUnmount(() => request?.abort())
</script>

<template>
  <div class="relative min-w-0" :class="expanded && 'z-20'" @focusout="onBlur">
    <div class="flex h-[46px] min-w-0 items-center rounded-md border border-border bg-background focus-within:ring-2 focus-within:ring-ring">
      <label :for="id" aria-hidden="true" class="grid h-full w-8 shrink-0 place-items-center text-xs font-bold" :class="badge === 'B' && 'text-primary'">{{ badge }}</label>
      <input
        :id="id" ref="input" :value="query" :aria-label="props.label" :placeholder="`${label} address`"
        class="h-full min-w-0 flex-1 truncate bg-transparent text-base text-foreground outline-none @min-[620px]:text-sm"
        role="combobox" autocomplete="off" enterkeyhint="search" aria-autocomplete="none"
        aria-haspopup="listbox" :aria-expanded="expanded" :aria-controls="`${id}-results`"
        :aria-activedescendant="expanded && active >= 0 ? `${id}-option-${active}` : undefined"
        @input="update(($event.target as HTMLInputElement).value)" @keydown="keydown"
      />
      <Button v-if="!place" type="button" variant="ghost" size="icon" class="size-11 shrink-0"
        :aria-label="`Search ${label.toLowerCase()} address`" title="Search address" :disabled="!canSearch || state === 'loading'"
        @click="input?.focus(); search()">
        <LoaderCircle v-if="state === 'loading'" class="animate-spin" aria-hidden="true" />
        <Search v-else aria-hidden="true" />
      </Button>
      <Button v-if="query" type="button" variant="ghost" size="icon" class="size-11 shrink-0 text-muted-foreground"
        :aria-label="`Clear ${label.toLowerCase()} address`" title="Clear address" @click="update(''); input?.focus()">
        <X aria-hidden="true" />
      </Button>
    </div>
    <div v-show="expanded" class="absolute inset-x-0 bottom-full mb-1 rounded-md border border-border bg-popover text-popover-foreground shadow-md">
      <ul :id="`${id}-results`" role="listbox" :aria-label="`${label} address results`" :aria-busy="state === 'loading'">
        <li v-for="(result, index) in results" :id="`${id}-option-${index}`" :key="result.id" role="option"
          :aria-selected="active === index"
          class="grid min-h-11 cursor-pointer content-center gap-0.5 px-3 py-1 text-sm leading-tight hover:bg-accent"
          :class="active === index && 'bg-accent text-accent-foreground'"
          @mousedown.prevent @click="choose(result)">
          <span class="truncate font-medium">{{ result.name }}</span>
          <span class="truncate text-xs text-muted-foreground">{{ result.address }}</span>
        </li>
      </ul>
      <p v-if="state === 'loading'" class="px-3 py-3 text-sm text-muted-foreground" role="status">Searching addresses…</p>
      <p v-else-if="state === 'error'" class="px-3 py-3 text-sm" role="status">Search unavailable. Try again.</p>
      <p v-else-if="state === 'ready' && !results.length" class="px-3 py-3 text-sm text-muted-foreground" role="status">No addresses found.</p>
      <span v-else-if="state === 'ready'" class="sr-only" role="status">{{ results.length }} results. Use the arrow keys to browse.</span>
    </div>
  </div>
</template>
