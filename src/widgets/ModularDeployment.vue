<script setup lang="ts">
import { computed, ref } from 'vue'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'

type Mode = 'mono' | 'micro'

const mode = ref<Mode>('mono')

function setMode(value: unknown) {
  if (value === 'mono' || value === 'micro')
    mode.value = value
}

const states = {
  mono: {
    frame: '1 Prozess · 1 Deployment · Aufrufe im selben Speicher',
    link1: 'In-Process',
    link2: 'In-Process',
    note: 'Ein Deployment: Die Module rufen sich über ihre Ports auf, ohne den Core des anderen zu kennen. Schnell und einfach zu betreiben – aber ein Modul kann die anderen mitreißen.',
  },
  micro: {
    frame: '3 Prozesse · je eigenes Deployment · Netzwerk dazwischen',
    link1: 'HTTP-Adapter',
    link2: 'gRPC-Adapter',
    note: 'Gleicher Core, nur die Adapter werden zu Netzwerk-Clients. Unabhängig skalier- und deploybar – dafür Latenz, Retries, Timeouts und Teilausfälle, die du selbst abfangen musst.',
  },
} as const

const state = computed(() => states[mode.value])
const isMicro = computed(() => mode.value === 'micro')

const modules = [
  { name: 'Orders', primary: 'Outbound: InventoryPort, PaymentPort', secondary: 'Inbound: OrdersApi' },
  { name: 'Inventory', primary: 'Inbound: InventoryUseCase', secondary: 'Outbound: StockRepo' },
  { name: 'Payment', primary: 'Inbound: PaymentUseCase', secondary: 'Outbound: PaymentGateway' },
]
</script>

<template>
  <div class="hw-scope @container p-4 pb-3">
    <h2 class="text-[15px] font-semibold">
      Modular → Microservice: nur der Adapter tauscht
    </h2>
    <p class="mt-0.5 text-xs text-muted-foreground">
      Drei Module, derselbe Core-Code. Der Unterschied liegt nur in dem Adapter, der zwischen ihnen vermittelt.
    </p>

    <div class="mt-2.5">
      <ToggleGroup
        type="single"
        :model-value="mode"
        variant="outline"
        size="sm"
        aria-label="Deployment-Form"
        @update:model-value="setMode"
      >
        <ToggleGroupItem value="mono">
          Modularer Monolith
        </ToggleGroupItem>
        <ToggleGroupItem value="micro">
          Microservices
        </ToggleGroupItem>
      </ToggleGroup>
    </div>

    <div
      class="mt-2.5 rounded-[10px] border border-border p-3 transition-colors duration-200"
      :class="isMicro ? 'border-dashed' : ''"
    >
      <div class="mb-2 min-h-[15px] text-[11.5px] leading-[15px] text-muted-foreground">
        <span :key="mode" class="swap block">{{ state.frame }}</span>
      </div>

      <div class="grid grid-cols-1 items-center gap-1.5 @min-[680px]:grid-cols-[1.15fr_84px_1fr_84px_1fr] @min-[680px]:gap-2">
        <template v-for="(m, i) in modules" :key="m.name">
          <div class="rounded-lg border border-border bg-card px-2.5 py-2">
            <b class="block text-[13px] font-semibold">{{ m.name }}</b>
            <span class="mt-0.5 block text-[10.5px] text-primary">{{ m.primary }}</span>
            <span class="mt-0.5 block text-[10.5px] text-muted-foreground">{{ m.secondary }}</span>
          </div>
          <div
            v-if="i < 2"
            class="flex flex-row items-center justify-center gap-1 text-center @min-[680px]:flex-col @min-[680px]:gap-0.5"
          >
            <span class="h-3.5 min-w-[64px] text-[10.5px] leading-tight text-muted-foreground">
              <span :key="mode + i" class="swap block">{{ i === 0 ? state.link1 : state.link2 }}</span>
            </span>
            <span class="flex rotate-90 text-base leading-none text-muted-foreground @min-[680px]:rotate-0" aria-hidden="true">
              <span class="arrow-nudge inline-block">→</span>
            </span>
          </div>
        </template>
      </div>
    </div>

    <div class="mt-2.5 min-h-[48px] text-xs">
      <p :key="mode" class="swap">
        {{ state.note }}
      </p>
    </div>
    <p class="mt-1 text-xs text-muted-foreground">
      Jedes Modul ist selbst ein Hexagon: Andere Module sieht es nur durch einen Adapter an seinem Port.
    </p>
  </div>
</template>

<style scoped>
.swap {
  animation: hw-swap 0.18s ease both;
}

@keyframes hw-swap {
  from {
    opacity: 0;
    transform: translateY(2px);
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
