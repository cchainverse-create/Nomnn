'use client'

import { useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { ArrowRight, Minus, Plus, ShoppingCart } from 'lucide-react'
import { useMockData } from './mock-data-provider'
import { formatMnt, getCartRows, getCartSummary, MAX_COPIES } from '@/lib/mock-data'

/** Sets how many copies are in the cart. The number can also be typed, for larger orders. */
export function QuantityPicker({ bookSlug, title, quantity, allowRemove = false }: { bookSlug: string; title: string; quantity: number; allowRemove?: boolean }) {
  const { setCartQuantity, removeFromCart } = useMockData()
  const [draft, setDraft] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function change(next: number) {
    setBusy(true)
    if (next < 1) await removeFromCart(bookSlug)
    else await setCartQuantity(bookSlug, Math.min(next, MAX_COPIES))
    setBusy(false)
  }
  async function commit() {
    if (draft === null) return
    const typed = Number(draft)
    if (Number.isInteger(typed) && typed >= 1 && typed !== quantity) await change(typed)
    setDraft(null)
  }

  return <div className="quantity" role="group" aria-label={`${title}: тоо ширхэг`}>
    <button type="button" aria-label="Хасах" disabled={busy || (quantity <= 1 && !allowRemove)} onClick={() => void change(quantity - 1)}><Minus size={14}/></button>
    <input type="number" inputMode="numeric" min={1} max={MAX_COPIES} step={1} aria-label="Тоо ширхэг" value={draft ?? quantity} disabled={busy}
      onChange={event => setDraft(event.target.value)} onBlur={() => void commit()} onKeyDown={event => { if (event.key === 'Enter') event.currentTarget.blur() }}/>
    <button type="button" aria-label="Нэмэх" disabled={busy || quantity >= MAX_COPIES} onClick={() => void change(quantity + 1)}><Plus size={14}/></button>
  </div>
}

/** Keeps the chosen books and the order button in view while browsing. */
export function OrderBar() {
  const pathname = usePathname()
  const { data, loading } = useMockData()
  const rows = getCartRows(data)
  if (loading || !rows.length || !(pathname === '/' || pathname.startsWith('/books') || pathname.startsWith('/audio-books'))) return null
  const count = rows.reduce((sum, row) => sum + row.quantity, 0)
  return <div className="order-bar" role="region" aria-label="Таны захиалга">
    <Link href="/cart" className="order-bar-summary"><ShoppingCart size={18}/><span><small>{count} ном сонгосон</small><b>{formatMnt(getCartSummary(data).subtotal)}</b></span></Link>
    <Link href={rows.every(row => row.available) ? '/checkout' : '/cart'} className="primary-btn">Захиалах <ArrowRight size={15}/></Link>
  </div>
}
