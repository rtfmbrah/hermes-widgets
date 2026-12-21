export interface GanttRow {
  id: string
  label?: string
}

export interface GanttSegment {
  id?: string
  row: string
  start: number
  end: number
  label?: string
  color?: string
  textColor?: string
}

export interface GanttMarker {
  time: number
  label?: string
  color?: string
}
