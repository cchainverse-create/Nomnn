import { createPrivateKey } from 'node:crypto'

export class FirebaseAdminConfigError extends Error {
  constructor(code) {
    super(code)
    this.name = 'FirebaseAdminConfigError'
    this.code = code
  }
}

export function parseServiceAccountJson(json, expectedProjectId) {
  let account
  try {
    account = JSON.parse(json)
  } catch {
    throw new FirebaseAdminConfigError('invalid_json')
  }

  if (
    !account || account.type !== 'service_account' ||
    typeof account.project_id !== 'string' || !account.project_id ||
    typeof account.client_email !== 'string' || !account.client_email ||
    typeof account.private_key !== 'string' || !account.private_key
  ) throw new FirebaseAdminConfigError('invalid_credential')

  if (expectedProjectId && account.project_id !== expectedProjectId) {
    throw new FirebaseAdminConfigError('project_mismatch')
  }

  account.private_key = account.private_key.replace(/\\n/g, '\n')
  try {
    createPrivateKey(account.private_key)
  } catch {
    throw new FirebaseAdminConfigError('invalid_credential')
  }
  return account
}

export function classifyFirebaseFailure(error, service = 'firebase') {
  const code = String(error?.code ?? '').toLowerCase().replaceAll('_', '-')
  const message = String(error?.message ?? '').toLowerCase()
  if (error instanceof FirebaseAdminConfigError) return error.code
  // Google rejects a valid key when the machine's clock is more than a few minutes off.
  if (message.includes('reasonable timeframe')) return 'clock_skew'
  if (code === 'invalid-grant' || message.includes('invalid_grant')) return 'oauth_invalid_grant'
  if (code.includes('permission-denied') || message.includes('permission denied') || code === '403' || error?.status === 403) {
    if (service === 'rtdb') return 'rtdb_permission_denied'
    if (service === 'storage') return 'storage_permission_denied'
    return 'permission_denied'
  }
  if (code === '401' || error?.status === 401) return 'authentication_failed'
  if (code.includes('not-found') || code === '404' || error?.status === 404) return 'resource_not_found'
  if (code.includes('invalid-credential') || message.includes('invalid credential')) return 'oauth_invalid_grant'
  return 'service_unavailable'
}
