import { apiErrorResponse, requireAdmin } from '@/lib/firebase-admin'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
  try {
    const user = await requireAdmin(request)
    return Response.json({ uid: user.uid, email: user.email ?? '' })
  } catch (error) {
    return apiErrorResponse(error)
  }
}
