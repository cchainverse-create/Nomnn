'use client'

import Image from 'next/image'
import Link from 'next/link'
import { ArrowRight, QrCode } from 'lucide-react'
import { useMockData } from '@/components/mock-data-provider'
import { PageHeading, StatusBadge } from '@/components/shared'
import { formatMnt, getOrderRows, getTransferReference, ORDER_STATUS_LABELS } from '@/lib/mock-data'

export default function AccountOrders() {
  const { data, loading } = useMockData()
  const orders = getOrderRows(data)
  return <>
    <PageHeading eyebrow="ХУВИЙН БУЛАН" title="Миний захиалгууд" description="Захиалгын төлөв болон дэлгэрэнгүй мэдээлэл."/>
    <div className="account-order-list">
      {orders.map(order => {
        const hasAudio = order.items.some(item => item.bookSlug.startsWith('audio:'))
        const address = [order.delivery.city, order.delivery.district, order.delivery.address].filter(Boolean).join(', ')
        return <article className="customer-order-card" key={order.id}>
          <div className="account-order-head"><div><b>{order.id}</b><small>{order.date}</small></div><StatusBadge>{ORDER_STATUS_LABELS[order.status]}</StatusBadge></div>
          {order.items.map(item => {
            const audio = item.bookSlug.startsWith('audio:') ? data.audioBooks.find(candidate => `audio:${candidate.id}` === item.bookSlug) : undefined
            const book = data.books.find(candidate => candidate.slug === item.bookSlug)
            return <div className="account-order-product" key={item.bookSlug}>
              <Image src={book?.cover ?? audio?.cover ?? '/covers/default.svg'} alt="" width={52} height={69}/>
              <div><b>{item.titleSnapshot}</b><small>{item.bookSlug.startsWith('audio:') ? 'Аудио ном' : `Тоо ширхэг: ${item.quantity}`}</small><strong>{formatMnt(item.unitPrice * item.quantity)}</strong></div>
            </div>
          })}
          <div className="customer-order-meta">
            {address && <p>Хүргэх хаяг: <b>{address}</b></p>}
            {order.delivery.trackingNumber && <p>Хүргэлтийн дугаар: <b>{order.delivery.trackingNumber}</b></p>}
            <p>Нийт дүн: <b>{formatMnt(order.total)}</b></p>
          </div>
          {order.payment?.status === 'pending' && <Link href={`/checkout/payment?order=${encodeURIComponent(getTransferReference(order.id))}`} className="text-link"><QrCode size={14}/>{order.payment.reportedAt ? 'Төлбөрийг шалгаж байна' : 'Төлбөр төлөх'} <ArrowRight size={14}/></Link>}
          {order.payment?.status === 'paid' && hasAudio && <Link href="/account/library" className="text-link">Аудио номоо сонсох <ArrowRight size={14}/></Link>}
        </article>
      })}
      {!orders.length && <p className="empty-results">{loading ? 'Захиалга ачаалж байна…' : 'Одоогоор захиалга алга.'}</p>}
    </div>
  </>
}
