'use client'

import Image from 'next/image'
import Link from 'next/link'
import { Minus, Plus, Trash2 } from 'lucide-react'
import { PageHeading, StoreFooter, StoreHeader } from '@/components/shared'
import { useMockData } from '@/components/mock-data-provider'
import { formatMnt, getCartRows, getCartSummary } from '@/lib/mock-data'

export default function Cart() {
  const { data, loading, setCartQuantity, removeFromCart } = useMockData()
  const rows = getCartRows(data)
  const totals = getCartSummary(data)

  return <main className="store-page"><StoreHeader/><section className="content-shell">
    <PageHeading eyebrow="ТАНЫ СОНГОЛТ" title="Сагс" description="Захиалгаа шалгаад үргэлжлүүлнэ үү."/>
    {loading ? <p role="status">Сагс ачаалж байна…</p> : !rows.length
      ? <div className="empty-cart"><p>Таны сагс хоосон байна.</p><Link className="primary-btn" href="/books">Ном үзэх</Link></div>
      : <div className="cart-layout">
        <div>{rows.map(row => <article className="cart-line" key={row.bookSlug}>
          {row.book && <Image src={row.book.cover} alt="" width={67} height={92}/>}
          <div><h2>{row.book?.title ?? 'Архивлагдсан ном'}</h2><p>{row.book?.author ?? 'Каталогоос олдсонгүй'}{!row.available ? ' · Нөөц хүрэлцэхгүй' : ''}</p><b>{row.book ? formatMnt(row.book.price) : '—'}</b></div>
          <div className="quantity">
            <button type="button" aria-label="Хасах" onClick={() => void setCartQuantity(row.bookSlug, row.quantity - 1)} disabled={row.quantity <= 1}><Minus size={14}/></button>
            <span>{row.quantity}</span>
            <button type="button" aria-label="Нэмэх" disabled={!row.available || row.quantity >= row.stock} onClick={() => void setCartQuantity(row.bookSlug, row.quantity + 1)}><Plus size={14}/></button>
          </div>
          <button type="button" className="remove-cart" onClick={() => void removeFromCart(row.bookSlug)} aria-label="Устгах"><Trash2 size={17}/></button>
        </article>)}</div>
        <aside className="cart-summary">
          <h2>Захиалгын дүн</h2>
          <p><span>Дэд дүн</span><b>{formatMnt(totals.subtotal)}</b></p>
          <p><span>Хүргэлт</span><b>{formatMnt(totals.deliveryFee)}</b></p>
          <hr/><p className="cart-total"><span>Нийт</span><b>{formatMnt(totals.total)}</b></p>
          {rows.every(row => row.available) ? <Link className="primary-btn" href="/checkout">Захиалга үргэлжлүүлэх</Link> : <p role="alert">Нөөцөө шалгах эсвэл боломжгүй мөрийг устгана уу.</p>}
          <small>Захиалга Firebase-д хадгалагдана. Бодит төлбөр шилжүүлэг баталгаажуулсны дараа боловсруулагдана.</small>
        </aside>
      </div>}
  </section><StoreFooter/></main>
}
