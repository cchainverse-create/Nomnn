export type AdminRoleRemovalResult =
  | { roles: Record<string, unknown> }
  | { error: 'not_found' | 'self_removal' | 'last_admin' }

export function removeAdminRole(roles: Record<string, unknown> | null, targetUid: string, actorUid: string): AdminRoleRemovalResult
