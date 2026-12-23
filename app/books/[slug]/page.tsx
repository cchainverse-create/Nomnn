'use client'

import Link from 'next/link'
import Image from 'next/image'
import { useParams } from 'next/navigation'
import { ArrowLeft, ArrowRight, BookOpen, CreditCard, ShoppingCart, Truck } from 'lucide-react'
import { useMockData } from '@/components/mock-data-provider'
import { BookTile, StoreFooter, StoreHeader } from '@/components/shared'
import { formatMnt } from '@/lib/mock-data'

export default function BookDetail() {
  const params = useParams<{ slug: string }>()
  const { data } = useMockData()
  const books = data.books.filter(item => item.status === 'active')
  const book = books.find(item => item.slug === params.slug)

  if (!book) return <main className="store-page"><StoreHeader/><section className="content-shell detail-layout"><h1>Ном олдсонгүй</h1><Link className="back-link" href="/books"><ArrowLeft size={15}/>Номууд руу буцах</Link></section><StoreFooter/></main>

  const related = books.filter(item => item.slug !== book.slug).slice(0, 3)
  return <main className="store-page">
    <StoreHeader/>
    <section className="content-shell detail-layout">
      <nav className="detail-breadcrumbs" aria-label="Байршил"><Link href="/books"><ArrowLeft size={14}/>Бүх номууд</Link><span>/</span><span>{book.category}</span></nav>
      <article className="book-detail">
        <div className="detail-cover-column"><div className="detail-cover"><Image src={book.cover} alt={`${book.title} номын нүүр`} width={310} height={435} priority/></div><span className="cover-caption"><BookOpen size={14}/> NOM номын сан</span></div>
        <div className="detail-copy">
          <div className="detail-tags"><span className="book-category">{book.category}</span><span className="format-tag">Хэвлэмэл ном</span></div>
          <h1>{book.title}</h1>
          <p className="detail-author"><span>Зохиогч</span><b>{book.author}</b></p>
          <div className="detail-rule"/>
          <p className="detail-description">{book.description}</p>
          <div className="detail-purchase"><div><span>Номын үнэ</span><strong>{formatMnt(book.price)}</strong></div><Link className="detail-buy-btn" href="/cart"><ShoppingCart size={17}/>Сагсанд хийх <ArrowRight size={15}/></Link></div>
          <div className="detail-service"><div><Truck size={17}/><span><b>Хүргэлт</b><small>Улаанбаатар хотод</small></span></div><div><CreditCard size={17}/><span><b>Төлбөр</b><small>Банкны шилжүүлэг</small></span></div></div>
        </div>
      </article>
      <section className="detail-related"><div className="related-title"><div><span className="hero-kicker">NOM-ООС САНАЛ БОЛГОХ НЬ</span><h2>Танд санал болгох номууд</h2></div><Link href="/books">Бүх ном <ArrowRight size={14}/></Link></div><div className="related-books">{related.map(item=><BookTile key={item.slug} book={item} compact/>)}</div></section>
    </section>
    <StoreFooter/>
  </main>
}
