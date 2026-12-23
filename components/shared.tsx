'use client'

import { useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { BookOpen, Search, ShoppingCart, UserRound, House, Headphones, Info, ArrowRight } from 'lucide-react'
import { usePathname } from 'next/navigation'
import { formatMnt, type Book } from '@/lib/mock-data'
import { useMockData } from './mock-data-provider'

export function Logo({ light = false }: { light?: boolean }) { return <span className={`logo ${light ? 'logo-light' : ''}`}><BookOpen size={29} strokeWidth={1.8}/><b>NOM</b></span> }

export function StoreHeader() {
  const pathname=usePathname()
  return <><header className="site-header"><Link href="/" className="brand-link"><Logo/></Link><nav className="site-nav"><Link href="/">Нүүр</Link><Link href="/books">Номууд</Link><Link href="/audio-books">Аудио ном</Link><a href="/#about">Тухай</a></nav><div className="site-actions"><form className="site-search" action="/books"><Search size={15}/><input name="q" placeholder="Ном хайх..."/></form><Link className="header-icon" href="/cart" aria-label="Сагс"><ShoppingCart size={19}/></Link><Link className="header-icon" href="/account" aria-label="Миний бүртгэл"><UserRound size={19}/></Link></div></header><nav className="store-mobile-dock" aria-label="Үндсэн цэс"><Link href="/" className={pathname==='/'?'active':''}><House/><span>Нүүр</span></Link><Link href="/books" className={pathname.startsWith('/books')?'active':''}><BookOpen/><span>Номууд</span></Link><Link href="/audio-books" className={pathname.startsWith('/audio-books')?'active':''}><Headphones/><span>Аудио</span></Link><a href="/#about"><Info/><span>Тухай</span></a></nav></>
}

export function StoreFooter() { return <footer className="site-footer"><Logo/><span>© 2026 NOM · Мэдлэг таны гарт</span></footer> }

export function BookTile({ book, compact = false }: {book:Book;compact?:boolean}) {
  const { addToCart: addBookToCart } = useMockData()
  const [added,setAdded] = useState(false)
  async function handleAddToCart() {
    const saved = await addBookToCart(book.slug)
    if (!saved) return
    setAdded(true)
    window.setTimeout(() => setAdded(false), 1600)
  }
  return <article className={`catalog-card ${compact?'compact':''}`}><Link href={`/books/${book.slug}`} className="catalog-cover"><Image src={book.cover} alt={`${book.title} номын нүүр`} width={164} height={230}/></Link><div className="catalog-info"><span className="book-category">{book.category}</span><Link href={`/books/${book.slug}`} className="catalog-title">{book.title}</Link><span className="catalog-author">{book.author}</span><strong>{formatMnt(book.price)}</strong><button type="button" className="buy-action" onClick={handleAddToCart}><ShoppingCart size={14}/>{added?'Сагсанд нэмэгдлээ':'Сагсанд хийх'}</button></div></article>
}

export function PageHeading({ eyebrow, title, description }: {eyebrow?:string;title:string;description?:string}) { return <div className="page-heading">{eyebrow&&<span>{eyebrow}</span>}<h1>{title}</h1>{description&&<p>{description}</p>}</div> }

export function StatusBadge({ children }: {children:string}) { const status=children==='Шинэ'||children==='Ноорог'?'new':children==='Боловсруулж байна'||children==='Хүргэлтэд гарсан'?'processing':children==='Төлөгдөөгүй'||children==='Төлбөргүй'||children==='Амжилтгүй'||children==='Идэвхгүй'||children==='Цуцалсан'?'unpaid':'complete';return <span className={`status-badge ${status}`}>{children}</span> }

export function AddFeedback({ label='Нэмэх' }: {label?:string}) { const [added,setAdded]=useState(false);return <button className="buy-action" onClick={()=>{setAdded(true);window.setTimeout(()=>setAdded(false),1800)}}>{added?'Сагсанд нэмэгдлээ':<><ShoppingCart size={14}/>{label}<ArrowRight size={13}/></>}</button> }
