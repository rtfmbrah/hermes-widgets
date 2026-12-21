<script setup lang="ts">
import { ref } from 'vue'
import StepStage from '@/components/scrolly/StepStage.vue'
import NodeGraph from '@/components/diagram/NodeGraph.vue'
import { edgeKey } from '@/components/diagram/graph'
import type { EdgeState, GraphEdge, GraphNode, NodeState } from '@/components/diagram/graph'

const nodes: GraphNode[] = [
  { id: 'A' },
  { id: 'B' },
  { id: 'C' },
  { id: 'D' },
  { id: 'E' },
  { id: 'F' },
  { id: 'G' },
]

const edges: GraphEdge[] = [
  { from: 'A', to: 'B', weight: 4 },
  { from: 'A', to: 'C', weight: 2 },
  { from: 'C', to: 'B', weight: 1 },
  { from: 'B', to: 'D', weight: 5 },
  { from: 'C', to: 'D', weight: 8 },
  { from: 'C', to: 'E', weight: 10 },
  { from: 'D', to: 'E', weight: 2 },
  { from: 'D', to: 'F', weight: 6 },
  { from: 'E', to: 'F', weight: 3 },
  { from: 'F', to: 'G', weight: 1 },
]

const allKeys = edges.map(edge => edgeKey(edge))

interface StepConfig {
  label: string
  caption: string
  active?: string
  visited?: string[]
  frontier?: string[]
  path?: string[]
  badges: Record<string, string>
  activeEdges?: string[]
  rejectedEdges?: string[]
  pathEdges?: string[]
}

const configs: StepConfig[] = [
  {
    label: 'Initialize',
    caption: 'Start at A: d(A) = 0 while every other node starts at infinity.',
    active: 'A',
    badges: { A: '0', B: '∞', C: '∞', D: '∞', E: '∞', F: '∞', G: '∞' },
  },
  {
    label: 'Settle A',
    caption: 'A is closest. Relax A→C to 2 and A→B to 4.',
    active: 'A',
    visited: ['A'],
    frontier: ['C', 'B'],
    badges: { A: '0', B: '4', C: '2', D: '∞', E: '∞', F: '∞', G: '∞' },
    activeEdges: ['A->C', 'A->B'],
  },
  {
    label: 'Settle C',
    caption: 'C is next at 2. C→B improves B to 3; C→D and C→E join the queue.',
    active: 'C',
    visited: ['A', 'C'],
    frontier: ['B', 'D', 'E'],
    badges: { A: '0', B: '3', C: '2', D: '10', E: '12', F: '∞', G: '∞' },
    activeEdges: ['C->B', 'C->D', 'C->E'],
    rejectedEdges: ['A->B'],
  },
  {
    label: 'Settle B',
    caption: 'B is finalized at 3. B→D lowers D from 10 to 8.',
    active: 'B',
    visited: ['A', 'C', 'B'],
    frontier: ['D', 'E'],
    badges: { A: '0', B: '3', C: '2', D: '8', E: '12', F: '∞', G: '∞' },
    activeEdges: ['B->D'],
    rejectedEdges: ['A->B', 'C->D'],
  },
  {
    label: 'Settle D',
    caption: 'D is finalized at 8. D→E gives 10 and D→F gives 14.',
    active: 'D',
    visited: ['A', 'C', 'B', 'D'],
    frontier: ['E', 'F'],
    badges: { A: '0', B: '3', C: '2', D: '8', E: '10', F: '14', G: '∞' },
    activeEdges: ['D->E', 'D->F'],
    rejectedEdges: ['A->B', 'C->D', 'C->E'],
  },
  {
    label: 'Settle E',
    caption: 'E is finalized at 10. E→F improves F from 14 to 13.',
    active: 'E',
    visited: ['A', 'C', 'B', 'D', 'E'],
    frontier: ['F'],
    badges: { A: '0', B: '3', C: '2', D: '8', E: '10', F: '13', G: '∞' },
    activeEdges: ['E->F'],
    rejectedEdges: ['A->B', 'C->D', 'C->E', 'D->F'],
  },
  {
    label: 'Settle F',
    caption: 'F is finalized at 13. F→G sets G to 14.',
    active: 'F',
    visited: ['A', 'C', 'B', 'D', 'E', 'F'],
    frontier: ['G'],
    badges: { A: '0', B: '3', C: '2', D: '8', E: '10', F: '13', G: '14' },
    activeEdges: ['F->G'],
    rejectedEdges: ['A->B', 'C->D', 'C->E', 'D->F'],
  },
  {
    label: 'Shortest path',
    caption: 'All nodes are settled. A→C→B→D→E→F→G has total weight 14.',
    path: ['A', 'C', 'B', 'D', 'E', 'F', 'G'],
    badges: { A: '0', B: '3', C: '2', D: '8', E: '10', F: '13', G: '14' },
    pathEdges: ['A->C', 'C->B', 'B->D', 'D->E', 'E->F', 'F->G'],
  },
]

const steps = configs.map(config => ({
  label: config.label,
  duration: 3600,
}))

const stateAt = (config: StepConfig) => {
  const nodeStates: Record<string, NodeState> = {}
  for (const node of nodes) {
    if (config.path?.includes(node.id)) nodeStates[node.id] = 'path'
    else if (config.active === node.id) nodeStates[node.id] = 'active'
    else if (config.visited?.includes(node.id)) nodeStates[node.id] = 'visited'
    else if (config.frontier?.includes(node.id)) nodeStates[node.id] = 'frontier'
    else nodeStates[node.id] = 'idle'
  }
  const edgeStates: Record<string, EdgeState> = {}
  const pathSet = new Set(config.pathEdges ?? [])
  const activeSet = new Set(config.activeEdges ?? [])
  const rejectedSet = new Set(config.rejectedEdges ?? [])
  for (const key of allKeys) {
    if (pathSet.has(key)) edgeStates[key] = 'chosen'
    else if (activeSet.has(key)) edgeStates[key] = 'active'
    else if (rejectedSet.has(key)) edgeStates[key] = 'rejected'
    else if (config.pathEdges?.length) edgeStates[key] = 'dimmed'
    else edgeStates[key] = 'idle'
  }
  return { nodeStates, edgeStates, badges: config.badges }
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
        Dijkstra's Algorithm
      </h2>
      <p class="mt-0.5 text-xs text-muted-foreground">
        Shortest path from A on a weighted directed graph
      </p>
    </div>

    <div class="mt-2">
      <StepStage
        :steps="steps"
        aspect="680 / 195"
        aria-label="Dijkstra shortest path animation on a seven-node weighted directed graph"
        @change="onStep"
      >
        <NodeGraph
          :nodes="nodes"
          :edges="edges"
          :node-states="current.nodeStates"
          :edge-states="current.edgeStates"
          :node-badges="current.badges"
          mirror
          height="100%"
          label="Dijkstra state graph with distance badges"
        />
      </StepStage>
    </div>

    <p class="mt-1.5 min-h-[30px] text-[11px] leading-snug text-muted-foreground">
      {{ configs[stepIndex]?.caption }}
    </p>
  </div>
</template>
