import { ApiError, apiErrorResponse, getFirebaseAdminDatabase, requireSameOrigin, verifyFirebaseIdToken } from '@/lib/firebase-admin'
import { createFirstAdminRecord, hasAdminRole, matchesBootstrapSecret } from '@/lib/admin-bootstrap'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function configuredBootstrapSecret(): string {
  const secret = process.env.ADMIN_BOOTSTRAP_SECRET ?? ''
  if (Buffer.byteLength(secret, 'utf8') < 32) {
    throw new ApiError(503, 'Анхны админы bootstrap нууц үгийг серверт тохируулаагүй байна.')
  }
  return secret
}

export async function GET() {
  try {
    configuredBootstrapSecret()
    const snapshot = await getFirebaseAdminDatabase().ref('admins').get()
    return Response.json({ available: !hasAdminRole(snapshot.val()) }, { headers: { 'Cache-Control': 'no-store' } })
  } catch (error) {
    if (error instanceof ApiError && error.status === 503) {
      return Response.json({ available: false }, { headers: { 'Cache-Control': 'no-store' } })
    }
    return apiErrorResponse(error)
  }
}

export async function POST(request: Request) {
  try {
    requireSameOrigin(request)
    if (Number(request.headers.get('content-length') ?? 0) > 4096) {
      throw new ApiError(413, 'Хүсэлтийн хэмжээ хэтэрсэн байна.')
    }

    let body: unknown
    try {
      body = await request.json()
    } catch {
      throw new ApiError(400, 'Бүртгэлийн хүсэлт буруу байна.')
    }
    if (!isRecord(body) || typeof body.bootstrapSecret !== 'string') {
      throw new ApiError(400, 'Bootstrap нууц үгээ оруулна уу.')
    }

    const secret = configuredBootstrapSecret()
    if (!matchesBootstrapSecret(body.bootstrapSecret, secret)) {
      throw new ApiError(403, 'Bootstrap нууц үг буруу байна.')
    }

    const user = await verifyFirebaseIdToken(request)
    const result = await getFirebaseAdminDatabase().ref('admins').transaction(current => {
      return createFirstAdminRecord(current, user.uid) ?? undefined
    }, undefined, false)

    if (!result.committed || result.snapshot.child(user.uid).val() !== true) {
      throw new ApiError(409, 'Админы бүртгэл аль хэдийн үүссэн байна. Нэвтрэх хэсгийг ашиглана уу.')
    }

    return Response.json({ uid: user.uid, email: user.email ?? '' }, { headers: { 'Cache-Control': 'no-store' } })
  } catch (error) {
    if (error instanceof ApiError) return Response.json({ error: error.message }, { status: error.status, headers: { 'Cache-Control': 'no-store' } })
    return apiErrorResponse(error)
  }
}
