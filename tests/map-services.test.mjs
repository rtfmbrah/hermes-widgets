import assert from 'node:assert/strict'
import { test } from 'node:test'
import { decodePolyline, routeEndpoints, searchPlaces } from '../src/components/map/services.ts'

test('converts encoded latitude and longitude to map coordinates at the supplied precision', () => {
  assert.deepEqual(decodePolyline('_p~iF~ps|U_ulLnnqC_mqNvxq`@', 5), [
    [-120.2, 38.5], [-120.95, 40.7], [-126.453, 43.252],
  ])
  assert.deepEqual(decodePolyline('A@A?', 7), [[-0.0000001, 0.0000001], [-0.0000001, 0.0000002]])
})

test('rejects a truncated or malformed polyline', () => {
  assert.throws(() => decodePolyline('_', 7), /Invalid transit geometry/)
  assert.throws(() => decodePolyline('A!', 7), /Invalid transit geometry/)
})

test('maps Photon GeoJSON results and caches normalized queries', async t => {
  const fetch = t.mock.method(globalThis, 'fetch', async () => Response.json({ features: [
    { geometry: { type: 'Point', coordinates: [13.3777, 52.5163] }, properties: {
      osm_type: 'N', osm_id: 42, name: 'Brandenburg Gate', street: 'Pariser Platz', housenumber: '1',
      postcode: '10117', city: 'Berlin', district: 'Mitte', state: 'Berlin', country: 'Germany',
    } },
    { geometry: { type: 'Point', coordinates: [null, 52] }, properties: { name: 'Invalid' } },
  ] }))
  const signal = new AbortController().signal
  const matches = await searchPlaces(' Brandenburg Gate ', signal)
  const [url, options] = fetch.mock.calls[0].arguments
  assert.equal(new URL(url).origin + new URL(url).pathname, 'https://photon.komoot.io/api/')
  assert.deepEqual(Object.fromEntries(new URL(url).searchParams), { q: 'Brandenburg Gate', limit: '5', lang: 'en' })
  assert.equal(options.signal, signal)
  assert.deepEqual(matches, [{
    id: 'N:42', point: [13.3777, 52.5163], name: 'Brandenburg Gate', street: 'Pariser Platz',
    address: 'Pariser Platz 1, 10117 Berlin, Germany', houseNumber: '1', postcode: '10117', city: 'Berlin', district: 'Mitte',
  }])
  assert.deepEqual(await searchPlaces('brandenburg gate', signal), matches)
  assert.equal(fetch.mock.callCount(), 1)
})

test('does not request short queries or reuse a result after abort', async t => {
  const fetch = t.mock.method(globalThis, 'fetch', async () => Response.json({ features: [] }))
  assert.deepEqual(await searchPlaces(' a ', new AbortController().signal), [])
  await assert.rejects(searchPlaces('Berlin', AbortSignal.abort()), { name: 'AbortError' })
  assert.equal(fetch.mock.callCount(), 0)
})

const bounds = { west: 6.8, south: 50.8, east: 7.2, north: 51.1 }
const center = [7, 50.95]
const nominatimPlace = (id, lon, name, options = {}) => ({
  place_id: 1000 + id, osm_type: 'node', osm_id: id, lon: String(lon), lat: '50.95',
  name, category: 'amenity', type: 'hospital', ...options,
})

async function areaSearch(options) {
  const { createAreaSearch } = await import('../src/components/map/services.ts')
  assert.equal(typeof createAreaSearch, 'function')
  return createAreaSearch(options).bind(null, 'https://nominatim.openstreetmap.org/search')
}

test('requests bounded Nominatim results and maps OSM address and contact fields', async t => {
  const fetch = t.mock.method(globalThis, 'fetch', async () => Response.json([
    nominatimPlace(1, 7, '', { display_name: 'Clinic, Cologne', address: {
      road: 'Main Street', house_number: '4', postcode: '50667', town: 'Cologne', city_district: 'Innenstadt',
    }, extratags: { opening_hours: '24/7', 'contact:phone': '+49 221 123' } }),
  ]))
  const search = await areaSearch()
  assert.deepEqual(await search(' Clinic ', bounds, center, new AbortController().signal), [{
    id: 'N:1', name: 'Clinic', point: [7, 50.95], address: 'Clinic, Cologne', category: 'hospital',
    street: 'Main Street', houseNumber: '4', postcode: '50667', city: 'Cologne', district: 'Innenstadt',
    hours: ['24/7'], phone: '+49 221 123',
  }])
  const [url, options] = fetch.mock.calls[0].arguments
  assert.equal(new URL(url).origin + new URL(url).pathname, 'https://nominatim.openstreetmap.org/search')
  assert.deepEqual(Object.fromEntries(new URL(url).searchParams), {
    q: 'Clinic', format: 'jsonv2', limit: '40', viewbox: '6.8,51.1,7.2,50.8',
    bounded: '1', addressdetails: '1', extratags: '1', 'accept-language': 'en',
  })
  assert.equal(options.headers, undefined)
})

test('prefers POIs, deduplicates results and ranks name groups before distance', async t => {
  t.mock.method(globalThis, 'fetch', async () => Response.json([
    nominatimPlace(1, 7, 'Clinic', { category: 'highway' }),
    nominatimPlace(2, 6.81, 'Clínic!'),
    nominatimPlace(3, 6.99, 'Clinic'),
    nominatimPlace(3, 6.97, 'Other duplicate'),
    nominatimPlace(4, 6.99, 'Clinic'),
    nominatimPlace(5, 6.98, 'Clinic South'),
    nominatimPlace(6, 6.97, 'University Clinic'),
    nominatimPlace(7, 7.01, 'University Medical Center'),
    nominatimPlace(8, 7.25, 'Clinic'),
  ]))
  const search = await areaSearch()
  const matches = await search('clinic', bounds, center, new AbortController().signal)
  assert.deepEqual(matches.map(place => place.id), ['N:3', 'N:2', 'N:5', 'N:6', 'N:7'])
})

test('sorts equally ranked places by center distance before capping at 20', async t => {
  t.mock.method(globalThis, 'fetch', async () => Response.json(Array.from({ length: 25 }, (_, i) =>
    nominatimPlace(25 - i, 7 + (25 - i) / 1000, 'Clinic'))))
  const search = await areaSearch()
  const matches = await search('clinic', bounds, center, new AbortController().signal)
  assert.deepEqual(matches.map(place => place.id), Array.from({ length: 20 }, (_, i) => `N:${i + 1}`))
})

test('accepts Nominatim places with null optional address and extra tags', async t => {
  t.mock.method(globalThis, 'fetch', async () => Response.json([
    nominatimPlace(1, 7, 'Clinic', { address: null, extratags: null }),
  ]))
  const search = await areaSearch()
  const matches = await search('clinic', bounds, center, new AbortController().signal)
  assert.deepEqual(matches.map(place => place.name), ['Clinic'])
  assert.equal(matches[0].phone, undefined)
})

test('retains the selected place, preferring its enriched OSM match or falling back on empty', async t => {
  const selected = { id: 'N:4', name: 'Clinic South', point: [6.97, 50.95] }
  const results = [nominatimPlace(1, 7, 'Clinic South'), nominatimPlace(4, 6.97, 'Clinic South', {
    extratags: { phone: '+49 221 123' },
  })]
  const fetch = t.mock.method(globalThis, 'fetch', async () => Response.json(results))
  const signal = new AbortController().signal
  const search = await areaSearch()
  const [first, second] = await search('clini', bounds, center, signal, selected)
  assert.equal(first.id, selected.id)
  assert.equal(first.phone, '+49 221 123')
  assert.equal(second.id, 'N:1')
  assert.equal(new URL(fetch.mock.calls[0].arguments[0]).searchParams.get('q'), selected.name)
  fetch.mock.mockImplementation(async () => Response.json([]))
  const emptySearch = await areaSearch()
  assert.deepEqual(await emptySearch('clini', bounds, center, signal, selected), [selected])
  assert.deepEqual(await emptySearch('Clinic South', bounds, center, signal), [])
})

test('keeps bounded street matches when no POI is returned', async t => {
  t.mock.method(globalThis, 'fetch', async () => Response.json([
    nominatimPlace(1, 7, 'Main Street', { category: 'highway', type: 'residential' }),
    nominatimPlace(2, 8, 'Clinic'),
  ]))
  const search = await areaSearch()
  const matches = await search('Main Street', bounds, center, new AbortController().signal)
  assert.deepEqual(matches.map(place => place.name), ['Main Street'])
})

test('shares cache keys across equivalent queries and spaces network starts by 1100 ms', async t => {
  let time = 0
  const starts = []
  t.mock.method(globalThis, 'fetch', async () => {
    starts.push(time)
    return Response.json([])
  })
  const search = await areaSearch({ now: () => time, delay: async ms => { time += ms } })
  const signal = new AbortController().signal
  await search('  Clinic  South ', bounds, center, signal)
  time = 200
  await search('clinic south', { ...bounds, west: 6.8002 }, center, signal)
  await search('clinic south', { ...bounds, west: 6.801 }, center, signal)
  await search('Pharmacy', bounds, center, signal)
  assert.deepEqual(starts, [0, 1100, 2200])
})

test('aborts waiting and in-flight requests without caching a canceled response', async t => {
  const active = new AbortController()
  let requests = 0
  const fetch = t.mock.method(globalThis, 'fetch', async (_, { signal }) => {
    signal.throwIfAborted()
    if (++requests === 2) {
      active.abort()
      assert.equal(signal.aborted, true)
      return Response.json([nominatimPlace(1, 7, 'Pharmacy')])
    }
    return Response.json([])
  })
  const now = () => 0
  const search = await areaSearch({ now })
  await search('Clinic', bounds, center, new AbortController().signal)
  const waiting = new AbortController()
  const pending = search('Pharmacy', bounds, center, waiting.signal)
  waiting.abort()
  await assert.rejects(pending, { name: 'AbortError' })
  assert.equal(fetch.mock.callCount(), 1)

  let time = 0
  const retry = await areaSearch({ now: () => time, delay: async ms => { time += ms } })
  await assert.rejects(retry('Pharmacy', bounds, center, active.signal), { name: 'AbortError' })
  const matches = await retry('Pharmacy', bounds, center, new AbortController().signal)
  assert.deepEqual(matches, [])
  assert.equal(fetch.mock.callCount(), 3)
})

test('surfaces provider overload without caching the error', async t => {
  const errors = [429, 503]
  t.mock.method(globalThis, 'fetch', async () => errors.length
    ? new Response(null, { status: errors.shift() }) : Response.json([]))
  let time = 0
  const search = await areaSearch({ now: () => time, delay: async ms => { time += ms } })
  const signal = new AbortController().signal
  await assert.rejects(search('Clinic', bounds, center, signal), /429/)
  await assert.rejects(search('Clinic', bounds, center, signal), /503/)
  assert.deepEqual(await search('Clinic', bounds, center, signal), [])
})

test('requires two distinct selected places before routing', () => {
  const start = { name: 'Start', point: [6.9, 50.9] }
  const destination = { name: 'Destination', point: [7, 51] }
  assert.equal(routeEndpoints(undefined, destination), undefined)
  assert.equal(routeEndpoints(start, undefined), undefined)
  assert.equal(routeEndpoints(start, { ...destination, point: [...start.point] }), undefined)
  assert.deepEqual(routeEndpoints(start, destination), [start.point, destination.point])
})