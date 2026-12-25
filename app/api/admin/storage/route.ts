import { getStorage } from 'firebase-admin/storage'
import { apiErrorResponse, ApiError, getFirebaseAdminApp, requireAdmin } from '@/lib/firebase-admin'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
  try {
    await requireAdmin(request)
    const bucketName = process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET?.trim()
    if (!bucketName) throw new ApiError(503, 'Firebase Storage bucket тохируулаагүй байна.')
    const [exists] = await getStorage(getFirebaseAdminApp()).bucket(bucketName).exists()
    if (!exists) throw new ApiError(503, 'Firebase Storage bucket олдсонгүй эсвэл service account хандах эрхгүй байна.')
    return Response.json({ connected: true, bucket: bucketName }, { headers: { 'Cache-Control': 'no-store' } })
  } catch (error) {
    return apiErrorResponse(error)
  }
}
