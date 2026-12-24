export type MapPoint = readonly [longitude: number, latitude: number]

export interface MapBounds {
  west: number
  south: number
  east: number
  north: number
}
export type MapMode = 'drive' | 'bike' | 'walk' | 'transit'

export interface MapPlace {
  point: MapPoint
  name: string
  address?: string
  street?: string
  houseNumber?: string
  postcode?: string
  city?: string
  district?: string
  hours?: readonly string[]
  phone?: string
}

export interface MapMarker extends MapPlace {
  id: string
  category?: string
}

export interface MapRoute {
  points: readonly MapPoint[]
  distanceMeters?: number
  durationSeconds: number
  transitLines?: readonly string[]
}

export interface MapPinData {
  id: string
  place: MapPlace
  role?: 'A' | 'B'
}
