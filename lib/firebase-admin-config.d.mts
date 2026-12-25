export class FirebaseAdminConfigError extends Error {
  readonly code: string
  constructor(code: string)
}

export function parseServiceAccountJson(json: string, expectedProjectId?: string): {
  type: 'service_account'
  project_id: string
  client_email: string
  private_key: string
  [key: string]: unknown
}

export function classifyFirebaseFailure(error: unknown, service?: 'firebase' | 'rtdb' | 'storage'): string
