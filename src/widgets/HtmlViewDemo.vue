<script setup lang="ts">
import HtmlView from '@/components/html/HtmlView.vue'
import demoHtml from './html-view-demo.html?raw'
</script>

<template>
  <div class="hw-scope hw-widget">
    <HtmlView
      :html="demoHtml"
      filename="prism-rush.html"
      title="HTML View"
      lead="Preview, inspect and download a self-contained HTML document"
      :height="430"
    />
  </div>
</template>
