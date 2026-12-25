function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export function hasAdminRole(value: unknown): boolean {
  return isRecord(value) && Object.values(value).some(role => role === true)
}

export function createFirstAdminRecord(current: unknown, uid: string): Record<string, unknown> | null {
  if (hasAdminRole(current)) return null
  return { ...(isRecord(current) ? current : {}), [uid]: true }
}

