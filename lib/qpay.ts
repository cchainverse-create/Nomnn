/** Server-only client for the QPay Merchant V2 API: https://developer.qpay.mn */
export type QpayBankLink = { name: string; description: string; link: string }
export type QpayInvoice = { invoiceId: string; amount: number; qrImage: string; links: QpayBankLink[]; createdAt: string }

const DEFAULT_BASE_URL = 'https://merchant.qpay.mn'
const TIMEOUT_MS = 12_000

let cachedToken: { value: string; expiresAt: number } | null = null

function readConfig() {
  const clientId = process.env.QPAY_CLIENT_ID?.trim()
  const clientSecret = process.env.QPAY_CLIENT_SECRET?.trim()
  const invoiceCode = process.env.QPAY_INVOICE_CODE?.trim()
  if (!clientId || !clientSecret || !invoiceCode) return null
  return { clientId, clientSecret, invoiceCode, baseUrl: (process.env.QPAY_BASE_URL?.trim() || DEFAULT_BASE_URL).replace(/\/+$/, '') }
}

export function isQpayConfigured(): boolean { return readConfig() !== null }

function requireConfig() {
  const config = readConfig()
  if (!config) throw new Error('QPay is not configured')
  return config
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

async function getToken(): Promise<string> {
  if (cachedToken && cachedToken.expiresAt > Date.now() + 60_000) return cachedToken.value
  const config = requireConfig()
  const response = await fetch(`${config.baseUrl}/v2/auth/token`, {
    method: 'POST',
    headers: { Authorization: `Basic ${Buffer.from(`${config.clientId}:${config.clientSecret}`).toString('base64')}` },
    cache: 'no-store',
    signal: AbortSignal.timeout(TIMEOUT_MS),
  })
  if (!response.ok) throw new Error(`QPay auth failed: ${response.status}`)
  const body: unknown = await response.json()
  if (!isRecord(body) || typeof body.access_token !== 'string') throw new Error('QPay auth response is invalid')
  // expires_in is an absolute Unix time in seconds, not a duration.
  const expiresAt = Number(body.expires_in) * 1000
  cachedToken = { value: body.access_token, expiresAt: Number.isFinite(expiresAt) ? expiresAt : 0 }
  return cachedToken.value
}

async function call(method: 'POST' | 'DELETE', path: string, body?: unknown): Promise<unknown> {
  const { baseUrl } = requireConfig()
  const send = async () => fetch(`${baseUrl}${path}`, {
    method,
    headers: { Authorization: `Bearer ${await getToken()}`, ...(body ? { 'Content-Type': 'application/json' } : {}) },
    body: body ? JSON.stringify(body) : undefined,
    cache: 'no-store',
    signal: AbortSignal.timeout(TIMEOUT_MS),
  })
  let response = await send()
  if (response.status === 401 || response.status === 403) {
    // QPay may rotate tokens early; its guide allows one retry with a new one.
    cachedToken = null
    response = await send()
  }
  if (!response.ok) throw new Error(`QPay ${path.split('/').slice(0, 4).join('/')} failed: ${response.status}`)
  return method === 'DELETE' ? null : response.json()
}

/** Bank app links are opened by the browser, so script-like schemes are dropped. */
export function parseBankLinks(value: unknown): QpayBankLink[] {
  if (!Array.isArray(value)) return []
  return value.flatMap(item => {
    if (!isRecord(item) || typeof item.link !== 'string') return []
    const link = item.link.trim()
    if (!/^[a-z][a-z0-9+.-]*:/i.test(link) || /^(javascript|data|vbscript|file|blob):/i.test(link)) return []
    const name = typeof item.name === 'string' ? item.name : ''
    const description = typeof item.description === 'string' ? item.description : ''
    return name || description ? [{ name, description, link }] : []
  })
}

export async function createQpayInvoice(input: { reference: string; amount: number; callbackUrl: string }): Promise<QpayInvoice> {
  const { invoiceCode } = requireConfig()
  const body = await call('POST', '/v2/invoice', {
    invoice_code: invoiceCode,
    sender_invoice_no: input.reference,
    invoice_receiver_code: 'terminal',
    invoice_description: `Захиалга ${input.reference}`,
    amount: input.amount,
    callback_url: input.callbackUrl,
  })
  if (!isRecord(body) || typeof body.invoice_id !== 'string' || typeof body.qr_image !== 'string') throw new Error('QPay invoice response is invalid')
  const qrImage = body.qr_image.replace(/^data:image\/png;base64,/, '').replace(/\s/g, '')
  if (!/^[A-Za-z0-9+/]+=*$/.test(qrImage)) throw new Error('QPay QR image is invalid')
  return { invoiceId: body.invoice_id, amount: input.amount, qrImage, links: parseBankLinks(body.urls), createdAt: new Date().toISOString() }
}

/** Returns the QPay payment id once PAID rows cover the whole amount, otherwise null. */
export function findFullPayment(body: unknown, amount: number): string | null {
  if (!isRecord(body) || !Array.isArray(body.rows)) return null
  const paid = body.rows.filter(isRecord).filter(row => row.payment_status === 'PAID')
  const total = paid.reduce((sum, row) => sum + (Number(row.payment_amount) || 0), 0)
  if (!paid.length || total < amount) return null
  return String(paid[0].payment_id ?? '') || 'PAID'
}

export async function checkQpayInvoice(invoice: Pick<QpayInvoice, 'invoiceId' | 'amount'>): Promise<string | null> {
  const body = await call('POST', '/v2/payment/check', { object_type: 'INVOICE', object_id: invoice.invoiceId, offset: { page_number: 1, page_limit: 100 } })
  return findFullPayment(body, invoice.amount)
}

export async function cancelQpayInvoice(invoiceId: string): Promise<void> {
  await call('DELETE', `/v2/invoice/${encodeURIComponent(invoiceId)}`)
}
