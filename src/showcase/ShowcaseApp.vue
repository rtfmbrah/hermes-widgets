<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { widgets } from '@/widgets/registry'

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
    class="hw-scope grid min-h-screen grid-cols-1 font-sans md:grid-cols-[232px_1fr]"
    :style="shellStyle"
  >
    <aside class="flex flex-col gap-1 border-b border-border p-3 md:border-b-0 md:border-r">
      <div class="px-2 pt-1 pb-3">
        <div class="text-sm font-semibold">
          Widget-Werkstatt
        </div>
        <div class="mt-0.5 text-[11.5px] text-muted-foreground">
          Vue · shadcn-vue · HMR
        </div>
      </div>

      <button
        v-for="w in widgets"
        :key="w.slug"
        type="button"
        class="flex w-full flex-col items-start gap-0.5 rounded-lg px-2 py-2 text-left transition-colors"
        :class="w.slug === activeSlug ? 'bg-secondary text-foreground' : 'text-muted-foreground hover:bg-secondary/60 hover:text-foreground'"
        @click="activeSlug = w.slug"
      >
        <span class="text-[12.5px] font-medium">{{ w.title }}</span>
        <span class="text-[11px]">{{ w.slug }}</span>
      </button>

      <div class="mt-auto px-2 pt-3 text-[11px] text-muted-foreground">
        Änderungen in src/widgets/ erscheinen sofort.
      </div>
    </aside>

    <main class="flex min-w-0 flex-col">
      <div class="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3">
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
              Hell
            </ToggleGroupItem>
            <ToggleGroupItem value="dark">
              Dunkel
            </ToggleGroupItem>
          </ToggleGroup>

          <ToggleGroup
            type="single"
            :model-value="width"
            variant="outline"
            size="sm"
            aria-label="Breite"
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

      <div class="flex flex-1 justify-center p-4">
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
    </main>
  </div>
</template>
