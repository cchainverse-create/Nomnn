'use client'

import Image from 'next/image'
import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { useMockData } from '@/components/mock-data-provider'
import { PageHeading, StatusBadge } from '@/components/shared'
import { formatMnt, getOrderRows, ORDER_STATUS_LABELS } from '@/lib/mock-data'

export default function AccountOrders() {
  const { data } = useMockData()
  const orders = getOrderRows(data).filter(order => order.customerId === data.userAccount.customerId)
  return <><PageHeading eyebrow="ХУВИЙН БУЛАН" title="Миний захиалгууд" description="Захиалгын төлөв болон дэлгэрэнгүй мэдээлэл."/><div className="account-order-list">{orders.map(order => <article className="customer-order-card" key={order.id}><div className="account-order-head"><div><b>{order.id}</b><small>{order.date}</small></div><StatusBadge>{ORDER_STATUS_LABELS[order.status]}</StatusBadge></div>{order.items.map((item, index) => { const book = data.books.find(candidate => candidate.slug === item.bookSlug); return <div className="account-order-product" key={`${order.id}-${index}`}><Image src={book?.cover ?? '/covers/diplom.svg'} alt="" width={52} height={69}/><div><b>{book?.title ?? 'Ном'}</b><small>Тоо ширхэг: {item.quantity}</small><strong>{formatMnt(item.unitPrice * item.quantity)}</strong></div></div>})}<Link href="/account/orders" className="text-link">Дэлгэрэнгүй <ArrowRight size={14}/></Link></article>)}</div></>
}
