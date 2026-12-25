import { ApiError, apiErrorResponse, requireSameOrigin, runDatabaseTransaction } from '@/lib/firebase-admin'
import { finalizeStoreUpdate, parseStoredStoreData, reportPayment } from '@/lib/mock-data'
import { requireOwnOrder } from '@/lib/order-ownership'
import { PaymentReportSchema } from '@/lib/validation'

export const runtime = 'nodejs'

/** The customer says they have paid. This only flags the order; an admin confirms the money arrived. */
export async function POST(request: Request) {
  try {
    requireSameOrigin(request)
    let body: unknown
    try { body = await request.json() } catch { throw new ApiError(400, 'Төлбөрийн мэдээлэл буруу байна.') }
    const input = PaymentReportSchema.safeParse(body)
    if (!input.success) throw new ApiError(400, 'Төлбөрийн мэдээллийг шалгана уу.')

    await requireOwnOrder(request, input.data.orderId)

    let failure = ''
    const result = await runDatabaseTransaction('siteData', current => {
      failure = ''
      const data = parseStoredStoreData(current)
      if (!data) {
        failure = 'Дэлгүүрийн мэдээллийг уншиж чадсангүй.'
        return
      }
      try {
        return finalizeStoreUpdate(reportPayment(data, input.data.orderId, input.data.receiptReference), 'guest-payment')
      } catch (error) {
        failure = error instanceof Error ? error.message : 'Төлбөрийн мэдээллийг хадгалж чадсангүй.'
        return
      }
    })
    if (!result.committed) throw new ApiError(409, failure || 'Төлбөрийн мэдээллийг хадгалж чадсангүй. Дахин оролдоно уу.')
    return Response.json({ ok: true }, { headers: { 'Cache-Control': 'no-store' } })
  } catch (error) {
    return apiErrorResponse(error)
  }
}
