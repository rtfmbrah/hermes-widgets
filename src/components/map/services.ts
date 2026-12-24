import type { MapBounds, MapMarker, MapMode, MapPlace, MapPoint, MapRoute } from './types'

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

interface NominatimPlace {
  place_id: number
  osm_type?: 'node' | 'way' | 'relation'
  osm_id?: number
  lat: string
  lon: string
  name?: string
  display_name?: string
  category?: string
  type?: string
  address?: Record<string, string> | null
  extratags?: Record<string, string> | null
}

const poiCategories = new Set([
  'amenity', 'shop', 'tourism', 'leisure', 'office', 'craft', 'healthcare', 'historic',
  'sport', 'emergency', 'public_transport', 'man_made', 'aeroway',
])
const nominatimInterval = 1100
const nominatimTimeout = 16000
const markerLimit = 20
const osmTypes = { node: 'N', way: 'W', relation: 'R' }

function inBounds([lon, lat]: MapPoint, { west, south, east, north }: MapBounds) {
  const wrapped = west + ((lon - west) % 360 + 360) % 360
  return lat >= south && lat <= north && (lon >= west && lon <= east || wrapped <= east)
}

function mapNominatim(record: NominatimPlace): MapMarker | undefined {
  const { osm_type, osm_id, place_id, display_name } = record
  const address = record.address ?? {}
  const extratags = record.extratags ?? {}
  const phone = extratags.phone ?? extratags['contact:phone']
  const name = record.name || display_name?.split(',')[0]?.trim()
  const point: MapPoint = [Number(record.lon), Number(record.lat)]
  if (!name || !record.lon || !record.lat || !point.every(Number.isFinite)
    || Math.abs(point[0]) > 180 || Math.abs(point[1]) > 90) return
  const id = osm_type && osmTypes[osm_type] && osm_id !== undefined
    ? `${osmTypes[osm_type]}:${osm_id}` : `nominatim:${place_id}`
  return {
    id, point, name, address: display_name,
    street: address.road, houseNumber: address.house_number, postcode: address.postcode,
    city: address.city ?? address.town ?? address.village ?? address.municipality,
    district: address.suburb ?? address.city_district,
    ...(record.type && { category: record.type }),
    ...(extratags.opening_hours && { hours: [extratags.opening_hours] }),
    ...(phone && { phone }),
  }
}

function nameScore(text: string, query: string) {
  const name = normalizedName(text)
  if (!query) return 0
  if (name === query) return 3
  if (name.startsWith(query)) return 2
  const tokens = name.split(' ')
  return query.split(' ').every(word => tokens.some(token => token.startsWith(word))) ? 1 : 0
}

function coordinateKey(place: MapMarker) {
  return place.point.map(value => value.toFixed(6)).join(',')
}

function rankAreaResults(records: NominatimPlace[], query: string, bounds: MapBounds, center: MapPoint, selected?: MapMarker) {
  const candidates = records.flatMap(record => {
    const place = mapNominatim(record)
    return place && inBounds(place.point, bounds) ? [{ place, poi: poiCategories.has(record.category ?? '') }] : []
  })
  const name = normalizedName(query)
  const selectedMatch = selected && candidates.find(({ place }) => place.id === selected.id
    || coordinateKey(place) === coordinateKey(selected))?.place
  const ranked = (candidates.some(candidate => candidate.poi) ? candidates.filter(candidate => candidate.poi) : candidates)
    .map(({ place }) => ({ place, score: nameScore(place.name, name),
      categoryScore: nameScore(place.category ?? '', name), distance: distanceKm(center, place.point) }))
    .sort((a, b) => b.score - a.score || b.categoryScore - a.categoryScore || a.distance - b.distance)
  const first = selectedMatch ?? selected
  const ids = new Set<string>()
  const coordinates = new Set<string>()
  const results: MapMarker[] = []
  for (const place of [...(first ? [first] : []), ...ranked.map(item => item.place)]) {
    const coordinate = coordinateKey(place)
    if (ids.has(place.id) || coordinates.has(coordinate)) continue
    ids.add(place.id)
    coordinates.add(coordinate)
    results.push(place)
    if (results.length === markerLimit) break
  }
  return results
}

function wait(ms: number, signal: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    signal.throwIfAborted()
    const timer = setTimeout(() => {
      signal.removeEventListener('abort', abort)
      resolve()
    }, ms)
    function abort() {
      clearTimeout(timer)
      reject(signal.reason)
    }
    signal.addEventListener('abort', abort, { once: true })
  })
}

export function createAreaSearch({ now = () => performance.now(), delay = wait } = {}) {
  const cache = new Map<string, NominatimPlace[]>()
  let lastStarted = -Infinity

  return async (endpoint: string, query: string, bounds: MapBounds, center: MapPoint, signal: AbortSignal, selected?: MapMarker) => {
    signal.throwIfAborted()
    const text = (selected?.name ?? query).trim()
    if (text.length < 2) return selected ? [selected] : []
    const box = [bounds.west, bounds.north, bounds.east, bounds.south]
    const key = JSON.stringify([endpoint, text.normalize('NFKC').toLowerCase().replace(/\s+/g, ' '), ...box.map(value => value.toFixed(3))])
    let records = cache.get(key)
    if (!records) {
      const timed = AbortSignal.any([signal, AbortSignal.timeout(nominatimTimeout)])
      let remaining = lastStarted + nominatimInterval - now()
      while (remaining > 0) {
        await delay(Math.ceil(remaining), timed)
        timed.throwIfAborted()
        records = cache.get(key)
        if (records) break
        remaining = lastStarted + nominatimInterval - now()
      }
      if (!records) {
        lastStarted = now()
        records = await fetchArea(endpoint, text, box, timed)
        if (cache.size >= cacheLimit) {
          const oldest = cache.keys().next().value
          if (oldest !== undefined) cache.delete(oldest)
        }
        cache.set(key, records)
      }
    }
    return rankAreaResults(records, text, bounds, center, selected)
  }
}

async function fetchArea(endpoint: string, query: string, box: number[], signal: AbortSignal) {
  const params = new URLSearchParams({ q: query, format: 'jsonv2', limit: '40', viewbox: box.join(','),
    bounded: '1', addressdetails: '1', extratags: '1', 'accept-language': 'en' })
  const url = new URL(endpoint)
  for (const [name, value] of params) url.searchParams.set(name, value)
  const response = await fetch(url.toString(), { signal })
  if (!response.ok) throw new Error(`Place search failed (${response.status})`)
  const data = await response.json() as NominatimPlace[]
  signal.throwIfAborted()
  return data
}

export const searchPlacesInBounds = createAreaSearch()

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