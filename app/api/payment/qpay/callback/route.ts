import { getStoredInvoice, confirmIfPaid } from '@/lib/qpay-orders'
import { isQpayConfigured } from '@/lib/qpay'
import { QpayRequestSchema } from '@/lib/validation'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

/** QPay calls this after a payment. It is only a hint: confirmIfPaid asks QPay for the real state. */
async function handle(request: Request) {
  const input = QpayRequestSchema.safeParse({ orderId: new URL(request.url).searchParams.get('order') })
  if (!input.success || !isQpayConfigured()) return new Response('NOT_FOUND', { status: 404 })
  try {
    const invoice = await getStoredInvoice(input.data.orderId)
    if (!invoice) return new Response('NOT_FOUND', { status: 404 })
    await confirmIfPaid(input.data.orderId, invoice)
    return new Response('SUCCESS', { headers: { 'Cache-Control': 'no-store' } })
  } catch (error) {
    console.error('QPay callback failed:', error instanceof Error ? error.message : 'unknown')
    return new Response('ERROR', { status: 500 })
  }
}

export const GET = handle
export const POST = handle
