import { getFirebaseAdminDatabase, runDatabaseTransaction } from '@/lib/firebase-admin'
import { confirmMockPayment, finalizeStoreUpdate, getTransferReference, parseStoredStoreData } from '@/lib/mock-data'
import { cancelQpayInvoice, checkQpayInvoice, createQpayInvoice, isQpayConfigured, parseBankLinks, type QpayInvoice } from '@/lib/qpay'

const CHECK_INTERVAL_MS = 4_000
const lastChecks = new Map<string, number>()

// Order ids start with #, which is not allowed in database paths.
function invoicePath(orderId: string) { return `qpayInvoices/${getTransferReference(orderId)}` }

function parseInvoice(value: unknown): QpayInvoice | null {
  if (!value || typeof value !== 'object') return null
  const item = value as Partial<QpayInvoice>
  if (typeof item.invoiceId !== 'string' || typeof item.amount !== 'number' || typeof item.qrImage !== 'string') return null
  return { invoiceId: item.invoiceId, amount: item.amount, qrImage: item.qrImage, links: parseBankLinks(item.links), createdAt: String(item.createdAt ?? '') }
}

export async function getStoredInvoice(orderId: string): Promise<QpayInvoice | null> {
  return parseInvoice((await (await getFirebaseAdminDatabase()).ref(invoicePath(orderId)).get()).val())
}

export async function getOrCreateInvoice(orderId: string, amount: number, origin: string): Promise<QpayInvoice> {
  const stored = await getStoredInvoice(orderId)
  if (stored) return stored
  const invoice = await createQpayInvoice({ reference: getTransferReference(orderId), amount, callbackUrl: `${origin}/api/payment/qpay/callback?order=${encodeURIComponent(orderId)}` })
  // Two open tabs may both create one; only the stored invoice is ever shown and checked.
  const result = await (await getFirebaseAdminDatabase()).ref(invoicePath(orderId)).transaction(current => current ?? invoice, undefined, false)
  const kept = parseInvoice(result.snapshot.val())
  if (!kept) throw new Error('QPay invoice could not be stored')
  if (kept.invoiceId !== invoice.invoiceId) await cancelQpayInvoice(invoice.invoiceId).catch(() => undefined)
  return kept
}

/** Asks QPay itself whether the money arrived; neither the browser nor the callback caller is trusted. */
export async function confirmIfPaid(orderId: string, invoice: QpayInvoice): Promise<boolean> {
  const now = Date.now()
  if (now - (lastChecks.get(orderId) ?? 0) < CHECK_INTERVAL_MS) return false
  if (lastChecks.size > 1000) lastChecks.clear()
  lastChecks.set(orderId, now)

  const paymentId = await checkQpayInvoice(invoice)
  if (!paymentId) return false
  let problem = ''
  let alreadyPaid = false
  const result = await runDatabaseTransaction('siteData', current => {
    problem = ''
    alreadyPaid = false
    const data = parseStoredStoreData(current)
    const payment = data?.payments.find(item => item.orderId === orderId)
    if (!data || !payment) { problem = 'order not found'; return }
    if (payment.status === 'paid') { alreadyPaid = true; return }
    if (payment.amount > invoice.amount) { problem = 'amount mismatch'; return }
    try {
      const paid = confirmMockPayment(data, payment.id)
      return finalizeStoreUpdate({ ...paid, payments: paid.payments.map(item => item.id === payment.id ? { ...item, receiptReference: `QPay ${paymentId}`.slice(0, 120) } : item) }, 'qpay')
    } catch {
      problem = 'order is closed'
      return
    }
  })
  if (problem) {
    // Money arrived for an order that can no longer accept it: the store has to refund it by hand.
    console.error(`QPay payment ${paymentId} needs attention for ${orderId}: ${problem}`)
    return false
  }
  return result.committed || alreadyPaid
}

/** A cancelled order must not stay payable in the customer's bank app. */
export async function cancelOrderInvoices(orderIds: string[]): Promise<void> {
  if (!isQpayConfigured()) return
  await Promise.all(orderIds.map(async orderId => {
    try {
      const invoice = await getStoredInvoice(orderId)
      if (invoice) await cancelQpayInvoice(invoice.invoiceId)
    } catch (error) {
      console.error(`QPay invoice for ${orderId} could not be cancelled:`, error instanceof Error ? error.message : 'unknown')
    }
  }))
}
