'use client'

import { useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { BookOpen, Search, ShoppingCart, UserRound, House, Headphones, Info, ArrowRight } from 'lucide-react'
import { usePathname } from 'next/navigation'
import { formatMnt, type Book } from '@/lib/mock-data'
import { useMockData } from './mock-data-provider'
import { OrderBar, QuantityPicker } from './cart-controls'

export function Logo({ light = false }: { light?: boolean }) { return <span className={`logo ${light ? 'logo-light' : ''}`}><BookOpen size={29} strokeWidth={1.8}/><b>NOM</b></span> }

export function StoreHeader() {
  const pathname=usePathname()
  const { data } = useMockData()
  const cartCount=data.cart.reduce((sum,item)=>sum+item.quantity,0)
  return <><header className="site-header"><Link href="/" className="brand-link"><Logo/></Link><nav className="site-nav"><Link href="/">Нүүр</Link><Link href="/books">Номууд</Link><Link href="/audio-books">Аудио ном</Link><a href="/#about">Тухай</a></nav><div className="site-actions"><form className="site-search" action="/books"><Search size={15}/><input name="q" placeholder="Ном хайх..."/></form><Link className="header-icon" href="/cart" aria-label={cartCount?`Сагс, ${cartCount} бараа`:'Сагс'}><ShoppingCart size={19}/>{cartCount>0&&<i className="cart-count">{cartCount}</i>}</Link><Link className="header-icon" href="/account" aria-label="Миний бүртгэл"><UserRound size={19}/></Link></div></header><nav className="store-mobile-dock" aria-label="Үндсэн цэс"><Link href="/" className={pathname==='/'?'active':''}><House/><span>Нүүр</span></Link><Link href="/books" className={pathname.startsWith('/books')?'active':''}><BookOpen/><span>Номууд</span></Link><Link href="/audio-books" className={pathname.startsWith('/audio-books')?'active':''}><Headphones/><span>Аудио</span></Link><a href="/#about"><Info/><span>Тухай</span></a></nav></>
}

export function StoreFooter() { return <><OrderBar/><footer className="site-footer"><Logo/><nav aria-label="Мэдээллийн холбоос"><Link href="/contact">Холбоо барих</Link><Link href="/delivery">Хүргэлт</Link><Link href="/returns">Буцаалт</Link><Link href="/privacy">Нууцлал</Link><Link href="/terms">Үйлчилгээний нөхцөл</Link></nav><span>© 2026 NOM · Мэдлэг таны гарт</span></footer></> }

export function BookTile({ book, compact = false }: {book:Book;compact?:boolean}) {
  const { data, addToCart: addBookToCart } = useMockData()
  const hasAudio=data.audioBooks.some(item=>item.bookSlug===book.slug&&item.status==='published')
  const inCart=data.cart.find(item=>item.bookSlug===book.slug)?.quantity??0
  const [adding,setAdding] = useState(false)
  async function handleAddToCart() {
    setAdding(true)
    await addBookToCart(book.slug)
    setAdding(false)
  }
  return <article className={`catalog-card ${compact?'compact':''}`}><Link href={`/books/${book.slug}`} className="catalog-cover"><Image src={book.cover} alt={`${book.title} номын нүүр`} width={164} height={230}/></Link><div className="catalog-info"><span className="book-category">{book.category}{hasAudio&&<em><Headphones size={12}/>Аудиотой</em>}</span><Link href={`/books/${book.slug}`} className="catalog-title">{book.title}</Link><span className="catalog-author">{book.author}</span><strong>{formatMnt(book.price)}</strong>{inCart>0?<QuantityPicker bookSlug={book.slug} title={book.title} quantity={inCart} allowRemove/>:<button type="button" className="buy-action" onClick={handleAddToCart} disabled={adding}><ShoppingCart size={14}/>Сагсанд хийх</button>}</div></article>
}

export function PageHeading({ eyebrow, title, description }: {eyebrow?:string;title:string;description?:string}) { return <div className="page-heading">{eyebrow&&<span>{eyebrow}</span>}<h1>{title}</h1>{description&&<p>{description}</p>}</div> }

export function StatusBadge({ children }: {children:string}) { const status=children==='Шинэ'||children==='Ноорог'||children==='Хүлээгдэж буй'?'new':children==='Боловсруулж байна'||children==='Хүргэлтэд гарсан'||children==='Төлсөн гэж мэдэгдсэн'?'processing':children==='Төлөгдөөгүй'||children==='Төлбөргүй'||children==='Амжилтгүй'||children==='Идэвхгүй'||children==='Цуцалсан'||children==='Татгалзсан'||children==='Архивласан'?'unpaid':'complete';return <span className={`status-badge ${status}`}>{children}</span> }

export function AddFeedback({ label='Нэмэх' }: {label?:string}) { const [added,setAdded]=useState(false);return <button className="buy-action" onClick={()=>{setAdded(true);window.setTimeout(()=>setAdded(false),1800)}}>{added?'Сагсанд нэмэгдлээ':<><ShoppingCart size={14}/>{label}<ArrowRight size={13}/></>}</button> }
