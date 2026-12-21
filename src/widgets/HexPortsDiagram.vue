<script setup lang="ts">
const drivingAdapters = [
  { name: 'REST-Controller', flow: 'HTTP → Use Case' },
  { name: 'CLI / Job', flow: 'Batch → Use Case' },
]

const drivenAdapters = [
  { name: 'Postgres-Repo', flow: 'implementiert Port' },
  { name: 'HTTP-Client', flow: 'implementiert Port' },
]
</script>

<template>
  <div class="hw-scope @container p-4 pb-3">
    <h2 class="text-[15px] font-semibold">
      Hexagonal: Ports &amp; Adapters
    </h2>
    <p class="mt-0.5 text-xs text-muted-foreground">
      Der Kern kennt die Außenwelt nur über Interfaces, die er selbst definiert.
    </p>

    <div class="mt-3 grid grid-cols-1 items-center gap-x-1 gap-y-1.5 @min-[620px]:grid-cols-[1fr_26px_minmax(200px,250px)_26px_1fr]">
      <div class="flex flex-row flex-wrap gap-2 @min-[620px]:flex-col">
        <h3 class="basis-full text-[11.5px] font-semibold text-muted-foreground @min-[620px]:basis-auto">
          Driving Adapters – rufen hinein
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
              <small>UseCase-Interface</small>
            </div>
            <div class="mt-2.5 text-sm font-semibold">
              Application Core
            </div>
            <div class="mb-2.5 text-[11.5px] text-muted-foreground">
              Domain-Logik<br>&amp; Use Cases
            </div>
            <div class="port">
              Outbound Port
              <small>Repository-Interface</small>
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
          Driven Adapters – werden gerufen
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
      Der Core importiert nichts nach außen:
      <span class="text-muted-foreground">Ports definiert er selbst, Adapter hängen sich dran. Postgres gegen In-Memory, REST gegen CLI tauschen – ohne eine Zeile im Core.</span>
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
