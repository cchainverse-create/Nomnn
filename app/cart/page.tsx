'use client'

import Image from 'next/image'
import Link from 'next/link'
import { Trash2 } from 'lucide-react'
import { PageHeading, StoreFooter, StoreHeader } from '@/components/shared'
import { QuantityPicker } from '@/components/cart-controls'
import { useMockData } from '@/components/mock-data-provider'
import { formatMnt, getCartRows, getCartSummary } from '@/lib/mock-data'

export default function Cart() {
  const { data, loading, removeFromCart } = useMockData()
  const rows = getCartRows(data)
  const totals = getCartSummary(data)

  return <main className="store-page"><StoreHeader/><section className="content-shell">
    <PageHeading eyebrow="ТАНЫ СОНГОЛТ" title="Сагс" description="Захиалгаа шалгаад үргэлжлүүлнэ үү."/>
    {loading ? <p role="status">Сагс ачаалж байна…</p> : !rows.length
      ? <div className="empty-cart"><p>Таны сагс хоосон байна.</p><Link className="primary-btn" href="/books">Ном үзэх</Link></div>
      : <div className="cart-layout">
        <div>{rows.map(row => <article className="cart-line" key={row.bookSlug}>
          {(row.book || row.audioBook) && <Image src={row.book?.cover ?? row.audioBook?.cover ?? '/covers/default.svg'} alt="" width={67} height={92}/>}
          <div><h2>{row.book?.title ?? row.audioBook?.title ?? 'Архивлагдсан ном'}</h2><p>{row.book?.author ?? row.audioBook?.author ?? 'Каталогоос олдсонгүй'}{row.isDigital ? ' · Аудио ном' : ''}{!row.available ? ' · Боломжгүй' : ''}</p><b>{row.book ? formatMnt(row.book.price) : row.audioBook ? formatMnt(row.audioBook.price) : '—'}</b></div>
          {row.isDigital ? <span/> : <QuantityPicker bookSlug={row.bookSlug} title={row.book?.title ?? 'Ном'} quantity={row.quantity}/>}
          <button type="button" className="remove-cart" onClick={() => void removeFromCart(row.bookSlug)} aria-label="Устгах"><Trash2 size={17}/></button>
        </article>)}</div>
        <aside className="cart-summary">
          <h2>Захиалгын дүн</h2>
          <p><span>Дэд дүн</span><b>{formatMnt(totals.subtotal)}</b></p>
          <p><span>Хүргэлт</span><b>{formatMnt(totals.deliveryFee)}</b></p>
          <hr/><p className="cart-total"><span>Нийт</span><b>{formatMnt(totals.total)}</b></p>
          {rows.every(row => row.available) ? <Link className="primary-btn" href="/checkout">Захиалга үргэлжлүүлэх</Link> : <p role="alert">Захиалах боломжгүй мөрийг устгана уу.</p>}
          <small>Дараагийн алхамд хүргэлтийн хаягаа оруулаад QPay-ээр төлнө.</small>
        </aside>
      </div>}
  </section><StoreFooter/></main>
}
