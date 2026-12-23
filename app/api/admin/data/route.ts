import { getFirebaseAdminDatabase, requireAdmin, requireSameOrigin, apiErrorResponse, ApiError } from '@/lib/firebase-admin'
import { emptyStoreData, finalizeStoreUpdate, parseStoredStoreData } from '@/lib/mock-data'
import { toPublicCatalog } from '@/lib/store-server'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
  try {
    await requireAdmin(request)
    const snapshot = await getFirebaseAdminDatabase().ref('siteData').get()
    if (!snapshot.exists()) return Response.json(emptyStoreData)
    const data = parseStoredStoreData(snapshot.val())
    if (!data) throw new ApiError(500, 'Firebase-ийн siteData бүтэц буруу байна.')
    return Response.json(data)
  } catch (error) {
    return apiErrorResponse(error)
  }
}

export async function PUT(request: Request) {
  try {
    requireSameOrigin(request)
    const admin = await requireAdmin(request)
    const contentLength = Number(request.headers.get('content-length') ?? 0)
    if (contentLength > 2 * 1024 * 1024) throw new ApiError(413, 'Өгөгдлийн хэмжээ хэтэрсэн байна.')

    let body: unknown
    try {
      body = await request.json()
    } catch {
      throw new ApiError(400, 'Хүсэлтийн өгөгдөл буруу байна.')
    }
    if (!body || typeof body !== 'object' || !('expectedRevision' in body) || !Number.isInteger(body.expectedRevision) || !('data' in body)) {
      throw new ApiError(400, 'Өгөгдлийн хувилбар эсвэл агуулга буруу байна.')
    }

    const submitted = parseStoredStoreData(body.data)
    if (!submitted) throw new ApiError(400, 'Firebase хадгалах өгөгдлийн бүтэц буруу байна.')

    let transactionFailure: 'invalid' | 'conflict' | null = null
    const result = await getFirebaseAdminDatabase().ref('siteData').transaction(current => {
      transactionFailure = null
      const currentData = current === null ? emptyStoreData : parseStoredStoreData(current)
      if (!currentData) {
        transactionFailure = 'invalid'
        return
      }
      if (currentData.revision !== body.expectedRevision) {
        transactionFailure = 'conflict'
        return
      }
      const updated = {
        ...submitted,
        revision: currentData.revision,
        writerId: admin.uid,
      }
      return finalizeStoreUpdate(updated, admin.uid)
    }, undefined, false)

    if (!result.committed) {
      if (transactionFailure === 'invalid') throw new ApiError(500, 'Firebase-ийн siteData бүтэц буруу байна.')
      if (transactionFailure === 'conflict') throw new ApiError(409, 'Өгөгдөл өөр хэрэглэгчээр шинэчлэгдсэн байна. Хуудсаа шинэчлээд дахин оролдоно уу.')
      throw new ApiError(409, 'Өөрчлөлтийг баталгаажуулж чадсангүй.')
    }

    const committed = parseStoredStoreData(result.snapshot.val())
    if (!committed) throw new ApiError(500, 'Хадгалсан өгөгдлийг шалгаж чадсангүй.')
    let publicCatalogWarning: string | null = null
    try {
      await getFirebaseAdminDatabase().ref('publicCatalog').set(toPublicCatalog(committed))
    } catch (error) {
      console.error('Public catalog sync failed:', error)
      publicCatalogWarning = 'Өгөгдөл хадгалагдсан боловч нийтийн каталогийг шинэчилж чадсангүй.'
    }
    return Response.json({ data: committed, warning: publicCatalogWarning })
  } catch (error) {
    return apiErrorResponse(error)
  }
}
