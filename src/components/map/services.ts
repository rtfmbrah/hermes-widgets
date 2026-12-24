import type { MapMarker, MapMode, MapPlace, MapPoint, MapRoute } from './types'

interface PhotonFeature {
  geometry?: { type: string; coordinates?: unknown[] }
  properties?: {
    osm_type?: string
    osm_id?: number
    osm_value?: string
    name?: string
    street?: string
    housenumber?: string
    postcode?: string
    city?: string
    district?: string
    state?: string
    country?: string
  }
}

const addressCache = new Map<string, MapMarker[]>()
const resultLimit = 5
const multiResultLimit = 20
const nearbyRadiusKm = 55
const earthRadiusKm = 6371
const cacheLimit = 100

function photonPlace(feature: PhotonFeature): MapMarker[] {
  const [lon, lat] = feature.geometry?.coordinates ?? []
  if (feature.geometry?.type !== 'Point' || typeof lon !== 'number' || typeof lat !== 'number'
    || !Number.isFinite(lon) || !Number.isFinite(lat) || Math.abs(lon) > 180 || Math.abs(lat) > 90) return []
  const { osm_type, osm_id, osm_value, name, street, housenumber, postcode, city, district, state, country } = feature.properties ?? {}
  const streetAddress = [street, housenumber].filter(Boolean).join(' ')
  const locality = [postcode, city ?? district ?? state].filter(Boolean).join(' ')
  const title = name || streetAddress || city || district || state || country
  if (!title) return []
  const address = [...new Set([streetAddress, locality, city && state !== city ? state : undefined, country])]
    .filter(part => part && part !== title).join(', ')
  return [{
    id: osm_type && osm_id !== undefined ? `${osm_type}:${osm_id}` : `${lon},${lat}:${title}`,
    ...(osm_value && { category: osm_value }),
    point: [lon, lat], name: title, street, address, houseNumber: housenumber, postcode, city, district,
  }]
}

export async function searchPlaces(query: string, signal: AbortSignal, center?: MapPoint, limit = resultLimit): Promise<MapMarker[]> {
  signal.throwIfAborted()
  const text = query.trim()
  if (text.length < 2) return []
  const key = JSON.stringify([text.toLowerCase(), limit, center?.map(value => value.toFixed(3))])
  const cached = addressCache.get(key)
  if (cached) return cached
  const params = new URLSearchParams({ q: text, limit: String(limit), lang: 'en' })
  if (center) {
    params.set('lon', center[0].toFixed(3))
    params.set('lat', center[1].toFixed(3))
  }
  const response = await fetch(`https://photon.komoot.io/api/?${params}`, { signal })
  if (!response.ok) throw new Error('Address search failed')
  const data = await response.json() as { features: PhotonFeature[] }
  signal.throwIfAborted()
  const matches = data.features.slice(0, limit).flatMap(photonPlace)
  const results = [...new Map(matches.map(result => [result.id, result])).values()]
  if (addressCache.size >= cacheLimit) {
    const oldest = addressCache.keys().next().value
    if (oldest !== undefined) addressCache.delete(oldest)
  }
  addressCache.set(key, results)
  return results
}

function normalizedName(name: string) {
  return name.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim()
}

function distanceKm([lon, lat]: MapPoint, [otherLon, otherLat]: MapPoint) {
  const radians = Math.PI / 180
  const halfChord = Math.sin((otherLat - lat) * radians / 2) ** 2
    + Math.cos(lat * radians) * Math.cos(otherLat * radians) * Math.sin((otherLon - lon) * radians / 2) ** 2
  return 2 * earthRadiusKm * Math.asin(Math.sqrt(Math.min(1, halfChord)))
}

export function matchNearbyPlaces(query: string, center: MapPoint, candidates: MapMarker[], selected?: MapMarker) {
  const name = normalizedName(query)
  const results = selected ? [selected] : []
  const ids = new Set(results.map(place => place.id))
  const coordinates = new Set(results.map(place => place.point.join(',')))
  for (const candidate of candidates) {
    const title = normalizedName(candidate.name)
    const category = candidate.category && normalizedName(candidate.category)
    if (!name || (title !== name
      && (selected || !category || (name !== category && name !== `${category}s`)))) continue
    if (distanceKm(center, candidate.point) > nearbyRadiusKm) continue
    const coordinate = candidate.point.join(',')
    if (ids.has(candidate.id) || coordinates.has(coordinate)) continue
    ids.add(candidate.id)
    coordinates.add(coordinate)
    results.push(candidate)
  }
  return results
}

export async function resolvePlaces(query: string, center: MapPoint, signal: AbortSignal, selected?: MapMarker) {
  const name = selected?.name ?? query
  const nearby = selected?.point ?? center
  const candidates = await searchPlaces(name, signal, nearby, multiResultLimit)
  const matches = matchNearbyPlaces(name, nearby, candidates, selected)
  return matches.length ? matches : candidates.slice(0, 1)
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

export function routeEndpoints(start?: MapPlace, destination?: MapPlace): [MapPoint, MapPoint] | undefined {
  if (!start || !destination) return undefined
  const [lon, lat] = start.point
  if (lon === destination.point[0] && lat === destination.point[1]) return undefined
  return [start.point, destination.point]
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
