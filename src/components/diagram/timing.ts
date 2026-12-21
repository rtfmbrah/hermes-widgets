export type TimingBitValue = 0 | 1 | '0' | '1' | 'x' | 'z'

export interface TimingSegment {
  from: number
  to: number
  value?: TimingBitValue | string
  label?: string
}

export interface TimingSignal {
  id?: string
  name: string
  kind?: 'bit' | 'bus'
  color?: string
  segments: TimingSegment[]
}

export interface TimingMarker {
  t: number
  label?: string
  color?: string
}
