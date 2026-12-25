'use client'

import { useCallback, useEffect, useState, type FormEvent } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { Check, CheckCircle2, Clock, Copy, QrCode, RefreshCw, XCircle } from 'lucide-react'
import { useMockData, type QpayState } from './mock-data-provider'
import { formatMnt, getOrderRows, getTransferReference } from '@/lib/mock-data'

const REFRESH_INTERVAL = 30_000
const QPAY_INTERVAL = 15_000

function CopyRow({ label, value, copyValue = value }: { label: string; value: string; copyValue?: string }) {
  const [copied, setCopied] = useState(false)
  async function copy() {
    try {
      await navigator.clipboard.writeText(copyValue)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1500)
    } catch {
      // The value stays selectable when the browser blocks clipboard access.
    }
  }
  return <div className="pay-row"><span>{label}</span><b>{value}</b><button type="button" onClick={() => void copy()} aria-label={`${label} хуулах`}>{copied ? <Check size={15}/> : <Copy size={15}/>}</button></div>
}

export function OrderPayment() {
  const reference = useSearchParams().get('order') ?? ''
  const { data, loading, refreshGuestData, reportOrderPayment, syncQpay } = useMockData()
  const [error, setError] = useState('')
  const [sending, setSending] = useState(false)
  const order = getOrderRows(data).find(item => getTransferReference(item.id) === reference)
  const payment = order?.payment
  const waiting = payment?.status === 'pending'
  const orderId = order?.id ?? ''
  const [qpay, setQpay] = useState<QpayState | null>(null)
  const [qpayError, setQpayError] = useState('')
  const [checking, setChecking] = useState(false)

  const checkQpay = useCallback(async () => {
    setChecking(true)
    try {
      setQpay(await syncQpay(orderId))
      setQpayError('')
    } catch (checkError) {
      setQpayError(checkError instanceof Error ? checkError.message : 'QPay-тэй холбогдож чадсангүй.')
    } finally {
      setChecking(false)
    }
  }, [orderId, syncQpay])

  useEffect(() => {
    if (waiting && orderId) void checkQpay()
  }, [waiting, orderId, checkQpay])

  // The server also learns about payments from QPay's callback; this covers a missed or delayed one.
  const qpayActive = waiting && qpay?.enabled === true
  useEffect(() => {
    if (!qpayActive) return
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') void checkQpay()
    }, QPAY_INTERVAL)
    return () => window.clearInterval(timer)
  }, [qpayActive, checkQpay])

  // Show the admin's confirmation without a manual reload.
  useEffect(() => {
    if (!waiting) return
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') void refreshGuestData()
    }, REFRESH_INTERVAL)
    return () => window.clearInterval(timer)
  }, [waiting, refreshGuestData])

  if (!order || !payment) {
    if (loading) return <p role="status">Захиалга ачаалж байна…</p>
    return <div className="empty-cart"><p>Захиалга олдсонгүй. Захиалга хийсэн төхөөрөмж эсвэл бүртгэлээрээ нэвтэрч үзнэ үү.</p><Link className="primary-btn" href="/account/orders">Миний захиалга</Link></div>
  }

  async function report(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!order) return
    const receiptReference = String(new FormData(event.currentTarget).get('receiptReference') ?? '')
    setSending(true)
    setError('')
    try {
      await reportOrderPayment(order.id, receiptReference)
    } catch (reportError) {
      setError(reportError instanceof Error ? reportError.message : 'Мэдээллийг илгээж чадсангүй.')
    } finally {
      setSending(false)
    }
  }

  const { settings } = data
  const hasAccount = Boolean(settings.bankName && settings.bankAccountNumber)
  const hasAudio = order.items.some(item => item.bookSlug.startsWith('audio:'))

  if (payment.status === 'paid') return <div className="checkout-success">
    <CheckCircle2 size={40}/><h2>Төлбөр баталгаажлаа</h2>
    <p>{order.id} · {formatMnt(order.total)}</p>
    {hasAudio && <p><Link className="text-link" href="/account/library">Аудио номоо сонсох</Link></p>}
    <Link className="primary-btn" href="/account/orders">Захиалгаа харах</Link>
  </div>

  if (!waiting) return <div className="checkout-success is-rejected">
    <XCircle size={40}/><h2>Захиалга цуцлагдсан</h2>
    <p>{payment.reviewNote || 'Төлбөр баталгаажаагүй.'}</p>
    <p>Асуух зүйл байвал {settings.phone || settings.contactEmail || 'дэлгүүртэй'} холбогдоно уу.</p>
    <Link className="primary-btn" href="/books">Ном үзэх</Link>
  </div>

  return <div className="checkout-layout">
    {qpay?.enabled && qpay.qrImage ? <div className="checkout-fields">
      <div className="pay-panel">
        <div className="pay-qr"><Image src={`data:image/png;base64,${qpay.qrImage}`} alt="QPay QR код" width={240} height={240} unoptimized/></div>
        <div className="pay-details">
          <CopyRow label="Төлөх дүн" value={formatMnt(order.total)} copyValue={String(order.total)}/>
          <p>Банкны аппаараа QR кодыг уншуулна уу. Төлбөр орсны дараа захиалга өөрөө баталгаажна.</p>
          <button type="button" className="primary-btn" disabled={checking} onClick={() => void checkQpay()}><RefreshCw size={16}/>{checking ? 'Шалгаж байна…' : 'Төлбөр шалгах'}</button>
        </div>
      </div>
      {qpayError && <p role="alert" className="form-error">{qpayError}</p>}
      {!!qpay.links?.length && <div className="pay-banks"><b>Утаснаасаа төлж байвал банкаа сонгоно уу</b><div>{qpay.links.map(bank => <a key={bank.link} href={bank.link}>{bank.description || bank.name}</a>)}</div></div>}
    </div> : !qpay && !qpayError ? <div className="checkout-fields"><p role="status">Төлбөрийн QR код бэлдэж байна…</p></div> : <div className="checkout-fields">
      {qpayError && <p role="alert" className="form-error">{qpayError} <button type="button" className="text-link" disabled={checking} onClick={() => void checkQpay()}>Дахин оролдох</button></p>}
      {payment.reportedAt && <p className="pay-notice" role="status"><Clock size={16}/>Төлбөрийг шалгаж байна. Баталгаажмагц энэ хуудсанд харагдана.</p>}
      <div className="pay-panel">
        <div className="pay-qr">{settings.paymentQrImage
          ? <Image src={settings.paymentQrImage} alt="Төлбөрийн QR код" width={240} height={240} unoptimized/>
          : <div><QrCode size={44}/><small>QR код одоогоор ороогүй байна</small></div>}</div>
        <div className="pay-details">
          <CopyRow label="Төлөх дүн" value={formatMnt(order.total)} copyValue={String(order.total)}/>
          <CopyRow label="Гүйлгээний утга" value={getTransferReference(order.id)}/>
          {hasAccount && <>
            <CopyRow label={settings.bankName} value={settings.bankAccountNumber}/>
            {settings.bankAccountName && <CopyRow label="Хүлээн авагч" value={settings.bankAccountName}/>}
          </>}
          {!hasAccount && !settings.paymentQrImage && <p>Захиалга бүртгэгдсэн. Төлбөрийн зааврыг {settings.phone || settings.contactEmail || 'дэлгүүрээс'} лавлана уу.</p>}
        </div>
      </div>
      <p className="pay-hint">Гүйлгээний утга дээр <b>{getTransferReference(order.id)}</b> гэж заавал бичээрэй. Ингэснээр төлбөрийг тань хурдан баталгаажуулна.</p>
      {settings.paymentInstructions && <p className="pay-hint">{settings.paymentInstructions}</p>}
      {!payment.reportedAt && <form className="pay-form" onSubmit={report}>
        <label>Шилжүүлсэн дансны нэр эсвэл гүйлгээний дугаар (заавал биш)<input name="receiptReference" maxLength={120}/></label>
        {error && <p role="alert" className="form-error">{error}</p>}
        <button className="primary-btn" disabled={sending}><Check size={16}/>{sending ? 'Илгээж байна…' : 'Би төлбөрөө төлсөн'}</button>
      </form>}
    </div>}
    <aside className="cart-summary">
      <h2>Захиалга {order.id}</h2>
      {order.items.map(item => <p key={item.bookSlug}><span>{item.titleSnapshot} × {item.quantity}</span><b>{formatMnt(item.unitPrice * item.quantity)}</b></p>)}
      <p><span>Хүргэлт</span><b>{formatMnt(order.deliveryFee)}</b></p>
      <hr/>
      <p className="cart-total"><span>Нийт</span><b>{formatMnt(order.total)}</b></p>
      {order.delivery.address && <p><span>Хаяг</span><b>{[order.delivery.city, order.delivery.district, order.delivery.address].filter(Boolean).join(', ')}</b></p>}
      <Link className="text-link" href="/account/orders">Миний захиалга</Link>
    </aside>
  </div>
}
