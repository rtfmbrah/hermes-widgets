import { onBeforeUnmount, onMounted, ref } from 'vue'

export interface ElementWidthOptions {
  initialWidth?: number
  minWidth?: number
  initialHeight?: number
  minHeight?: number
}

export function useElementWidth(options: ElementWidthOptions = {}) {
  const {
    initialWidth = 600,
    minWidth = 0,
    initialHeight = 0,
    minHeight = 0,
  } = options
  const measureHeight = options.initialHeight !== undefined

  const host = ref<HTMLDivElement | null>(null)
  const width = ref(initialWidth)
  const height = ref(initialHeight)
  let observer: ResizeObserver | null = null

  onMounted(() => {
    measure()
    const el = host.value
    if (!el) return
    observer = new ResizeObserver(measure)
    observer.observe(el)
    window.addEventListener('resize', measure)
  })

  onBeforeUnmount(() => {
    observer?.disconnect()
    window.removeEventListener('resize', measure)
  })

  function measure() {
    const el = host.value
    if (!el) return
    const w = el.clientWidth
    if (w) width.value = Math.max(minWidth, Math.round(w))
    if (measureHeight) {
      const h = el.clientHeight
      if (h) height.value = Math.max(minHeight, Math.round(h))
    }
  }

  function setHost(el: unknown) {
    host.value = el instanceof HTMLDivElement ? el : null
  }

  return { host, setHost, width, height }
}
