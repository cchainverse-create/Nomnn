import { getFirebaseAdminDatabase, requireAdmin, requireSameOrigin, runDatabaseTransaction, apiErrorResponse, ApiError } from '@/lib/firebase-admin'
import { emptyStoreData, finalizeStoreUpdate, isDigitalOrder, parseStoredStoreData } from '@/lib/mock-data'
import { cancelOrderInvoices } from '@/lib/qpay-orders'
import { toPublicCatalog } from '@/lib/store-server'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
  try {
    await requireAdmin(request)
    const database = await getFirebaseAdminDatabase()
    // Polling admins send the revision they hold, so unchanged data is not downloaded again.
    const since = new URL(request.url).searchParams.get('since')
    if (since !== null && String((await database.ref('siteData/revision').get()).val() ?? 0) === since) {
      return Response.json({ unchanged: true }, { headers: { 'Cache-Control': 'no-store' } })
    }
    const snapshot = await database.ref('siteData').get()
    if (!snapshot.exists()) return Response.json(emptyStoreData)
    const data = parseStoredStoreData(snapshot.val())
    if (!data) throw new ApiError(500, 'Firebase-ийн siteData бүтэц буруу байна.')
    try {
      await database.ref('publicCatalog').set(toPublicCatalog(data))
    } catch (error) {
      console.error('Public catalog privacy sync failed:', error)
    }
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

    let transactionFailure: 'invalid' | 'conflict' | 'payment' | null = null
    let cancelledOrderIds: string[] = []
    const result = await runDatabaseTransaction('siteData', current => {
      transactionFailure = null
      cancelledOrderIds = []
      const currentData = current === null ? emptyStoreData : parseStoredStoreData(current)
      if (!currentData) {
        transactionFailure = 'invalid'
        return
      }
      if (currentData.revision !== body.expectedRevision) {
        transactionFailure = 'conflict'
        return
      }
      const allowedTransitions: Record<'new' | 'processing' | 'shipped' | 'delivered' | 'cancelled', string[]> = { new: ['processing', 'cancelled'], processing: ['shipped', 'cancelled'], shipped: ['delivered'], delivered: [], cancelled: [] }
      for (const currentOrder of currentData.orders) {
        const nextOrder = submitted.orders.find(order => order.id === currentOrder.id)
        if (!nextOrder || nextOrder.status === currentOrder.status) continue
        const payment = submitted.payments.find(item => item.orderId === currentOrder.id)
        const completesDigital = currentOrder.status === 'new' && nextOrder.status === 'delivered' && isDigitalOrder(currentOrder)
        if ((!completesDigital && !allowedTransitions[currentOrder.status].includes(nextOrder.status))
          || (['processing', 'shipped', 'delivered'].includes(nextOrder.status) && payment?.status !== 'paid')
          || (nextOrder.status === 'cancelled' && payment?.status === 'paid')) {
          transactionFailure = 'payment'
          return
        }
        if (nextOrder.status === 'cancelled') cancelledOrderIds.push(nextOrder.id)
      }
      const updated = {
        ...submitted,
        revision: currentData.revision,
        writerId: admin.uid,
      }
      return finalizeStoreUpdate(updated, admin.uid)
    })

    if (!result.committed) {
      if (transactionFailure === 'invalid') throw new ApiError(500, 'Firebase-ийн siteData бүтэц буруу байна.')
      if (transactionFailure === 'conflict') throw new ApiError(409, 'Өгөгдөл өөр хэрэглэгчээр шинэчлэгдсэн байна. Хуудсаа шинэчлээд дахин оролдоно уу.')
      if (transactionFailure === 'payment') throw new ApiError(409, 'Захиалгыг зөв дарааллаар өөрчилж, төлбөр баталгаажсаны дараа хүргэлтэд шилжүүлнэ үү.')
      throw new ApiError(409, 'Өөрчлөлтийг баталгаажуулж чадсангүй.')
    }

    const committed = parseStoredStoreData(result.snapshot.val())
    if (!committed) throw new ApiError(500, 'Хадгалсан өгөгдлийг шалгаж чадсангүй.')
    if (cancelledOrderIds.length) await cancelOrderInvoices(cancelledOrderIds)
    let publicCatalogWarning: string | null = null
    try {
      await (await getFirebaseAdminDatabase()).ref('publicCatalog').set(toPublicCatalog(committed))
    } catch (error) {
      console.error('Public catalog sync failed:', error)
      publicCatalogWarning = 'Өгөгдөл хадгалагдсан боловч нийтийн каталогийг шинэчилж чадсангүй.'
    }
    return Response.json({ data: committed, warning: publicCatalogWarning })
  } catch (error) {
    return apiErrorResponse(error)
  }
}
