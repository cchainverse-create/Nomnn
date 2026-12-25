'use client'

import { useState, type FormEvent } from 'react'
import { Check, X } from 'lucide-react'
import { useMockData } from './mock-data-provider'
import { StatusBadge } from './shared'
import { confirmMockPayment, formatMnt, formatMockDate, getOrderRows, getPaymentLabel, rejectMockPayment } from '@/lib/mock-data'

type OrderRow = ReturnType<typeof getOrderRows>[number]

export function OrderDetail({ order, onClose }: { order: OrderRow; onClose: () => void }) {
  const { updateData } = useMockData()
  const [busy, setBusy] = useState(false)
  const { payment, delivery } = order
  const address = [delivery.city, delivery.district, delivery.address].filter(Boolean).join(', ')

  async function save(update: Parameters<typeof updateData>[0]) {
    setBusy(true)
    await updateData(update)
    setBusy(false)
  }

  function saveTracking(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const trackingNumber = String(new FormData(event.currentTarget).get('trackingNumber') ?? '').trim()
    void save(current => ({ ...current, orders: current.orders.map(item => item.id === order.id ? { ...item, delivery: { ...item.delivery, trackingNumber } } : item) }))
  }

  function reject() {
    if (!payment || !window.confirm(`${order.id} захиалгын төлбөрийг буцааж, захиалгыг цуцлах уу?`)) return
    void save(current => rejectMockPayment(current, payment.id, 'Төлбөр баталгаажаагүй тул цуцалсан.'))
  }

  return <section className="order-detail" aria-label={`${order.id} дэлгэрэнгүй`}>
    <header><div><b>{order.id}</b><small>{order.date}</small></div><button type="button" onClick={onClose} aria-label="Хаах"><X size={17}/></button></header>
    <div className="order-detail-grid">
      <div>
        <h3>Хүргэлт</h3>
        <dl>
          <dt>Хүлээн авагч</dt><dd>{delivery.recipient}</dd>
          <dt>Утас</dt><dd><a href={`tel:${delivery.phone}`}>{delivery.phone}</a></dd>
          <dt>Имэйл</dt><dd>{order.customer?.email ?? '—'}</dd>
          <dt>Хаяг</dt><dd>{address || 'Аудио ном, хүргэлтгүй'}</dd>
          {delivery.note && <><dt>Тэмдэглэл</dt><dd>{delivery.note}</dd></>}
        </dl>
        {address && <form onSubmit={saveTracking}><label>Хүргэлтийн дугаар<input key={delivery.trackingNumber} name="trackingNumber" maxLength={100} defaultValue={delivery.trackingNumber ?? ''}/></label><button type="submit" className="admin-export" disabled={busy}>Хадгалах</button></form>}
      </div>
      <div>
        <h3>Захиалсан ном</h3>
        <ul>
          {order.items.map(item => <li key={item.bookSlug}><span>{item.titleSnapshot}{item.bookSlug.startsWith('audio:') ? ' (аудио)' : ''} × {item.quantity}</span><b>{formatMnt(item.unitPrice * item.quantity)}</b></li>)}
          <li><span>Хүргэлт</span><b>{formatMnt(order.deliveryFee)}</b></li>
          <li><span>Нийт</span><b>{formatMnt(order.total)}</b></li>
        </ul>
      </div>
      <div>
        <h3>Төлбөр</h3>
        {payment ? <>
          <StatusBadge>{getPaymentLabel(payment)}</StatusBadge>
          <dl>
            {payment.reportedAt && <><dt>Мэдэгдсэн</dt><dd>{formatMockDate(payment.reportedAt)}</dd></>}
            <dt>Лавлах</dt><dd>{payment.receiptReference || '—'}</dd>
          </dl>
          {payment.status === 'pending' && <div className="order-detail-actions">
            <button type="button" className="primary-btn" disabled={busy} onClick={() => void save(current => confirmMockPayment(current, payment.id))}><Check size={15}/>Төлбөр батлах</button>
            <button type="button" className="admin-export" disabled={busy} onClick={reject}>Цуцлах</button>
          </div>}
        </> : <p>Төлбөрийн бүртгэлгүй.</p>}
      </div>
    </div>
  </section>
}
