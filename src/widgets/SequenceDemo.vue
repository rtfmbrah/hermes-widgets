<script setup lang="ts">
import SequenceDiagram from '@/components/diagram/SequenceDiagram.vue'

const actors = [
  { id: 'client', label: 'Client', subtitle: 'Browser' },
  { id: 'api', label: 'API', subtitle: 'Express' },
  { id: 'orders', label: 'Orders', subtitle: 'Service' },
  { id: 'payments', label: 'Payments', subtitle: 'Service' },
]

const messages = [
  { from: 'client', to: 'api', label: 'POST /orders', detail: 'cart + address' },
  { from: 'api', to: 'orders', label: 'create(order)', detail: 'validate items' },
  { from: 'orders', to: 'payments', label: 'charge(total)', detail: 'idempotency key' },
  { from: 'payments', to: 'orders', label: 'payment id', kind: 'reply' as const },
  { from: 'orders', to: 'api', label: 'order saved', kind: 'reply' as const },
  { from: 'api', to: 'client', label: '201 Created', detail: 'order id + ETA', kind: 'reply' as const },
]
</script>

<template>
  <div class="hw-scope @container p-4 pb-3">
    <h2 class="text-[15px] font-semibold">
      Sequence Diagram
    </h2>
    <p class="mt-0.5 text-xs text-muted-foreground">
      Checkout flow across four services
    </p>

    <div class="mt-2.5">
      <SequenceDiagram
        :actors="actors"
        :messages="messages"
        :row-gap="9"
        aria-label="Checkout sequence diagram: client, API, orders and payments services"
      />
    </div>

    <div class="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-[10.5px] text-muted-foreground">
      <span class="inline-flex items-center gap-1.5">
        <svg width="20" height="8" viewBox="0 0 20 8" aria-hidden="true">
          <line x1="1" y1="4" x2="14" y2="4" stroke="var(--h-acc)" stroke-width="1.4" stroke-linecap="round" />
          <polygon points="19,4 12,1 12,7" fill="var(--h-acc)" />
        </svg>
        Request
      </span>
      <span class="inline-flex items-center gap-1.5">
        <svg width="20" height="8" viewBox="0 0 20 8" aria-hidden="true">
          <line x1="1" y1="4" x2="14" y2="4" stroke="var(--h-mut)" stroke-width="1.4" stroke-linecap="round" stroke-dasharray="4 3" />
          <polygon points="19,4 12,1 12,7" fill="var(--h-mut)" />
        </svg>
        Reply
      </span>
    </div>
  </div>
</template>
