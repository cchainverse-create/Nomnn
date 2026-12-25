import { getAuth } from 'firebase-admin/auth'
import { apiErrorResponse, getFirebaseAdminApp, requireAdmin, requireSameOrigin, verifyFirebaseIdToken } from '@/lib/firebase-admin'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const SESSION_SECONDS = 5 * 24 * 60 * 60

export async function GET(request: Request) {
  try {
    const user = await requireAdmin(request)
    return Response.json({ uid: user.uid, email: user.email ?? '' })
  } catch (error) {
    return apiErrorResponse(error)
  }
}

export async function POST(request: Request) {
  try {
    requireSameOrigin(request)
    const user = await requireAdmin(request)
    const token = request.headers.get('authorization')?.slice('Bearer '.length) ?? ''
    const session = await getAuth(getFirebaseAdminApp()).createSessionCookie(token, { expiresIn: SESSION_SECONDS * 1000 })
    const response = Response.json({ uid: user.uid }, { headers: { 'Cache-Control': 'no-store' } })
    const secure = process.env.NODE_ENV === 'production' ? '; Secure' : ''
    response.headers.append('Set-Cookie', `nom_admin_session=${session}; HttpOnly; SameSite=Lax; Path=/admin; Max-Age=${SESSION_SECONDS}${secure}`)
    return response
  } catch (error) {
    return apiErrorResponse(error)
  }
}

export async function DELETE(request: Request) {
  try {
    requireSameOrigin(request)
    await verifyFirebaseIdToken(request)
    const response = Response.json({ ok: true }, { headers: { 'Cache-Control': 'no-store' } })
    response.headers.append('Set-Cookie', 'nom_admin_session=; HttpOnly; SameSite=Lax; Path=/admin; Max-Age=0')
    return response
  } catch (error) {
    return apiErrorResponse(error)
  }
}
