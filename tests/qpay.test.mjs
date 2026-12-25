import assert from 'node:assert/strict'
import test from 'node:test'
import qpay from '../scripts/load-qpay.mjs'

const { checkQpayInvoice, createQpayInvoice, findFullPayment, isQpayConfigured, parseBankLinks } = qpay

test('QPay stays off until every credential is set', () => {
  delete process.env.QPAY_CLIENT_ID
  assert.equal(isQpayConfigured(), false)
})

test('only PAID rows that cover the whole amount count as paid', () => {
  const row = (payment_status, payment_amount) => ({ payment_id: 'p1', payment_status, payment_amount })
  assert.equal(findFullPayment({ rows: [row('PAID', '25000.00')] }, 25000), 'p1')
  assert.equal(findFullPayment({ rows: [row('PAID', 10000), row('PAID', 15000)] }, 25000), 'p1')
  assert.equal(findFullPayment({ rows: [row('PAID', 24999)] }, 25000), null)
  assert.equal(findFullPayment({ rows: [row('NEW', 25000), row('FAILED', 25000)] }, 25000), null)
  assert.equal(findFullPayment({ count: 1, paid_amount: 25000 }, 25000), null)
  assert.equal(findFullPayment(null, 0), null)
})

test('script links from the bank list are dropped', () => {
  assert.deepEqual(parseBankLinks([{ name: 'Khan', description: 'Хаан', link: 'khanbank://q?x=1' }, { name: 'bad', link: 'javascript:alert(1)' }, { link: 'https://x.mn' }]), [{ name: 'Khan', description: 'Хаан', link: 'khanbank://q?x=1' }])
})

test('the token is reused, and refreshed once when QPay rejects it', async t => {
  Object.assign(process.env, { QPAY_CLIENT_ID: 'id', QPAY_CLIENT_SECRET: 'secret', QPAY_INVOICE_CODE: 'CODE', QPAY_BASE_URL: 'https://qpay.test' })
  let tokens = 0
  let rejectNext = false
  const sent = []
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    if (url.endsWith('/v2/auth/token')) {
      assert.equal(init.headers.Authorization, `Basic ${Buffer.from('id:secret').toString('base64')}`)
      return Response.json({ access_token: `t${++tokens}`, expires_in: Math.floor(Date.now() / 1000) + 3600 })
    }
    sent.push([url, init.headers.Authorization, JSON.parse(init.body)])
    if (rejectNext) { rejectNext = false; return new Response('', { status: 401 }) }
    return url.endsWith('/v2/invoice') ? Response.json({ invoice_id: 'inv', qr_image: 'iVBORw0=', urls: [] }) : Response.json({ rows: [] })
  })
  const invoice = await createQpayInvoice({ reference: 'NOM-2026-1', amount: 5000, callbackUrl: 'https://shop.test/cb' })
  assert.equal(invoice.invoiceId, 'inv')
  assert.deepEqual(sent[0][2], { invoice_code: 'CODE', sender_invoice_no: 'NOM-2026-1', invoice_receiver_code: 'terminal', invoice_description: 'Захиалга NOM-2026-1', amount: 5000, callback_url: 'https://shop.test/cb' })
  assert.equal(await checkQpayInvoice(invoice), null)
  assert.equal(tokens, 1)
  rejectNext = true
  assert.equal(await checkQpayInvoice(invoice), null)
  assert.equal(tokens, 2)
  assert.equal(sent.at(-1)[1], 'Bearer t2')
})
