export interface MachineState {
  id: string
  label?: string
  x?: number
  y?: number
  initial?: boolean
  accepting?: boolean
}

export interface MachineTransition {
  id?: string
  from: string
  to: string
  label?: string
}

export type StateVisualState = 'idle' | 'active' | 'visited' | 'dimmed'
export type TransitionState = 'idle' | 'active' | 'taken' | 'dimmed'

export function transitionKey(transition: Pick<MachineTransition, 'id' | 'from' | 'to'>): string {
  return transition.id ?? `${transition.from}->${transition.to}`
}
