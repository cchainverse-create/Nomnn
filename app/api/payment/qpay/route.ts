import { ApiError, apiErrorResponse, getFirebaseAdminDatabase, requireSameOrigin } from '@/lib/firebase-admin'
import { parseStoredStoreData } from '@/lib/mock-data'
import { requireOwnOrder } from '@/lib/order-ownership'
import { isQpayConfigured } from '@/lib/qpay'
import { confirmIfPaid, getOrCreateInvoice } from '@/lib/qpay-orders'
import { QpayRequestSchema } from '@/lib/validation'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const noStore = { headers: { 'Cache-Control': 'no-store' } }

/** Returns the order's QPay QR code, creating the invoice on first use, and confirms the order once it is paid. */
export async function POST(request: Request) {
  try {
    requireSameOrigin(request)
    let body: unknown
    try { body = await request.json() } catch { throw new ApiError(400, 'Төлбөрийн мэдээлэл буруу байна.') }
    const input = QpayRequestSchema.safeParse(body)
    if (!input.success) throw new ApiError(400, 'Төлбөрийн мэдээллийг шалгана уу.')
    if (!isQpayConfigured()) return Response.json({ enabled: false }, noStore)

    const { orderId } = input.data
    await requireOwnOrder(request, orderId)
    const data = parseStoredStoreData((await (await getFirebaseAdminDatabase()).ref('siteData').get()).val())
    const payment = data?.payments.find(item => item.orderId === orderId)
    if (!payment) throw new ApiError(404, 'Захиалга олдсонгүй.')
    if (payment.status !== 'pending' || payment.amount <= 0) return Response.json({ enabled: true, settled: payment.status !== 'pending' }, noStore)

    try {
      const origin = process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/+$/, '') || new URL(request.url).origin
      const invoice = await getOrCreateInvoice(orderId, payment.amount, origin)
      const settled = await confirmIfPaid(orderId, invoice)
      return Response.json({ enabled: true, settled, qrImage: invoice.qrImage, links: invoice.links }, noStore)
    } catch (error) {
      console.error('QPay request failed:', error instanceof Error ? error.message : 'unknown')
      throw new ApiError(502, 'QPay-тэй холбогдож чадсангүй. Түр хүлээгээд дахин оролдоно уу.')
    }
  } catch (error) {
    return apiErrorResponse(error)
  }
}
