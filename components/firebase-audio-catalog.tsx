'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useState } from 'react'
import { ShoppingCart } from 'lucide-react'
import { useMockData } from './mock-data-provider'
import { formatMnt } from '@/lib/mock-data'

export function FirebaseAudioCatalog() {
  const { data, loading, storageWarning, addAudioToCart } = useMockData()
  const [addedId, setAddedId] = useState('')
  const audioBooks = data.audioBooks.filter(row => row.status === 'published')

  if (loading) return <p role="status">Аудио ном ачаалж байна…</p>
  if (storageWarning && !audioBooks.length) return <p role="alert">{storageWarning}</p>
  if (!audioBooks.length) return <p className="empty-results">Нийтлэгдсэн аудио ном одоогоор алга.</p>

  return <div className="audio-list">{audioBooks.map(audio => <article key={audio.id}>
    <Link href={`/audio-books/${audio.id}`} tabIndex={-1} aria-hidden="true"><Image src={audio.cover} alt="" width={57} height={76}/></Link>
    <div><span>АУДИО НОМ · {audio.durationMinutes} МИН</span><h3><Link href={`/audio-books/${audio.id}`}>{audio.title}</Link></h3><p>{audio.author} · {audio.category}</p><b>{formatMnt(audio.price)}</b></div>
    <button type="button" className="buy-action" onClick={async () => { const saved = await addAudioToCart(audio.id); if (saved) { setAddedId(audio.id); window.setTimeout(() => setAddedId(''), 1500) } }}><ShoppingCart size={14}/>{addedId === audio.id ? 'Сагсанд нэмлээ' : 'Сагсанд хийх'}</button>
  </article>)}</div>
}
