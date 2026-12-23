'use client'
import { Headphones } from 'lucide-react'
import Link from 'next/link'
import { FirebaseAudioCatalog } from '@/components/firebase-audio-catalog'
import { StoreFooter, StoreHeader } from '@/components/shared'

export default function AudioBooks() {
  return <main className="store-page">
    <StoreHeader />
    <section className="content-shell">
      <div className="audio-page-hero"><div><span className="hero-kicker">СОНСОЖ СУРАЛЦ</span><h1>Аудио ном</h1><p>Ямар ч үед, хаана ч сонсох боломжтой.</p></div><Headphones size={130}/></div>
      <div className="section-heading"><h2>Онцлох аудио номууд</h2></div>
      <FirebaseAudioCatalog />
      <Link className="text-link" href="/books">Цаасан номууд үзэх</Link>
    </section>
    <StoreFooter />
  </main>
}
