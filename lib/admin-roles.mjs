export function removeAdminRole(roles, targetUid, actorUid) {
  if (!targetUid || !roles || roles[targetUid] !== true) return { error: 'not_found' }
  if (targetUid === actorUid) return { error: 'self_removal' }
  const activeAdminUids = Object.keys(roles).filter(uid => roles[uid] === true)
  if (activeAdminUids.length <= 1) return { error: 'last_admin' }

  const nextRoles = { ...roles }
  delete nextRoles[targetUid]
  return { roles: nextRoles }
}
