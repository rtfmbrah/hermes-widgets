export interface MemorySegment {
  id: string
  label: string
  address?: string
  detail?: string
  color?: string
  weight?: number
  kind?: 'segment' | 'free'
  growth?: 'up' | 'down'
}
