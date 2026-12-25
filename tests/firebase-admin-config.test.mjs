import assert from 'node:assert/strict'
import { generateKeyPairSync } from 'node:crypto'
import test from 'node:test'
import { classifyFirebaseFailure, FirebaseAdminConfigError, parseServiceAccountJson } from '../lib/firebase-admin-config.mjs'
import { removeAdminRole } from '../lib/admin-roles.mjs'

const { privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048 })
const pem = privateKey.export({ type: 'pkcs8', format: 'pem' })
const serviceAccount = {
  type: 'service_account',
  project_id: 'nom-test-project',
  client_email: 'firebase-adminsdk-test@nom-test-project.iam.gserviceaccount.com',
  private_key: pem,
}

test('service account JSON parses and normalizes escaped newlines', () => {
  const account = parseServiceAccountJson(JSON.stringify({ ...serviceAccount, private_key: pem.replace(/\n/g, '\\n') }), 'nom-test-project')
  assert.equal(account.private_key, pem)
})

test('service account JSON errors are categorized without exposing credential content', () => {
  assert.throws(() => parseServiceAccountJson('{bad json'), error => error instanceof FirebaseAdminConfigError && error.code === 'invalid_json')
  assert.throws(() => parseServiceAccountJson(JSON.stringify(serviceAccount), 'different-project'), error => error.code === 'project_mismatch')
  assert.throws(() => parseServiceAccountJson(JSON.stringify({ ...serviceAccount, private_key: 'not-a-private-key' })), error => error.code === 'invalid_credential')
})

test('Firebase failure categories distinguish OAuth and permissions', () => {
  assert.equal(classifyFirebaseFailure({ code: 'invalid_grant' }), 'oauth_invalid_grant')
  assert.equal(classifyFirebaseFailure({ code: 'app/invalid-credential' }), 'oauth_invalid_grant')
  assert.equal(classifyFirebaseFailure({ code: 'PERMISSION_DENIED' }, 'rtdb'), 'rtdb_permission_denied')
  assert.equal(classifyFirebaseFailure({ status: 403 }, 'storage'), 'storage_permission_denied')
  assert.equal(classifyFirebaseFailure({ code: 'PERMISSION_DENIED' }), 'permission_denied')
  assert.equal(classifyFirebaseFailure({ status: 401 }), 'authentication_failed')
  assert.equal(classifyFirebaseFailure({ status: 404 }), 'resource_not_found')
  assert.equal(classifyFirebaseFailure(new FirebaseAdminConfigError('missing_credential')), 'missing_credential')
})

test('admin role removal rejects self, missing role, and last-admin removal', () => {
  assert.equal(removeAdminRole({ owner: true, other: true }, 'owner', 'owner').error, 'self_removal')
  assert.equal(removeAdminRole({ owner: true }, 'missing', 'owner').error, 'not_found')
  assert.equal(removeAdminRole({ owner: true }, 'owner', 'other').error, 'last_admin')
  assert.deepEqual(removeAdminRole({ owner: true, other: true }, 'other', 'owner'), { roles: { owner: true } })
})

test('a wrong machine clock is not reported as an invalid key', () => {
  const message = 'invalid_grant: Invalid JWT: Token must be a short-lived token (60 minutes) and in a reasonable timeframe.'
  assert.equal(classifyFirebaseFailure({ code: 'app/invalid-credential', message }), 'clock_skew')
})
