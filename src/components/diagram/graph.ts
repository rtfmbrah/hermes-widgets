export interface GraphNode {
  id: string
  label?: string
  x?: number
  y?: number
}

export interface GraphEdge {
  id?: string
  from: string
  to: string
  weight?: number
  label?: string
}

export type NodeState = 'idle' | 'frontier' | 'active' | 'visited' | 'path' | 'dimmed'
export type EdgeState = 'idle' | 'active' | 'chosen' | 'rejected' | 'dimmed'

export function edgeKey(edge: Pick<GraphEdge, 'id' | 'from' | 'to'>): string {
  return edge.id ?? `${edge.from}->${edge.to}`
}
