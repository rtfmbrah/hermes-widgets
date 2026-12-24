import assert from 'node:assert/strict'
import { test } from 'node:test'
import { decodePolyline } from '../src/components/map/services.ts'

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
