'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { Archive, ChevronDown, FileText, Pencil, Plus, Search } from 'lucide-react'
import { AdminPageHeader } from './admin'
import { useMockData } from './mock-data-provider'
import { formatMnt, getOrderRows, ORDER_STATUS_LABELS, PAYMENT_STATUS_LABELS, type OrderStatus } from '@/lib/mock-data'
import { StatusBadge } from './shared'

export function BookManagement() {
  const { data, updateData } = useMockData()
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('')
  const categories = data.categories.filter(item => item.active && data.books.some(book => book.status === 'active' && book.categoryIds.includes(item.id)))
  const visible = useMemo(() => data.books.filter(book => book.status === 'active' && (!category || book.categoryIds.includes(category)) && `${book.title} ${book.author}`.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase())), [data.books, query, category])
  return <main className="admin-content"><AdminPageHeader title="Ном удирдах" subtitle="Номын сангаа удирдаж, бүтээлээ шинээр нэмээрэй."/><section className="admin-card management-card"><div className="table-toolbar"><label className="admin-search"><Search size={16}/><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Ном, зохиогч хайх…"/></label><label className="admin-filter"><select value={category} onChange={event => setCategory(event.target.value)}><option value="">Бүх ангилал</option>{categories.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select><ChevronDown size={15}/></label><Link className="primary-btn" href="/admin/books/new"><Plus size={16}/>Ном нэмэх</Link></div><div className="data-table-wrap"><table className="data-table"><thead><tr><th>Ном</th><th>Зохиогч</th><th>Ангилал</th><th>Үнэ</th><th>Төлөв</th><th>Үйлдэл</th></tr></thead><tbody>{visible.map(book => <tr key={book.slug}><td><div className="table-book"><Image src={book.cover} alt={book.title} width={36} height={49}/><b>{book.title}</b></div></td><td>{book.author}</td><td>{book.category}</td><td><b>{formatMnt(book.price)}</b></td><td><span className="availability">Идэвхтэй</span></td><td><div className="row-actions"><Link href={`/admin/books/${book.slug}/edit`} aria-label="Засах"><Pencil size={15}/></Link><button aria-label="Архивлах" title="Архивлах" onClick={() => updateData(current => ({ ...current, books: current.books.map(item => item.slug === book.slug ? { ...item, status: 'archived' } : item) }))}><Archive size={15}/></button></div></td></tr>)}</tbody></table>{visible.length === 0 && <p className="table-empty">Хайлтад тохирох ном олдсонгүй.</p>}</div><div className="table-summary">Нийт {visible.length} ном <span>Хуудас 1 / 1</span></div></section></main>
}

export function OrderManagement() {
  const { data } = useMockData()
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState('all')
  const [page, setPage] = useState(1)
  const [detail, setDetail] = useState('')
  const allRows = getOrderRows(data)
  const filtered = allRows.filter(order => (status === 'all' || order.status === status) && `${order.id} ${order.customer?.name ?? "—"}`.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()))
  const pageSize = 5
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize))
  const pageRows = filtered.slice((page - 1) * pageSize, page * pageSize)
  const selectedOrder = allRows.find(order => order.id === detail)
  return <main className="admin-content"><AdminPageHeader title="Захиалга удирдах" subtitle="Захиалгуудын төлөв болон төлбөрийг хянана."/><section className="admin-card management-card"><div className="table-toolbar"><label className="admin-search"><Search size={16}/><input placeholder="Захиалга хайх…" value={query} onChange={event => { setQuery(event.target.value); setPage(1) }}/></label><label className="admin-filter"><select value={status} onChange={event => { setStatus(event.target.value); setPage(1) }}><option value="all">Бүх төлөв</option>{(Object.keys(ORDER_STATUS_LABELS) as OrderStatus[]).map(value => <option key={value} value={value}>{ORDER_STATUS_LABELS[value]}</option>)}</select><ChevronDown size={15}/></label></div><div className="data-table-wrap"><table className="data-table"><thead><tr><th>Захиалгын дугаар</th><th>Хэрэглэгч</th><th>Нийт дүн</th><th>Захиалгын төлөв</th><th>Төлбөр</th><th>Огноо</th><th>Үйлдэл</th></tr></thead><tbody>{pageRows.map(order => <tr key={order.id}><td><b>{order.id}</b></td><td>{order.customer?.name ?? "—"}</td><td><b>{formatMnt(order.total)}</b></td><td><StatusBadge>{ORDER_STATUS_LABELS[order.status]}</StatusBadge></td><td><StatusBadge>{order.payment ? PAYMENT_STATUS_LABELS[order.payment.status] : 'Төлбөргүй'}</StatusBadge></td><td>{order.date}</td><td><button className="table-link" onClick={() => setDetail(detail === order.id ? '' : order.id)}>Дэлгэрэнгүй</button></td></tr>)}</tbody></table>{pageRows.length === 0 && <p className="table-empty">Хайлтад тохирох захиалга олдсонгүй.</p>}</div>{selectedOrder && <div className="detail-panel"><FileText size={17}/><span><b>{selectedOrder.id}</b> · {selectedOrder.customer?.name ?? "—"} · {selectedOrder.items.map(item => `${data.books.find(book => book.slug === item.bookSlug)?.title ?? item.bookSlug} × ${item.quantity}`).join(', ')} · Төлбөр: {selectedOrder.payment ? PAYMENT_STATUS_LABELS[selectedOrder.payment.status] : 'бүртгэлгүй'}</span><button onClick={() => setDetail('')}>Хаах</button></div>}<div className="table-summary">Нийт {filtered.length} захиалга <div className="pagination-controls"><button disabled={page === 1} onClick={() => setPage(Math.max(1, page - 1))}>‹</button>{Array.from({ length: pageCount }, (_, index) => <button key={index} className={page === index + 1 ? 'current' : ''} onClick={() => setPage(index + 1)}>{index + 1}</button>)}<button disabled={page === pageCount} onClick={() => setPage(Math.min(pageCount, page + 1))}>›</button></div></div></section></main>
}

export function SimpleAdminPage({ title, description }: { title: string; description: string }) {
  return <main className="admin-content"><AdminPageHeader title={title} subtitle={description}/><section className="admin-card empty-admin"><div><FileText size={27}/><h2>{title}</h2><p>Одоогоор Firebase-д бүртгэл алга.</p></div></section></main>
}
