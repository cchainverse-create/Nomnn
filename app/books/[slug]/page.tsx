'use client'

import { useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { useParams } from 'next/navigation'
import { ArrowLeft, ArrowRight, BookOpen, QrCode, ShoppingCart, Truck } from 'lucide-react'
import { useMockData } from '@/components/mock-data-provider'
import { AuthorProfiles, BookIntroduction } from '@/components/author-profiles'
import { FormatPicker } from '@/components/format-picker'
import { QuantityPicker } from '@/components/cart-controls'
import { BookTile, StoreFooter, StoreHeader } from '@/components/shared'
import { formatMnt } from '@/lib/mock-data'

export default function BookDetail() {
  const params = useParams<{ slug: string }>()
  const { data, loading, addToCart } = useMockData()
  const [adding, setAdding] = useState(false)
  const books = data.books.filter(item => item.status === 'active')
  const book = books.find(item => item.slug === params.slug)

  if (!book) return <main className="store-page"><StoreHeader/><section className="content-shell detail-layout"><h1>{loading ? 'Ном ачаалж байна…' : 'Ном олдсонгүй'}</h1><Link className="back-link" href="/books"><ArrowLeft size={15}/>Номууд руу буцах</Link></section><StoreFooter/></main>

  const inCart = data.cart.find(item => item.bookSlug === book.slug)?.quantity ?? 0
  const audio = data.audioBooks.find(item => item.bookSlug === book.slug && item.status === 'published')
  async function add(save: () => Promise<boolean>) {
    setAdding(true)
    await save()
    setAdding(false)
  }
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
          {(book.pages || book.publishedYear) && <dl className="book-facts">{book.pages && <div><dt>Хуудас</dt><dd>{book.pages}</dd></div>}{book.publishedYear && <div><dt>Хэвлэгдсэн он</dt><dd>{book.publishedYear}</dd></div>}</dl>}
          <FormatPicker selected="paper" book={book} audio={audio}/>
          <div className="detail-purchase"><div><span>Номын үнэ</span><strong>{formatMnt(book.price)}</strong></div>{inCart > 0 ? <div className="detail-order"><QuantityPicker bookSlug={book.slug} title={book.title} quantity={inCart} allowRemove/><Link className="detail-buy-btn" href="/cart">Сагс харах <ArrowRight size={15}/></Link></div> : <button type="button" className="detail-buy-btn" disabled={adding} onClick={() => void add(() => addToCart(book.slug))}><ShoppingCart size={17}/>Сагсанд хийх</button>}</div>
          <div className="detail-service"><div><Truck size={17}/><span><b>Хүргэлт</b><small>Улаанбаатар хотод</small></span></div><div><QrCode size={17}/><span><b>Төлбөр</b><small>QPay болон банкны шилжүүлэг</small></span></div></div>
        </div>
      </article>
      <BookIntroduction title="Номын танилцуулга" text={book.description}/>
      <AuthorProfiles data={data} authorIds={book.authorIds}/>
      {related.length > 0 && <section className="detail-related"><div className="related-title"><div><span className="hero-kicker">NOM-ООС САНАЛ БОЛГОХ НЬ</span><h2>Танд санал болгох номууд</h2></div><Link href="/books">Бүх ном <ArrowRight size={14}/></Link></div><div className="related-books">{related.map(item=><BookTile key={item.slug} book={item} compact/>)}</div></section>}
    </section>
    <StoreFooter/>
  </main>
}
