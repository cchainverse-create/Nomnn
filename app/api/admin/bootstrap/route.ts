import { ApiError, apiErrorResponse, CLOCK_SKEW_MESSAGE, getFirebaseAdminApp, getFirebaseAdminDatabase, requireSameOrigin, verifyFirebaseIdToken } from '@/lib/firebase-admin'
import { getAuth } from 'firebase-admin/auth'
import { classifyFirebaseFailure } from '@/lib/firebase-admin-config.mjs'
import { createFirstAdminRecord, hasAdminRole } from '@/lib/admin-bootstrap'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

function bootstrapErrorResponse(error: unknown): Response {
  if (error instanceof ApiError) {
    return Response.json({ error: error.message }, { status: error.status, headers: { 'Cache-Control': 'no-store' } })
  }

  const category = classifyFirebaseFailure(error, 'rtdb')
  if (category === 'clock_skew') return Response.json({ error: CLOCK_SKEW_MESSAGE }, { status: 503, headers: { 'Cache-Control': 'no-store' } })
  if (category === 'oauth_invalid_grant') {
    return Response.json(
      { error: 'Firebase Admin service account хүчингүй байна. Firebase Console-оос шинэ private key үүсгээд server credential-ийг шинэчилнэ үү.' },
      { status: 503, headers: { 'Cache-Control': 'no-store' } },
    )
  }
  if (category === 'missing_credential') {
    return Response.json(
      { error: 'Firebase Admin credential тохируулаагүй байна. Server орчны тохиргоогоо шалгана уу.' },
      { status: 503, headers: { 'Cache-Control': 'no-store' } },
    )
  }

  const response = apiErrorResponse(error)
  response.headers.set('Cache-Control', 'no-store')
  return response
}

export async function GET() {
  try {
    const credential = getFirebaseAdminApp().options.credential
    if (!credential) throw new ApiError(503, 'Firebase Admin credential тохируулаагүй байна.')
    await credential.getAccessToken()
    const snapshot = await (await getFirebaseAdminDatabase()).ref('admins').get()
    return Response.json({ available: !hasAdminRole(snapshot.val()) }, { headers: { 'Cache-Control': 'no-store' } })
  } catch (error) {
    return bootstrapErrorResponse(error)
  }
}

export async function POST(request: Request) {
  try {
    requireSameOrigin(request)
    if (Number(request.headers.get('content-length') ?? 0) > 4096) {
      throw new ApiError(413, 'Хүсэлтийн хэмжээ хэтэрсэн байна.')
    }

    const user = await verifyFirebaseIdToken(request)
    let authUser
    try {
      authUser = await getAuth(getFirebaseAdminApp()).getUser(user.uid)
    } catch (error) {
      if (typeof error === 'object' && error !== null && 'code' in error && error.code === 'auth/user-not-found') {
        throw new ApiError(401, 'Firebase Authentication бүртгэл олдсонгүй. Дахин бүртгүүлнэ үү.')
      }
      throw error
    }
    if (authUser.disabled || !user.email || authUser.email?.toLowerCase() !== user.email.toLowerCase()) {
      throw new ApiError(401, 'Firebase Authentication бүртгэлийг баталгаажуулж чадсангүй.')
    }

    const result = await (await getFirebaseAdminDatabase()).ref('admins').transaction(current => {
      return createFirstAdminRecord(current, user.uid) ?? undefined
    }, undefined, false)

    if (!result.committed || result.snapshot.child(user.uid).val() !== true) {
      throw new ApiError(409, 'Админы бүртгэл аль хэдийн үүссэн байна. Нэвтрэх хэсгийг ашиглана уу.')
    }

    return Response.json({ uid: authUser.uid, email: authUser.email }, { headers: { 'Cache-Control': 'no-store' } })
  } catch (error) {
    return bootstrapErrorResponse(error)
  }
}
