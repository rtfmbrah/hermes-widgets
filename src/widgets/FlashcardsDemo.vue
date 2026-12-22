<script setup lang="ts">
import Flashcards from '@/components/study/Flashcards.vue'
import type { Flashcard } from '@/components/study/flashcards'

const cards: Flashcard[] = [
  {
    id: 'rr-fairness',
    tag: 'Scheduling',
    front: 'What does round-robin scheduling guarantee for n ready processes?',
    hint: 'Think about one time quantum q.',
    back: 'Each ready process gets the CPU for at most one quantum q per turn, so it waits at most (n − 1) · q before running again.',
  },
  {
    id: 'load-use',
    tag: 'Pipeline',
    front: 'Why does a load-use dependency cost one stall cycle even with forwarding?',
    hint: 'When is load data actually available?',
    back: 'Forwarding delivers ALU results at the end of EX, but load data only exists at the end of MEM — one cycle too late for the very next instruction’s EX stage.',
  },
  {
    id: 'bss',
    tag: 'Memory',
    front: 'What is the difference between .data and .bss?',
    hint: 'Which one takes space in the binary?',
    back: '.data holds initialised globals that are stored in the binary; .bss holds uninitialised globals that the OS zero-fills and that take no file space.',
  },
  {
    id: 'threads',
    tag: 'Concurrency',
    front: 'Process vs. thread — what is shared and what is private?',
    hint: 'Look at address space, files and registers.',
    back: 'Threads share the address space, open files and signal handlers inside one process; each thread has its own stack, registers and program counter.',
  },
]
</script>

<template>
  <div class="hw-scope @container p-4 pb-3">
    <div class="min-w-0 text-center">
      <h2 class="text-[15px] font-semibold">
        Operating Systems Flashcards
      </h2>
      <p class="mt-0.5 text-xs text-muted-foreground">
        Show answer flips the card; arrows move it through the deck
      </p>
    </div>

    <div class="mt-3">
      <Flashcards
        :cards="cards"
        label="Operating systems flashcard deck with four cards"
      />
    </div>
  </div>
</template>
