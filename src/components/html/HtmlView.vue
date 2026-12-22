<script setup lang="ts">
import { computed, ref, watch, type Component } from 'vue'
import { Code, Download, Eye } from '@lucide/vue'
import { Button } from '@/components/ui/button'
import SegmentedControl from '@/components/controls/SegmentedControl.vue'
import { highlightHtmlLines } from './highlight'

type ViewMode = 'preview' | 'code'

const props = withDefaults(defineProps<{
  html: string
  filename?: string
  title?: string
  lead?: string
  showHeader?: boolean
  height?: number | string
  initialView?: ViewMode
  allowSameOrigin?: boolean
}>(), {
  filename: 'view.html',
  title: 'HTML View',
  lead: '',
  showHeader: true,
  height: 420,
  initialView: 'preview',
  allowSameOrigin: false,
})

const view = ref<ViewMode>(props.initialView)
const viewOptions: ReadonlyArray<{ value: ViewMode, label: string, icon: Component }> = [
  { value: 'preview', label: 'Preview', icon: Eye },
  { value: 'code', label: 'Code', icon: Code },
]

const frameHeight = computed(() => typeof props.height === 'number' ? `${props.height}px` : props.height)
const lines = computed(() => highlightHtmlLines(props.html))
const sandbox = computed(() => [
  'allow-scripts',
  'allow-forms',
  'allow-modals',
  'allow-popups',
  'allow-popups-to-escape-sandbox',
  'allow-downloads',
  'allow-pointer-lock',
  'allow-presentation',
  ...(props.allowSameOrigin ? ['allow-same-origin'] : []),
].join(' '))
const downloadLabel = computed(() => {
  const requested = props.filename.trim() || 'view.html'
  return /\.html?$/i.test(requested) ? requested : `${requested}.html`
})

watch(() => props.initialView, (next) => {
  view.value = next
})

function downloadHtml() {
  const blob = new Blob([props.html], { type: 'text/html;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = downloadLabel.value
  link.rel = 'noopener'
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}
</script>

<template>
  <section class="min-w-0">
    <header v-if="showHeader" class="mb-3">
      <h2 class="hw-title">
        {{ title }}
      </h2>
      <p v-if="lead" class="hw-lead">
        {{ lead }}
      </p>
    </header>

    <div class="flex flex-wrap items-center gap-2">
      <SegmentedControl
        v-model="view"
        :options="viewOptions"
        aria-label="View mode"
      />
      <Button
        variant="outline"
        size="sm"
        :title="`Download ${downloadLabel}`"
        @click="downloadHtml"
      >
        <Download class="size-3.5" aria-hidden="true" />
        Download
      </Button>
    </div>

    <div
      class="relative mt-3 overflow-hidden rounded-[10px] border border-border bg-card"
      :style="{ height: frameHeight }"
    >
      <iframe
        v-show="view === 'preview'"
        :srcdoc="html"
        :title="`${title || 'HTML'} preview`"
        class="absolute inset-0 block h-full w-full border-0 bg-white"
        :sandbox="sandbox"
        allow="autoplay; fullscreen; gamepad; picture-in-picture; clipboard-read; clipboard-write"
        allowfullscreen
        referrerpolicy="no-referrer"
      />
      <pre
        v-show="view === 'code'"
        class="html-code absolute inset-0 m-0 overflow-auto bg-muted/40 p-3 font-mono text-[11px] leading-5 text-foreground selection:bg-primary/25"
      ><code><span v-for="(line, index) in lines" :key="index" class="html-code-line" v-html="line || ' '" /></code></pre>
    </div>
  </section>
</template>

<style scoped>
.html-code {
  tab-size: 2;
}

.html-code code {
  counter-reset: line;
}

.html-code-line {
  display: block;
  min-height: 1.25rem;
  padding-left: 2.75rem;
  text-indent: -2.75rem;
  white-space: pre;
}

.html-code-line::before {
  display: inline-block;
  width: 2rem;
  margin-right: 0.75rem;
  color: var(--h-mut);
  content: counter(line);
  counter-increment: line;
  text-align: right;
  user-select: none;
}

.html-code :deep(.hljs-tag),
.html-code :deep(.hljs-name),
.html-code :deep(.hljs-selector-tag),
.html-code :deep(.hljs-doctag) {
  color: var(--h-acc);
}

.html-code :deep(.hljs-keyword) {
  color: color-mix(in oklab, var(--h-acc) 70%, var(--h-fg));
  color: oklch(from var(--h-acc) l c calc(h + 100));
}

.html-code :deep(.hljs-attr),
.html-code :deep(.hljs-attribute),
.html-code :deep(.hljs-property),
.html-code :deep(.hljs-selector-class),
.html-code :deep(.hljs-selector-id) {
  color: color-mix(in oklab, var(--h-acc) 62%, var(--h-fg));
  color: oklch(from var(--h-acc) l c calc(h + 65));
}

.html-code :deep(.hljs-string),
.html-code :deep(.hljs-regexp),
.html-code :deep(.hljs-number),
.html-code :deep(.hljs-literal),
.html-code :deep(.hljs-built_in),
.html-code :deep(.hljs-type) {
  color: color-mix(in oklab, var(--h-acc) 28%, var(--h-fg));
  color: oklch(from var(--h-acc) l c calc(h + 150));
}

.html-code :deep(.hljs-comment),
.html-code :deep(.hljs-quote),
.html-code :deep(.hljs-punctuation) {
  color: var(--h-mut);
}

.html-code :deep(.hljs-title),
.html-code :deep(.hljs-variable),
.html-code :deep(.hljs-params) {
  color: var(--h-fg);
}
</style>
