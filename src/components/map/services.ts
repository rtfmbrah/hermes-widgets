import type { MapMarker, MapMode, MapPoint, MapRoute } from './types'

interface SearchResult {
  place_id: number
  lat: string
  lon: string
  name?: string
  display_name: string
  address?: Record<string, string>
}

const addressCache = new Map<string, MapMarker[]>()
let nextSearchAt = 0

export async function searchPlaces(query: string, signal: AbortSignal): Promise<MapMarker[]> {
  const key = query.toLowerCase()
  const cached = addressCache.get(key)
  if (cached) return cached
  const delay = Math.max(0, nextSearchAt - Date.now())
  nextSearchAt = Date.now() + delay + 1000
  if (delay) await new Promise(resolve => setTimeout(resolve, delay))
  signal.throwIfAborted()
  const params = new URLSearchParams({ format: 'jsonv2', addressdetails: '1', limit: '5', q: query })
  const response = await fetch(`https://nominatim.openstreetmap.org/search?${params}`, { signal })
  if (!response.ok) throw new Error('Address search failed')
  const data = await response.json() as SearchResult[]
  const results = data.slice(0, 5).flatMap((item): MapMarker[] => {
    const point: MapPoint = [Number(item.lon), Number(item.lat)]
    if (!point.every(Number.isFinite)) return []
    const address = item.address ?? {}
    const street = address.road ?? address.pedestrian ?? address.residential
    const name = item.name || [street, address.house_number].filter(Boolean).join(' ') || item.display_name.split(',')[0]!
    const prefix = `${name}, `
    return [{
      id: String(item.place_id), point, name, street,
      address: item.display_name.startsWith(prefix) ? item.display_name.slice(prefix.length) : item.display_name,
      houseNumber: address.house_number, postcode: address.postcode,
      city: address.city ?? address.town ?? address.village ?? address.municipality,
      district: address.city_district ?? address.suburb ?? address.neighbourhood,
    }]
  })
  addressCache.set(key, results)
  return results
}

export function decodePolyline(encoded: string, precision: number): MapPoint[] {
  if (!Number.isInteger(precision) || precision < 0 || precision > 7) throw new Error('Invalid transit geometry')
  let index = 0
  let lat = 0
  let lon = 0
  const factor = 10 ** precision
  const points: MapPoint[] = []
  function readDelta() {
    let value = 0
    for (let shift = 0; shift <= 35; shift += 5) {
      const byte = encoded.charCodeAt(index++) - 63
      if (!Number.isFinite(byte) || byte < 0 || byte > 63) break
      value += (byte & 31) * 2 ** shift
      if (byte < 32) return value % 2 ? -(value + 1) / 2 : value / 2
    }
    throw new Error('Invalid transit geometry')
  }
  while (index < encoded.length) {
    lat += readDelta()
    lon += readDelta()
    points.push([lon / factor, lat / factor])
  }
  return points
}

interface RoadResult {
  code: string
  routes?: { geometry: { coordinates: MapPoint[] }; duration: number; distance: number }[]
}

interface TransitLeg {
  mode: string
  routeShortName?: string
  routeLongName?: string
  distance?: number
  legGeometry: { points: string; precision: number }
}

interface TransitResult {
  itineraries?: { duration: number; legs: TransitLeg[] }[]
}

const transitLabels: Record<string, string> = {
  TRAM: 'Tram', SUBWAY: 'Subway', BUS: 'Bus', RAIL: 'Train', FERRY: 'Ferry',
}
const roadProfiles = { drive: 'car', bike: 'bike', walk: 'foot' }

async function transitRoute(start: MapPoint, end: MapPoint, signal: AbortSignal): Promise<MapRoute | undefined> {
  const latLon = ([lon, lat]: MapPoint) => `${lat},${lon}`
  const params = new URLSearchParams({ fromPlace: latLon(start), toPlace: latLon(end), numItineraries: '3' })
  const response = await fetch(`https://api.transitous.org/api/v1/plan?${params}`, { signal })
  if (response.status === 404) return undefined
  if (!response.ok) throw new Error('Transit request failed')
  const data = await response.json() as TransitResult
  const itinerary = data.itineraries?.[0]
  if (!itinerary) return undefined
  const points = itinerary.legs.flatMap(leg => decodePolyline(leg.legGeometry.points, leg.legGeometry.precision))
  if (points.length < 2 || !Number.isFinite(itinerary.duration)) throw new Error('Invalid transit route')
  const transitLines = itinerary.legs.flatMap(leg => {
    if (['WALK', 'BIKE', 'CAR'].includes(leg.mode)) return []
    const label = transitLabels[leg.mode] ?? leg.mode.toLowerCase().replace(/_/g, ' ')
    return [leg.routeShortName ? `${label} ${leg.routeShortName}` : leg.routeLongName || label]
  })
  const distances = itinerary.legs.map(leg => leg.distance)
  return {
    points, durationSeconds: itinerary.duration, transitLines: [...new Set(transitLines)],
    distanceMeters: distances.every(distance => distance !== undefined && Number.isFinite(distance))
      ? distances.reduce<number>((total, distance) => total + (distance ?? 0), 0) : undefined,
  }
}

export async function loadRoute(mode: MapMode, start: MapPoint, end: MapPoint, signal: AbortSignal): Promise<MapRoute | undefined> {
  if (mode === 'transit') return transitRoute(start, end, signal)
  const url = `https://routing.openstreetmap.de/routed-${roadProfiles[mode]}/route/v1/driving/${start.join(',')};${end.join(',')}?overview=full&geometries=geojson`
  const response = await fetch(url, { signal })
  const data = await response.json() as RoadResult
  if (data.code === 'NoRoute' || data.code === 'NoSegment') return undefined
  const route = data.routes?.[0]
  if (!response.ok || data.code !== 'Ok' || !route || route.geometry.coordinates.length < 2) throw new Error('Route request failed')
  return { points: route.geometry.coordinates, distanceMeters: route.distance, durationSeconds: route.duration }
}
