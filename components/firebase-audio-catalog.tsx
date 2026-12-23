'use client'

import Image from 'next/image'
import { useMockData } from './mock-data-provider'
import { AUDIO_STATUS_LABELS } from '@/lib/mock-data'

export function FirebaseAudioCatalog() {
  const { data, loading, storageWarning } = useMockData()
  const audioBooks = data.audioBooks.filter(row => row.status === 'published')

  if (loading) return <p role="status">Аудио ном ачаалж байна…</p>
  if (storageWarning) return <p role="alert">{storageWarning}</p>
  if (!audioBooks.length) return <p className="empty-results">Нийтлэгдсэн аудио ном одоогоор алга.</p>

  return <div className="audio-list">{audioBooks.map(audio => <article key={audio.id}>
    <Image src={audio.cover} alt="" width={57} height={76}/>
    <div><span>АУДИО НОМ · {audio.durationMinutes} МИН · {AUDIO_STATUS_LABELS[audio.status]}</span><h3>{audio.title}</h3><p>{audio.author} · {audio.category}</p></div>
    {audio.file?.url ? <audio controls preload="none" src={audio.file.url} aria-label={`${audio.title} аудио`}/> : <span>MP3 файл алга</span>}
  </article>)}</div>
}
