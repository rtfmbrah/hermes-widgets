<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { ChevronRight } from '@lucide/vue'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { widgetGroupOrder, widgets } from '@/widgets/registry'
import type { WidgetGroup } from '@/widgets/registry'

type Theme = 'light' | 'dark'
type FrameWidth = 'auto' | '360'

const params = new URLSearchParams(location.search)

const activeSlug = ref(
  widgets.find(w => w.slug === params.get('widget'))?.slug ?? widgets[0]!.slug,
)
const theme = ref<Theme>(params.get('theme') === 'dark' ? 'dark' : 'light')
const width = ref<FrameWidth>(params.get('width') === '360' ? '360' : 'auto')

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
  if (value === 'auto' || value === '360')
    width.value = value
}
</script>

<template>
  <div
    class="hw-scope grid h-dvh min-h-0 grid-cols-1 grid-rows-[auto_minmax(0,1fr)] overflow-hidden font-sans md:grid-cols-[252px_minmax(0,1fr)] md:grid-rows-1"
    :style="shellStyle"
  >
    <aside class="flex max-h-[46dvh] min-h-0 flex-col overflow-hidden border-b border-border md:max-h-none md:border-r md:border-b-0">
      <div class="flex h-14 shrink-0 items-center justify-between gap-2 border-b border-border px-4">
        <div class="min-w-0">
          <div class="truncate text-[13px] font-semibold">
            Widget Workshop
          </div>
          <div class="truncate text-[11px] text-muted-foreground">
            Local component previews
          </div>
        </div>
        <span class="shrink-0 rounded-md border border-border px-1.5 py-0.5 font-mono text-[10px] tabular-nums text-muted-foreground">
          {{ widgets.length }}
        </span>
      </div>

      <nav class="showcase-scroll min-h-0 flex-1 overflow-y-auto px-2 py-2.5" aria-label="Widget groups">
        <div v-for="group in groups" :key="group.group" class="mb-1 last:mb-0">
          <button
            type="button"
            class="flex h-8 w-full items-center justify-between gap-2 rounded-lg px-2 text-left text-[11.5px] font-medium text-muted-foreground transition-colors hover:bg-secondary/60 hover:text-foreground"
            :aria-expanded="openGroups[group.group]"
            @click="toggleGroup(group.group)"
          >
            <span class="truncate">{{ group.group }}</span>
            <span class="flex shrink-0 items-center gap-1.5">
              <span class="text-[10.5px] tabular-nums opacity-70">{{ group.items.length }}</span>
              <ChevronRight
                class="h-3.5 w-3.5 transition-transform duration-150"
                :class="openGroups[group.group] ? 'rotate-90' : ''"
              />
            </span>
          </button>

          <div v-show="openGroups[group.group]" class="mt-0.5 ml-2 space-y-0.5 border-l border-border py-0.5 pl-1.5">
            <button
              v-for="w in group.items"
              :key="w.slug"
              type="button"
              class="flex w-full flex-col items-start gap-0.5 rounded-lg px-2 py-1.5 text-left transition-colors"
              :class="w.slug === activeSlug ? 'bg-secondary text-foreground' : 'text-muted-foreground hover:bg-secondary/60 hover:text-foreground'"
              @click="activeSlug = w.slug"
            >
              <span class="text-[12px] leading-tight font-medium">{{ w.title }}</span>
              <span class="font-mono text-[10px] leading-tight opacity-70">{{ w.slug }}</span>
            </button>
          </div>
        </div>
      </nav>
    </aside>

    <main class="flex min-h-0 min-w-0 flex-col overflow-hidden">
      <div class="flex min-h-14 shrink-0 flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-2 md:px-6">
        <div class="min-w-0">
          <div class="truncate text-[13.5px] font-semibold">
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
            <ToggleGroupItem value="auto">
              Auto
            </ToggleGroupItem>
            <ToggleGroupItem value="360">
              360 px
            </ToggleGroupItem>
          </ToggleGroup>
        </div>
      </div>

      <div ref="scrollRef" class="showcase-scroll min-h-0 flex-1 overflow-y-auto">
        <div
          class="mx-auto flex w-full flex-col px-4 py-4 md:px-6 md:py-5"
          :class="width === '360' ? 'max-w-[426px]' : ''"
        >
          <div
            class="w-full rounded-xl border border-border p-2"
            :style="{ background: palette.frameBg }"
          >
            <component :is="active.component" :key="active.slug" class="panel-swap" />
          </div>

          <div class="mt-2 flex items-center justify-between gap-3 px-1 font-mono text-[10.5px] text-muted-foreground">
            <span class="truncate">dist/widgets/{{ active.slug }}.html</span>
            <span class="shrink-0">{{ width === '360' ? '360 px' : 'Auto' }}</span>
          </div>
        </div>
      </div>
    </main>
  </div>
</template>
