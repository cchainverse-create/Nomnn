'use client'

import Link from 'next/link'
import { BookOpen, Headphones } from 'lucide-react'
import { formatMnt, type AudioBook, type Book } from '@/lib/mock-data'

/** Lets the reader choose between the audio and the paper version of the same title. */
export function FormatPicker({ selected, book, audio }: { selected: 'audio' | 'paper'; book?: Book; audio?: AudioBook }) {
  const formats = [
    { id: 'audio', label: 'Аудио ном', Icon: Headphones, href: audio && `/audio-books/${audio.id}`, price: audio?.price, detail: audio && `${audio.durationMinutes} минут` },
    { id: 'paper', label: 'Цаасан ном', Icon: BookOpen, href: book && `/books/${book.slug}`, price: book?.price, detail: book?.pages ? `${book.pages} хуудас` : 'Хүргэлттэй' },
  ] as const
  return <nav className="format-picker" aria-label="Номын хэлбэр сонгох">{formats.map(({ id, label, Icon, href, price, detail }) => {
    const content = <><Icon size={22}/><span><b>{label}</b><small>{href && price !== undefined ? `${formatMnt(price)} · ${detail}` : 'Одоогоор байхгүй'}</small></span></>
    return href
      ? <Link key={id} href={href} replace scroll={false} className={id === selected ? 'selected' : ''} aria-current={id === selected ? 'page' : undefined}>{content}</Link>
      : <span key={id} className="unavailable">{content}</span>
  })}</nav>
}
