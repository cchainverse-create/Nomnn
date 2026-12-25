'use client'

import { useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { useParams } from 'next/navigation'
import { ArrowLeft, ArrowRight, Check, Clock, Headphones } from 'lucide-react'
import { AuthorProfiles, BookIntroduction } from '@/components/author-profiles'
import { FormatPicker } from '@/components/format-picker'
import { useMockData } from '@/components/mock-data-provider'
import { StoreFooter, StoreHeader } from '@/components/shared'
import { formatMnt } from '@/lib/mock-data'

export default function AudioBookDetail() {
  const { id } = useParams<{ id: string }>()
  const { data, loading, addAudioToCart } = useMockData()
  const [adding, setAdding] = useState(false)
  const audio = data.audioBooks.find(item => item.id === id && item.status === 'published')

  if (!audio) return <main className="store-page"><StoreHeader/><section className="content-shell detail-layout"><h1>{loading ? 'Аудио ном ачаалж байна…' : 'Аудио ном олдсонгүй'}</h1><Link className="back-link" href="/audio-books"><ArrowLeft size={15}/>Аудио номууд руу буцах</Link></section><StoreFooter/></main>

  const paperBook = data.books.find(book => book.slug === audio.bookSlug && book.status === 'active')
  return <main className="store-page">
    <StoreHeader/>
    <section className="content-shell detail-layout">
      <nav className="detail-breadcrumbs" aria-label="Байршил"><Link href="/audio-books"><ArrowLeft size={14}/>Аудио номууд</Link><span>/</span><span>{audio.category}</span></nav>
      <article className="book-detail">
        <div className="detail-cover-column"><div className="detail-cover"><Image src={audio.cover} alt={`${audio.title} номын нүүр`} width={310} height={435} priority/></div></div>
        <div className="detail-copy">
          <div className="detail-tags"><span className="book-category">{audio.category}</span><span className="format-tag">Аудио ном</span></div>
          <h1>{audio.title}</h1>
          <p className="detail-author"><span>Зохиогч</span><b>{audio.author}</b></p>
          <div className="detail-rule"/>
          <FormatPicker selected="audio" book={paperBook} audio={audio}/>
          <div className="detail-purchase"><div><span>Аудио номын үнэ</span><strong>{formatMnt(audio.price)}</strong></div>{data.cart.some(item => item.bookSlug === `audio:${audio.id}`)
            ? <Link className="detail-buy-btn" href="/cart"><Check size={17}/>Сагс харах <ArrowRight size={15}/></Link>
            : <button type="button" className="detail-buy-btn" disabled={adding} onClick={async () => { setAdding(true); await addAudioToCart(audio.id); setAdding(false) }}><Headphones size={17}/>Сагсанд хийх</button>}</div>
          <div className="detail-service"><div><Clock size={17}/><span><b>Үргэлжлэх хугацаа</b><small>{audio.durationMinutes} минут</small></span></div></div>
        </div>
      </article>
      <BookIntroduction title="Номын танилцуулга" text={audio.description || paperBook?.description}/>
      <AuthorProfiles data={data} authorIds={audio.authorIds}/>
    </section>
    <StoreFooter/>
  </main>
}
