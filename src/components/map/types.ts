export type MapPoint = readonly [longitude: number, latitude: number]
export type MapBounds = readonly [southwest: MapPoint, northeast: MapPoint]

export interface MapArea {
  rings: readonly (readonly MapPoint[])[]
  kind?: 'water' | 'park'
}

export interface MapLine {
  points: readonly MapPoint[]
  kind?: 'road' | 'major-road' | 'highway' | 'rail' | 'water'
}

export interface MapLabel {
  point: MapPoint
  text: string
  kind?: 'place' | 'district' | 'water'
}

export interface MapPlace {
  point: MapPoint
  name: string
  address?: string
}

export interface MapMarker extends MapPlace {
  id: string
}

export interface MapRoute {
  points: readonly MapPoint[]
  start: MapPlace
  end: MapPlace
  distanceMeters?: number
  durationSeconds?: number
  label?: string
}
