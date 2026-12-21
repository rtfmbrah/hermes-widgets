<script setup lang="ts">
import { ref } from 'vue'
import StepStage from '@/components/scrolly/StepStage.vue'
import StateMachine from '@/components/diagram/StateMachine.vue'
import { transitionKey } from '@/components/diagram/statemachine'
import type { MachineState, MachineTransition, StateVisualState, TransitionState } from '@/components/diagram/statemachine'

const states: MachineState[] = [
  { id: 'locked', label: 'Locked', initial: true },
  { id: 'unlocking', label: 'Unlocking' },
  { id: 'open', label: 'Open' },
  { id: 'unlocked', label: 'Unlocked' },
]

const transitions: MachineTransition[] = [
  { id: 'denied', from: 'locked', to: 'locked', label: 'denied' },
  { id: 'badge-ok', from: 'locked', to: 'unlocking', label: 'badge ok' },
  { id: 'door-opens', from: 'unlocking', to: 'open', label: 'door opens' },
  { id: 'door-closes', from: 'open', to: 'unlocked', label: 'door closes' },
  { id: 'timeout', from: 'unlocked', to: 'locked', label: 'timeout' },
]

interface StepConfig {
  label: string
  caption: string
  current: string
  active?: string
  taken?: string[]
  visited?: string[]
}

const configs: StepConfig[] = [
  {
    label: 'Ready',
    caption: 'The door controller starts in Locked; only a valid badge moves it forward.',
    current: 'locked',
  },
  {
    label: 'Badge denied',
    caption: 'An unknown badge follows the denied self-loop, so the state stays Locked.',
    current: 'locked',
    active: 'denied',
  },
  {
    label: 'Badge accepted',
    caption: 'A valid badge takes the transition Locked → Unlocking.',
    current: 'unlocking',
    active: 'badge-ok',
    visited: ['locked'],
  },
  {
    label: 'Door opens',
    caption: 'Pushing the door moves Unlocking → Open; the lock stays retracted.',
    current: 'open',
    active: 'door-opens',
    visited: ['locked', 'unlocking'],
    taken: ['badge-ok'],
  },
  {
    label: 'Door closes',
    caption: 'Closing the door moves Open → Unlocked while the door remains unlocked.',
    current: 'unlocked',
    active: 'door-closes',
    visited: ['locked', 'unlocking', 'open'],
    taken: ['badge-ok', 'door-opens'],
  },
  {
    label: 'Relock',
    caption: 'A timeout returns Unlocked → Locked, and the cycle can start again.',
    current: 'locked',
    active: 'timeout',
    visited: ['unlocking', 'open', 'unlocked'],
    taken: ['badge-ok', 'door-opens', 'door-closes'],
  },
]

const steps = configs.map(config => ({ label: config.label, duration: 3600 }))

function stateAt(config: StepConfig) {
  const stateStates: Record<string, StateVisualState> = {}
  for (const state of states) {
    if (config.visited?.includes(state.id)) stateStates[state.id] = 'visited'
    else stateStates[state.id] = 'idle'
  }
  const transitionStates: Record<string, TransitionState> = {}
  for (const transition of transitions) {
    const key = transitionKey(transition)
    if (key === config.active) transitionStates[key] = 'active'
    else if (config.taken?.includes(key)) transitionStates[key] = 'taken'
    else transitionStates[key] = 'idle'
  }
  return { current: config.current, stateStates, transitionStates }
}

const stepIndex = ref(0)
const current = ref(stateAt(configs[0]!))

function onStep(index: number) {
  stepIndex.value = index
  current.value = stateAt(configs[index] ?? configs[0]!)
}
</script>

<template>
  <div class="hw-scope @container p-4 pb-3">
    <div class="min-w-0">
      <h2 class="text-[15px] font-semibold">
        Door Lock State Machine
      </h2>
      <p class="mt-0.5 text-xs text-muted-foreground">
        States, events and a self-loop for a denied badge
      </p>
    </div>

    <div class="mt-2">
      <StepStage
        :steps="steps"
        aspect="680 / 205"
        aria-label="Door lock state machine animation with four states and five transitions"
        @change="onStep"
      >
        <StateMachine
          :states="states"
          :transitions="transitions"
          :current="current.current"
          :state-states="current.stateStates"
          :transition-states="current.transitionStates"
          height="100%"
          label="Door lock state machine"
        />
      </StepStage>
    </div>

    <p class="mt-1.5 min-h-[30px] text-[11px] leading-snug text-muted-foreground">
      {{ configs[stepIndex]?.caption }}
    </p>
  </div>
</template>
