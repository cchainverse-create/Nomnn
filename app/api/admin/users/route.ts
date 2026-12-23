import { randomBytes } from 'node:crypto'
import { getAuth } from 'firebase-admin/auth'
import { ApiError, apiErrorResponse, getFirebaseAdminApp, getFirebaseAdminDatabase, requireAdmin, requireSameOrigin } from '@/lib/firebase-admin'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
  try {
    await requireAdmin(request)
    const snapshot = await getFirebaseAdminDatabase().ref('admins').get()
    const roles = snapshot.val() as Record<string, unknown> | null
    const admins = await Promise.all(Object.entries(roles ?? {}).filter(([, allowed]) => allowed === true).map(async ([uid]) => {
      try {
        const user = await getAuth(getFirebaseAdminApp()).getUser(uid)
        return { uid, email: user.email ?? '', displayName: user.displayName ?? '' }
      } catch {
        return null
      }
    }))
    return Response.json({ admins: admins.filter(Boolean) }, { headers: { 'Cache-Control': 'no-store' } })
  } catch (error) {
    return apiErrorResponse(error)
  }
}

export async function POST(request: Request) {
  let createdUid: string | null = null
  try {
    requireSameOrigin(request)
    await requireAdmin(request)
    if (Number(request.headers.get('content-length') ?? 0) > 4096) throw new ApiError(413, 'Хүсэлтийн хэмжээ хэтэрсэн байна.')

    let body: unknown
    try { body = await request.json() } catch { throw new ApiError(400, 'Хүсэлтийн өгөгдөл буруу байна.') }
    if (!body || typeof body !== 'object' || !('email' in body) || typeof body.email !== 'string') throw new ApiError(400, 'Имэйл хаягаа оруулна уу.')
    const email = body.email.trim().toLowerCase()
    if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new ApiError(400, 'Имэйл хаяг буруу байна.')

    const auth = getAuth(getFirebaseAdminApp())
    const user = await auth.createUser({ email, password: randomBytes(32).toString('base64url'), emailVerified: false })
    createdUid = user.uid
    await getFirebaseAdminDatabase().ref(`admins/${user.uid}`).set(true)
    const passwordResetLink = await auth.generatePasswordResetLink(email)
    return Response.json({ email, passwordResetLink }, { status: 201, headers: { 'Cache-Control': 'no-store' } })
  } catch (error) {
    if (createdUid) {
      try {
        await getFirebaseAdminDatabase().ref(`admins/${createdUid}`).remove()
        await getAuth(getFirebaseAdminApp()).deleteUser(createdUid)
      } catch (rollbackError) {
        console.error('New admin rollback failed:', rollbackError)
      }
    }
    if (error && typeof error === 'object' && 'code' in error && error.code === 'auth/email-already-exists') {
      return Response.json({ error: 'Энэ имэйл Firebase Auth-д аль хэдийн бүртгэлтэй байна.' }, { status: 409 })
    }
    return apiErrorResponse(error)
  }
}
