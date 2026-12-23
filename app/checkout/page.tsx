'use client'

import { useRef, useState, type FormEvent } from 'react'
import Link from 'next/link'
import { CheckCircle2 } from 'lucide-react'
import { PageHeading, StoreFooter, StoreHeader } from '@/components/shared'
import { useMockData } from '@/components/mock-data-provider'
import { formatMnt, getCartRows, getCartSummary } from '@/lib/mock-data'
import { CheckoutInputSchema } from '@/lib/validation'

export default function Checkout() {
  const { data, loading, placeOrder } = useMockData()
  const [done, setDone] = useState('')
  const [error, setError] = useState('')
  const submitting = useRef(false)
  const rows = getCartRows(data)
  const totals = getCartSummary(data)
  const hasBank = Boolean(data.settings.bankName && data.settings.bankAccountNumber)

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

    try {
      const orderId = await placeOrder(parsed.data)
      setDone(orderId)
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : 'Захиалга хадгалахад алдаа гарлаа.')
      submitting.current = false
    }
  }

  return <main className="store-page">
    <StoreHeader/>
    <section className="content-shell">
      <PageHeading eyebrow="ЗАХИАЛГА" title="Төлбөр ба хүргэлт" description="Захиалга Firebase-д хадгалагдана. Шилжүүлгийг админ баталгаажуулсны дараа боловсруулна."/>
      {loading ? <p role="status">Захиалгын мэдээлэл ачаалж байна…</p> : done ? <div className="checkout-success">
        <CheckCircle2 size={40}/>
        <h2>Захиалга бүртгэгдлээ</h2>
        <p>{done} · Төлбөр баталгаажихыг хүлээж байна.</p>
        <Link className="primary-btn" href="/account/orders">Захиалгаа харах</Link>
      </div> : !rows.length ? <div className="empty-cart">
        <p>Сагсанд захиалах ном алга.</p>
        <Link className="primary-btn" href="/books">Ном үзэх</Link>
      </div> : <form className="checkout-layout" onSubmit={submitOrder}>
        <div className="checkout-fields">
          <h2>Хүргэлтийн мэдээлэл</h2>
          <label>Овог нэр *<input name="name" required defaultValue={data.customers.find(customer => customer.id === data.userAccount.customerId)?.name}/></label>
          <div className="form-pair">
            <label>Утас *<input name="phone" required type="tel"/></label>
            <label>Имэйл *<input name="email" required type="email" defaultValue={data.customers.find(customer => customer.id === data.userAccount.customerId)?.email}/></label>
          </div>
          <div className="form-pair">
            <label>Хот/аймаг *<input name="city" required/></label>
            <label>Дүүрэг/сум *<input name="district" required/></label>
          </div>
          <label>Хүргэлтийн хаяг *<textarea name="address" required rows={3}/></label>
          <label>Тэмдэглэл<textarea name="note" rows={2}/></label>
          <h2>Төлбөр</h2>
          <label className="payment-option">Банкны шилжүүлэг</label>
          {hasBank ? <p>{data.settings.bankName} · {data.settings.bankAccountName} · {data.settings.bankAccountNumber}</p> : <p>Банкны дансны мэдээлэл одоогоор тохируулаагүй.</p>}
          <label>Шилжүүлгийн лавлах (сонголтоор)<input name="receiptReference"/></label>
          {error && <p role="alert">{error}</p>}
          <button className="primary-btn">Захиалга үүсгэх</button>
        </div>
        <aside className="cart-summary">
          <h2>Таны захиалга</h2>
          {rows.map(row => <p key={row.bookSlug}><span>{row.book?.title ?? 'Ном'} × {row.quantity}</span><b>{formatMnt(row.lineTotal)}</b></p>)}
          <p><span>Хүргэлт</span><b>{formatMnt(totals.deliveryFee)}</b></p>
          <hr/>
          <p className="cart-total"><span>Нийт</span><b>{formatMnt(totals.total)}</b></p>
        </aside>
      </form>}
    </section>
    <StoreFooter/>
  </main>
}
