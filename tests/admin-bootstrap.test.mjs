import assert from 'node:assert/strict'
import test from 'node:test'
import bootstrapModule from '../scripts/load-admin-bootstrap.mjs'

const { createFirstAdminRecord, hasAdminRole, matchesBootstrapSecret } = bootstrapModule

test('bootstrap grants the first admin once and preserves non-admin entries', () => {
  assert.deepEqual(createFirstAdminRecord(null, 'first-user'), { 'first-user': true })
  assert.deepEqual(createFirstAdminRecord({ legacy: false }, 'first-user'), { legacy: false, 'first-user': true })
  assert.equal(createFirstAdminRecord({ existing: true }, 'second-user'), null)
  assert.equal(hasAdminRole({ existing: 'true' }), false)
  assert.equal(hasAdminRole({ existing: true }), true)
})

test('bootstrap secret comparison rejects different values and lengths', () => {
  assert.equal(matchesBootstrapSecret('a-long-bootstrap-secret-value-123456', 'a-long-bootstrap-secret-value-123456'), true)
  assert.equal(matchesBootstrapSecret('a-long-bootstrap-secret-value-123456', 'a-long-bootstrap-secret-value-12345'), false)
})
