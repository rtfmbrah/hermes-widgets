<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import SegmentedControl from '@/components/controls/SegmentedControl.vue'

type DeploymentMode = {
  value: string
  label: string
  frame: string
  links: string[]
  note: string
  dashed?: boolean
}

type Module = { name: string; primary: string; secondary: string }

const props = withDefaults(defineProps<{
  title?: string
  lead?: string
  showHeader?: boolean
  modes?: DeploymentMode[]
  modules?: Module[]
  footnote?: string
}>(), {
  title: 'Modular → Microservice: only the adapter changes',
  lead: 'Three modules, the same core code. The only difference is the adapter that mediates between them.',
  showHeader: true,
  modes: () => [
    {
      value: 'mono',
      label: 'Modular monolith',
      frame: '1 process · 1 deployment · calls in the same memory',
      links: ['In-Process', 'In-Process'],
      note: 'One deployment: modules call each other through their ports without knowing the other core. Fast and simple to operate, but one module can take the others down with it.',
    },
    {
      value: 'micro',
      label: 'Microservices',
      frame: '3 processes · one deployment each · network in between',
      links: ['HTTP adapter', 'gRPC adapter'],
      note: 'Same core, only the adapters become network clients. Independently scalable and deployable, at the cost of latency, retries, timeouts and partial failures you have to handle yourself.',
      dashed: true,
    },
  ],
  modules: () => [
    { name: 'Orders', primary: 'Outbound: InventoryPort, PaymentPort', secondary: 'Inbound: OrdersApi' },
    { name: 'Inventory', primary: 'Inbound: InventoryUseCase', secondary: 'Outbound: StockRepo' },
    { name: 'Payment', primary: 'Inbound: PaymentUseCase', secondary: 'Outbound: PaymentGateway' },
  ],
  footnote: 'Each module is itself a hexagon: it sees other modules only through an adapter on its port.',
})

const mode = ref(props.modes[0]?.value ?? '')

watch(() => props.modes, (modes) => {
  if (!modes.some(m => m.value === mode.value))
    mode.value = modes[0]?.value ?? ''
}, { deep: true })

const activeMode = computed<DeploymentMode>(() => props.modes.find(m => m.value === mode.value) ?? props.modes[0] ?? { value: '', label: '', frame: '', links: [], note: '' })
const modeOptions = computed(() => props.modes.map(({ value, label }) => ({ value, label })))
const gridColumns = computed(() => {
  if (props.modules.length <= 1) return '1fr'
  return props.modules.map((_, i) => (i === 0 ? '1.15fr' : '1fr')).join(' 84px ')
})
const gridStyle = computed(() => ({ '--deploy-columns': gridColumns.value }))
</script>

<template>
  <div>
    <template v-if="showHeader">
      <h2 class="hw-title">
        {{ title }}
      </h2>
      <p class="hw-lead">
        {{ lead }}
      </p>
    </template>

    <div class="mt-2.5">
      <SegmentedControl
        v-model="mode"
        :options="modeOptions"
        aria-label="Deployment mode"
      />
    </div>

    <div
      class="mt-2.5 rounded-[10px] border border-border p-3 transition-colors duration-200"
      :class="activeMode.dashed ? 'border-dashed' : ''"
    >
      <div class="mb-2 min-h-[15px] text-[11.5px] leading-[15px] text-muted-foreground">
        <span :key="mode" class="swap block">{{ activeMode.frame }}</span>
      </div>

      <div class="deploy-grid" :style="gridStyle">
        <template v-for="(m, i) in modules" :key="`${m.name}-${i}`">
          <div class="rounded-lg border border-border bg-card px-2.5 py-2">
            <b class="block text-[13px] font-semibold">{{ m.name }}</b>
            <span class="mt-0.5 block text-[10.5px] text-primary">{{ m.primary }}</span>
            <span class="mt-0.5 block text-[10.5px] text-muted-foreground">{{ m.secondary }}</span>
          </div>
          <div
            v-if="i < modules.length - 1"
            class="flex flex-row items-center justify-center gap-1 text-center @min-[680px]:flex-col @min-[680px]:gap-0.5"
          >
            <span class="h-3.5 min-w-[64px] text-[10.5px] leading-tight text-muted-foreground">
              <span :key="`${mode}-${i}`" class="swap block">{{ activeMode.links[i] ?? '' }}</span>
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
        {{ activeMode.note }}
      </p>
    </div>
    <p class="mt-1 text-xs text-muted-foreground">
      {{ footnote }}
    </p>
  </div>
</template>

<style scoped>
.deploy-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  align-items: center;
  gap: 0.375rem;
}

@container (min-width: 680px) {
  .deploy-grid {
    grid-template-columns: var(--deploy-columns);
    gap: 0.5rem;
  }
}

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
