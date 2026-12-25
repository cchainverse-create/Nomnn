'use client'

import { useRef, useState, type FormEvent } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { QrCode } from 'lucide-react'
import { PageHeading, StoreFooter, StoreHeader } from '@/components/shared'
import { useMockData } from '@/components/mock-data-provider'
import { formatMnt, getCartRows, getCartSummary, getTransferReference } from '@/lib/mock-data'
import { CheckoutInputSchema } from '@/lib/validation'
import { useFirebaseAuth } from '@/components/firebase-auth-provider'

export default function Checkout() {
  const { data, loading, placeOrder } = useMockData()
  const { user } = useFirebaseAuth()
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const submitting = useRef(false)
  const rows = getCartRows(data)
  const totals = getCartSummary(data)
  const hasPhysicalItems = rows.some(row => !row.isDigital)

  async function submitOrder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitting.current) return
    submitting.current = true
    setError('')

    const form = new FormData(event.currentTarget)
    const parsed = CheckoutInputSchema.safeParse(Object.fromEntries(form))
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Мэдээллээ шалгана уу.')
      submitting.current = false
      return
    }

    setBusy(true)
    try {
      const orderId = await placeOrder(parsed.data)
      router.replace(`/checkout/payment?order=${encodeURIComponent(getTransferReference(orderId))}`)
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : 'Захиалга хадгалахад алдаа гарлаа.')
      submitting.current = false
      setBusy(false)
    }
  }

  return <main className="store-page">
    <StoreHeader/>
    <section className="content-shell">
      <PageHeading eyebrow="ЗАХИАЛГА" title={hasPhysicalItems || !rows.length ? 'Хүргэлтийн мэдээлэл' : 'Захиалагчийн мэдээлэл'} description="Мэдээллээ оруулсны дараа QPay-ээр төлбөрөө төлнө."/>
      {busy && !rows.length ? <p role="status">Төлбөрийн хуудас руу шилжиж байна…</p> : loading ? <p role="status">Захиалгын мэдээлэл ачаалж байна…</p> : !rows.length ? <div className="empty-cart">
        <p>Сагсанд захиалах ном алга.</p>
        <Link className="primary-btn" href="/books">Ном үзэх</Link>
      </div> : <form className="checkout-layout" onSubmit={submitOrder}>
        <div className="checkout-fields">
          <h2>{hasPhysicalItems ? 'Хүлээн авах хүн, хаяг' : 'Холбоо барих мэдээлэл'}</h2>
          <label>Овог нэр *<input name="name" required defaultValue={user?.displayName ?? data.customers.find(customer => customer.id === data.userAccount.customerId)?.name}/></label>
          <div className="form-pair">
            <label>Утас *<input name="phone" required type="tel"/></label>
            <label>Имэйл *<input name="email" required type="email" defaultValue={user?.email ?? data.customers.find(customer => customer.id === data.userAccount.customerId)?.email}/></label>
          </div>
          {hasPhysicalItems && <div className="form-pair">
            <label>Хот/аймаг *<input name="city" required/></label>
            <label>Дүүрэг/сум *<input name="district" required/></label>
          </div>}
          {hasPhysicalItems && <label>Хүргэлтийн хаяг *<textarea name="address" required rows={3} placeholder="Хороо, гудамж/байр, тоот, орцны код"/></label>}
          <label>Нэмэлт тэмдэглэл<textarea name="note" rows={2}/></label>
          {error && <p role="alert" className="form-error">{error}</p>}
          <button className="primary-btn" disabled={busy}><QrCode size={16}/>{busy ? 'Захиалга үүсгэж байна…' : 'Захиалаад QPay-ээр төлөх'}</button>
        </div>
        <aside className="cart-summary">
          <h2>Таны захиалга</h2>
          {rows.map(row => <p key={row.bookSlug}><span>{row.book?.title ?? row.audioBook?.title ?? 'Ном'} × {row.quantity}</span><b>{formatMnt(row.lineTotal)}</b></p>)}
          <p><span>Хүргэлт</span><b>{formatMnt(totals.deliveryFee)}</b></p>
          <hr/>
          <p className="cart-total"><span>Нийт</span><b>{formatMnt(totals.total)}</b></p>
        </aside>
      </form>}
    </section>
    <StoreFooter/>
  </main>
}
