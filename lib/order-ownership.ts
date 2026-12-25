import { ApiError, getFirebaseAdminDatabase, verifyFirebaseIdToken } from '@/lib/firebase-admin'
import { getGuestSession } from '@/lib/guest-session'

/** Throws unless the order belongs to this browser's guest session or to the signed-in customer. */
export async function requireOwnOrder(request: Request, orderId: string): Promise<void> {
  const database = await getFirebaseAdminDatabase()
  const paths = [`guestSessions/${getGuestSession(request).id}/orderIds`]
  if (request.headers.get('authorization')?.startsWith('Bearer ')) {
    paths.push(`customerAccounts/${(await verifyFirebaseIdToken(request)).uid}/orderIds`)
  }
  const owned = (await Promise.all(paths.map(path => database.ref(path).get()))).flatMap(snapshot => Object.values(snapshot.val() ?? {}))
  if (!owned.includes(orderId)) throw new ApiError(404, 'Захиалга олдсонгүй.')
}
