<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { widgetGroupOrder, widgets } from '@/widgets/registry'
import type { WidgetGroup } from '@/widgets/registry'

type Theme = 'light' | 'dark'
type FrameWidth = '960' | '360'

const params = new URLSearchParams(location.search)

const activeSlug = ref(
  widgets.find(w => w.slug === params.get('widget'))?.slug ?? widgets[0]!.slug,
)
const theme = ref<Theme>(params.get('theme') === 'dark' ? 'dark' : 'light')
const width = ref<FrameWidth>(params.get('width') === '360' ? '360' : '960')

watch([theme, width, activeSlug], () => {
  const q = new URLSearchParams({ theme: theme.value, width: width.value, widget: activeSlug.value })
  history.replaceState(null, '', `?${q}`)
})

const active = computed(() => widgets.find(w => w.slug === activeSlug.value) ?? widgets[0]!)

const groups = computed(() => widgetGroupOrder.map(group => ({
  group,
  items: widgets.filter(widget => widget.group === group),
})).filter(group => group.items.length > 0))

const openGroups = ref<Record<string, boolean>>({})
for (const group of widgetGroupOrder) {
  openGroups.value[group] = group === active.value.group
}

const scrollRef = ref<HTMLDivElement | null>(null)

watch(activeSlug, () => {
  openGroups.value[active.value.group] = true
  scrollRef.value?.scrollTo({ top: 0 })
})

function toggleGroup(group: WidgetGroup) {
  openGroups.value[group] = !openGroups.value[group]
}

const palettes = {
  light: {
    appBg: '#eef0f4',
    frameBg: '#ffffff',
    '--foreground': '#1c1d21',
    '--muted-foreground': '#6b7280',
    '--accent': '#5b7cfa',
    '--border': '#d8dce3',
    '--card': '#f6f7f9',
  },
  dark: {
    appBg: '#0e0f11',
    frameBg: '#16181c',
    '--foreground': '#e8e9ec',
    '--muted-foreground': '#9aa0aa',
    '--accent': '#6b8afd',
    '--border': '#33363d',
    '--card': '#1c1e22',
  },
} as const

const palette = computed(() => palettes[theme.value])

const shellStyle = computed(() => ({
  background: palette.value.appBg,
  '--foreground': palette.value['--foreground'],
  '--muted-foreground': palette.value['--muted-foreground'],
  '--accent': palette.value['--accent'],
  '--border': palette.value['--border'],
  '--card': palette.value['--card'],
}))

function setTheme(value: unknown) {
  if (value === 'light' || value === 'dark')
    theme.value = value
}

function setWidth(value: unknown) {
  if (value === '960' || value === '360')
    width.value = value
}
</script>

<template>
  <div
    class="hw-scope grid h-dvh min-h-0 grid-cols-1 grid-rows-[auto_minmax(0,1fr)] overflow-hidden font-sans md:grid-cols-[252px_minmax(0,1fr)] md:grid-rows-1"
    :style="shellStyle"
  >
    <aside class="flex max-h-[46dvh] min-h-0 flex-col overflow-hidden border-b border-border md:max-h-none md:border-r md:border-b-0">
      <div class="shrink-0 px-4 pt-4 pb-2">
        <div class="text-sm font-semibold">
          Widget Workshop
        </div>
        <div class="mt-0.5 text-[11.5px] text-muted-foreground">
          Vue · shadcn-vue · HMR
        </div>
      </div>

      <nav class="showcase-scroll min-h-0 flex-1 overflow-y-auto px-2 pb-2" aria-label="Widget groups">
        <div v-for="group in groups" :key="group.group" class="mb-1">
          <button
            type="button"
            class="flex w-full items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-left text-[10.5px] font-semibold tracking-[0.07em] text-muted-foreground uppercase transition-colors hover:bg-secondary/60 hover:text-foreground"
            :aria-expanded="openGroups[group.group]"
            @click="toggleGroup(group.group)"
          >
            <span class="truncate">{{ group.group }}</span>
            <span class="flex shrink-0 items-center gap-1.5">
              <span class="text-[10px] font-medium tracking-normal normal-case opacity-60">{{ group.items.length }}</span>
              <svg
                viewBox="0 0 16 16"
                class="h-3.5 w-3.5 transition-transform duration-150"
                :class="openGroups[group.group] ? 'rotate-90' : ''"
                fill="none"
                stroke="currentColor"
                stroke-width="1.6"
                stroke-linecap="round"
                stroke-linejoin="round"
                aria-hidden="true"
              >
                <path d="M6 3.5 10.5 8 6 12.5" />
              </svg>
            </span>
          </button>

          <div v-show="openGroups[group.group]" class="mt-0.5 ml-1.5 space-y-0.5 border-l border-border pl-1.5">
            <button
              v-for="w in group.items"
              :key="w.slug"
              type="button"
              class="flex w-full flex-col items-start gap-0.5 rounded-lg px-2 py-1.5 text-left transition-colors"
              :class="w.slug === activeSlug ? 'bg-secondary text-foreground' : 'text-muted-foreground hover:bg-secondary/60 hover:text-foreground'"
              @click="activeSlug = w.slug"
            >
              <span class="text-[12.5px] font-medium leading-tight">{{ w.title }}</span>
              <span class="text-[10.5px] leading-tight opacity-75">{{ w.slug }}</span>
            </button>
          </div>
        </div>
      </nav>

      <div class="shrink-0 border-t border-border px-4 py-2.5 text-[11px] text-muted-foreground">
        Changes in src/widgets/ appear immediately.
      </div>
    </aside>

    <main class="flex min-h-0 min-w-0 flex-col overflow-hidden">
      <div class="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3">
        <div class="min-w-0">
          <div class="truncate text-sm font-semibold">
            {{ active.title }}
          </div>
          <div class="truncate text-[11.5px] text-muted-foreground">
            {{ active.lead }}
          </div>
        </div>

        <div class="flex flex-wrap items-center gap-2">
          <ToggleGroup
            type="single"
            :model-value="theme"
            variant="outline"
            size="sm"
            aria-label="Theme"
            @update:model-value="setTheme"
          >
            <ToggleGroupItem value="light">
              Light
            </ToggleGroupItem>
            <ToggleGroupItem value="dark">
              Dark
            </ToggleGroupItem>
          </ToggleGroup>

          <ToggleGroup
            type="single"
            :model-value="width"
            variant="outline"
            size="sm"
            aria-label="Width"
            @update:model-value="setWidth"
          >
            <ToggleGroupItem value="960">
              960 px
            </ToggleGroupItem>
            <ToggleGroupItem value="360">
              360 px
            </ToggleGroupItem>
          </ToggleGroup>
        </div>
      </div>

      <div ref="scrollRef" class="showcase-scroll min-h-0 flex-1 overflow-y-auto">
        <div class="flex justify-center p-4">
          <div
            class="w-full transition-[max-width] duration-200 ease-out"
            :style="{ maxWidth: `${width}px` }"
          >
            <div
              class="rounded-xl border border-dashed border-border p-2"
              :style="{ background: palette.frameBg }"
            >
              <component :is="active.component" :key="active.slug" class="panel-swap" />
            </div>
            <div class="mt-2 px-1 text-[11px] text-muted-foreground">
              Export: <code>pnpm export</code> → dist/widgets/{{ active.slug }}.html
            </div>
          </div>
        </div>
      </div>
    </main>
  </div>
</template>
