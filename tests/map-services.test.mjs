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

test('keeps the selected place, nearby normalized name matches and unique locations', async () => {
  const { matchNearbyPlaces } = await import('../src/components/map/services.ts')
  const selected = { id: 'selection', name: 'Burger–King', point: [6.95, 50.94] }
  const branch = { id: 'branch', name: 'Burger King', point: [7.03, 50.96] }
  const candidates = [
    { ...selected, id: 'duplicate-coordinates' },
    branch,
    { ...branch, point: [7.04, 50.96] },
    { id: 'partial-word', name: 'Burger Kingdom', point: [7.08, 50.91] },
    { id: 'landmark-annex', name: 'Burger King Express', point: [7.06, 50.93] },
    { id: 'distant', name: 'Burger King', point: [13.3, 52.51] },
    { id: 'unrelated', name: 'King Burger', point: [6.95, 50.92] },
  ]
  assert.deepEqual(matchNearbyPlaces(' Burger King ', selected.point, candidates, selected), [selected, branch])
  assert.deepEqual(matchNearbyPlaces('restaurant', selected.point, [{ ...branch, category: 'restaurant' }]),
    [{ ...branch, category: 'restaurant' }])
})

test('requires two distinct selected places before routing', () => {
  const start = { name: 'Start', point: [6.9, 50.9] }
  const destination = { name: 'Destination', point: [7, 51] }
  assert.equal(routeEndpoints(undefined, destination), undefined)
  assert.equal(routeEndpoints(start, undefined), undefined)
  assert.equal(routeEndpoints(start, { ...destination, point: [...start.point] }), undefined)
  assert.deepEqual(routeEndpoints(start, destination), [start.point, destination.point])
})
