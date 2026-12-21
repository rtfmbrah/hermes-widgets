export interface PipelineStage {
  id: string
  label?: string
  color?: string
  textColor?: string
}

export interface PipelineCell {
  cycle: number
  stage: string
  state?: 'normal' | 'stall' | 'bubble' | 'flush'
  label?: string
}

export interface PipelineRow {
  id: string
  label?: string
  cells: PipelineCell[]
}
