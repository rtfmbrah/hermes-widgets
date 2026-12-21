<script setup lang="ts">
const drivingAdapters = [
  { name: 'REST controller', flow: 'HTTP → use case' },
  { name: 'CLI / job', flow: 'Batch → use case' },
]

const drivenAdapters = [
  { name: 'Postgres repo', flow: 'implements port' },
  { name: 'HTTP client', flow: 'implements port' },
]
</script>

<template>
  <div class="hw-scope @container p-4 pb-3">
    <h2 class="text-[15px] font-semibold">
      Hexagonal: Ports &amp; Adapters
    </h2>
    <p class="mt-0.5 text-xs text-muted-foreground">
      The core knows the outside world only through interfaces it defines itself.
    </p>

    <div class="mt-3 grid grid-cols-1 items-center gap-x-1 gap-y-1.5 @min-[620px]:grid-cols-[1fr_26px_minmax(200px,250px)_26px_1fr]">
      <div class="flex flex-row flex-wrap gap-2 @min-[620px]:flex-col">
        <h3 class="basis-full text-[11.5px] font-semibold text-muted-foreground @min-[620px]:basis-auto">
          Driving adapters — call inward
        </h3>
        <div
          v-for="(a, i) in drivingAdapters"
          :key="a.name"
          class="rise min-w-[130px] flex-1 rounded-lg border border-border bg-card px-2.5 py-2 @min-[620px]:flex-none"
          :style="{ animationDelay: `${60 + i * 70}ms` }"
        >
          <b class="block text-[12.5px] font-semibold">{{ a.name }}</b>
          <span class="mt-px block text-[11px] text-muted-foreground">{{ a.flow }}</span>
        </div>
      </div>

      <div
        class="flex h-5 rotate-90 items-center justify-center text-lg leading-none text-muted-foreground @min-[620px]:h-auto @min-[620px]:rotate-0"
        aria-hidden="true"
      >
        <span class="arrow-nudge inline-block">→</span>
      </div>

      <div class="flex justify-center">
        <div class="hex-outer">
          <div class="hex-inner">
            <div class="port">
              Inbound Port
              <small>Use-case interface</small>
            </div>
            <div class="mt-2.5 text-sm font-semibold">
              Application Core
            </div>
            <div class="mb-2.5 text-[11.5px] text-muted-foreground">
              Domain logic<br>&amp; use cases
            </div>
            <div class="port">
              Outbound Port
              <small>Repository interface</small>
            </div>
          </div>
        </div>
      </div>

      <div
        class="flex h-5 rotate-90 items-center justify-center text-lg leading-none text-muted-foreground @min-[620px]:h-auto @min-[620px]:rotate-0"
        aria-hidden="true"
      >
        <span class="arrow-nudge inline-block">→</span>
      </div>

      <div class="flex flex-row flex-wrap gap-2 @min-[620px]:flex-col">
        <h3 class="basis-full text-[11.5px] font-semibold text-muted-foreground @min-[620px]:basis-auto">
          Driven adapters — called by the core
        </h3>
        <div
          v-for="(a, i) in drivenAdapters"
          :key="a.name"
          class="rise min-w-[130px] flex-1 rounded-lg border border-border bg-card px-2.5 py-2 @min-[620px]:flex-none"
          :style="{ animationDelay: `${130 + i * 70}ms` }"
        >
          <b class="block text-[12.5px] font-semibold">{{ a.name }}</b>
          <span class="mt-px block text-[11px] text-muted-foreground">{{ a.flow }}</span>
        </div>
      </div>
    </div>

    <p class="mt-3 text-xs">
      The core imports nothing from outside:
      <span class="text-muted-foreground">it defines the ports itself and adapters plug into them. Swap Postgres for in-memory or REST for CLI without touching a single line of the core.</span>
    </p>
  </div>
</template>

<style scoped>
.hex-outer {
  width: 100%;
  max-width: 250px;
  padding: 1px;
  clip-path: polygon(25% 0%, 75% 0%, 100% 50%, 75% 100%, 25% 100%, 0% 50%);
  background: var(--h-bd);
}

.hex-inner {
  min-height: 212px;
  padding: 24px 22px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 4px;
  text-align: center;
  clip-path: polygon(25% 0%, 75% 0%, 100% 50%, 75% 100%, 25% 100%, 0% 50%);
  background: var(--h-panel);
}

.port {
  font-size: 11.5px;
  font-weight: 600;
  line-height: 1.25;
  color: var(--h-acc);
}

.port small {
  display: block;
  font-size: 10.5px;
  font-weight: 400;
  color: var(--h-mut);
}

.rise {
  animation: hw-rise 0.32s cubic-bezier(0.2, 0.7, 0.3, 1) both;
}

@keyframes hw-rise {
  from {
    opacity: 0;
    transform: translateY(4px);
  }
  to {
    opacity: 1;
    transform: none;
  }
}

.arrow-nudge {
  animation: hw-nudge 1.6s ease-in-out infinite alternate;
}

@keyframes hw-nudge {
  from {
    transform: translateX(-1px);
  }
  to {
    transform: translateX(3px);
  }
}
</style>
