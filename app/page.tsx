'use client'

import Link from 'next/link'
import { ArrowRight, AudioLines, BookOpen, Headphones, ShieldCheck, Star, Truck } from 'lucide-react'
import { BookTile, StoreFooter, StoreHeader } from '@/components/shared'
import { useMockData } from '@/components/mock-data-provider'

export default function Home() {
  const { data, loading } = useMockData()
  const books = data.books.filter(book => book.status === 'active')
  return <main className="store-page">
    <StoreHeader/>
    <section className="editorial-hero">
      <div className="hero-copy"><span className="hero-kicker">НОМЫН ЕРТӨНЦӨД ТАВТАЙ МОРИЛ</span><h1>NOM</h1><h2>Мэдлэг таны гарт</h2><p>Сайн ном – илүү сайхан ирээдүй<br/>Таны сонголт, бидний зорилго.</p><Link className="primary-btn" href="/books">Ном үзэх <ArrowRight size={16}/></Link></div>
      <div className="editorial-scene"><div className="scene-art" role="img" aria-label="Номын тавиур, номын багц болон NOM аяга бүхий дулаан орчин"/></div>
    </section>
    <section className="service-strip" id="about"><div><Truck/><span><b>Хурдан хүргэлт</b><small>Улаанбаатар хотод</small></span></div><div><ShieldCheck/><b>Аюулгүй төлбөр</b></div><div><Headphones/><span><b>Дэмжлэг 24/7</b><small>Бид танд тусална</small></span></div><div><Star/><b>Чанартай контент</b></div></section>
    <section className="home-featured"><div className="section-heading"><div><span className="hero-kicker">ТАНЫ УНШЛАГАД</span><h2>Онцлох номууд</h2></div><Link href="/books">Бүгдийг харах <ArrowRight size={14}/></Link></div><div className="home-book-grid">{books.slice(0,10).map(book=><BookTile key={book.slug} book={book}/>)}</div>{!books.length&&<p className="empty-results">{loading?'Ном ачаалж байна…':'Удахгүй шинэ номууд нэмэгдэнэ.'}</p>}</section>
    <section className="home-audio">
      <div className="audio-promo-copy"><span className="audio-promo-kicker"><AudioLines size={15}/> ХААНА Ч, ХЭЗЭЭ Ч</span><h2>Аудио номоор<br/>мэдлэгээ тэлээрэй</h2><p>Өдөр тутмынхаа хэмнэлд тохируулан сонсоорой.</p><Link href="/audio-books" className="audio-promo-cta">Сонсох <ArrowRight size={15}/></Link></div>
      <div className="audio-promo-visual" aria-hidden="true"><div className="audio-visual-orbit orbit-one"/><div className="audio-visual-orbit orbit-two"/><div className="audio-wave wave-left"/><div className="audio-wave wave-right"/><svg className="audio-headphones" viewBox="0 0 290 290" fill="none"><defs><linearGradient id="band" x1="59" y1="54" x2="235" y2="199" gradientUnits="userSpaceOnUse"><stop stopColor="#34435f"/><stop offset=".42" stopColor="#0b1427"/><stop offset=".72" stopColor="#52617b"/><stop offset="1" stopColor="#0c1528"/></linearGradient><linearGradient id="cup" x1="82" y1="148" x2="127" y2="251" gradientUnits="userSpaceOnUse"><stop stopColor="#56647d"/><stop offset=".28" stopColor="#111a2c"/><stop offset=".68" stopColor="#050b16"/><stop offset="1" stopColor="#303d57"/></linearGradient><linearGradient id="pad" x1="96" y1="164" x2="123" y2="242" gradientUnits="userSpaceOnUse"><stop stopColor="#202c42"/><stop offset="1" stopColor="#070d18"/></linearGradient><filter id="shadow" x="29" y="21" width="238" height="265" colorInterpolationFilters="sRGB"><feGaussianBlur stdDeviation="8"/></filter></defs><path d="M56 168C42 59 89 31 145 31s103 28 89 137" stroke="#243550" strokeWidth="31" strokeLinecap="round" filter="url(#shadow)"/><path d="M56 158C42 49 89 21 145 21s103 28 89 137" stroke="url(#band)" strokeWidth="25" strokeLinecap="round"/><path d="M70 114c9-46 34-68 75-68s66 22 75 68" stroke="#93a0b7" strokeOpacity=".6" strokeWidth="3" strokeLinecap="round"/><rect x="39" y="121" width="70" height="128" rx="31" fill="url(#cup)"/><rect x="47" y="132" width="53" height="107" rx="25" fill="url(#pad)"/><path d="M53 143c5-11 11-15 20-17" stroke="#77849b" strokeOpacity=".55" strokeWidth="3" strokeLinecap="round"/><rect x="181" y="121" width="70" height="128" rx="31" fill="url(#cup)"/><rect x="190" y="132" width="53" height="107" rx="25" fill="url(#pad)"/><path d="M196 143c5-11 11-15 20-17" stroke="#77849b" strokeOpacity=".55" strokeWidth="3" strokeLinecap="round"/><path d="M42 179h7m192 0h7" stroke="#92a0b8" strokeWidth="3" strokeLinecap="round"/></svg><div className="audio-mini-player"><span className="audio-mini-cover"><BookOpen size={18}/></span><span className="audio-mini-info"><b>Сонсох мөч</b><small>NOM аудио номын сан</small></span><span className="audio-equalizer"><i/><i/><i/><i/><i/><i/><i/><i/><i/></span></div><span className="audio-duration">ТАНЫ ХЭМНЭЛД · 24 МИН</span></div>
    </section>
    <StoreFooter/>
  </main>
}
