import { ApiError, apiErrorResponse, requireAdmin, requireSameOrigin } from '@/lib/firebase-admin'
import { getCloudinaryCredentials, signCloudinaryUpload } from '@/lib/cloudinary-server'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const purposes = ['book-cover', 'audio', 'payment-qr']

/**
 * Signs one upload so the admin's browser can send the file straight to Cloudinary.
 * Vercel rejects request bodies over 4.5 MB, which rules out passing audio through this server.
 */
export async function POST(request: Request) {
  try {
    requireSameOrigin(request)
    await requireAdmin(request)
    let body: unknown
    try { body = await request.json() } catch { throw new ApiError(400, 'Хүсэлтийн өгөгдөл буруу байна.') }
    const purpose = body && typeof body === 'object' && 'purpose' in body && typeof body.purpose === 'string' ? body.purpose : ''
    if (!purposes.includes(purpose)) throw new ApiError(400, 'Файлын зориулалт буруу байна.')

    const headers = { 'Cache-Control': 'no-store' }
    const credentials = getCloudinaryCredentials()
    if (!credentials) return Response.json({ configured: false }, { headers })
    return Response.json({
      configured: true,
      uploadUrl: `https://api.cloudinary.com/v1_1/${credentials.cloudName}/${purpose === 'audio' ? 'video' : 'image'}/upload`,
      fields: { api_key: credentials.apiKey, ...signCloudinaryUpload(`nom/${purpose}`, credentials) },
    }, { headers })
  } catch (error) {
    return apiErrorResponse(error)
  }
}
