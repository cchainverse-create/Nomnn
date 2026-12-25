'use client'

import Image from 'next/image'
import { GraduationCap, UserRound } from 'lucide-react'
import { AUTHOR_EDUCATION_LABELS, type MockData } from '@/lib/mock-data'

/** Photo, education and biography of a book's authors. Authors without any of these are left out. */
export function AuthorProfiles({ data, authorIds }: { data: MockData; authorIds: string[] }) {
  const authors = data.authors.filter(author => authorIds.includes(author.id) && (author.bio || author.education || author.photo))
  if (!authors.length) return null
  return <section className="detail-section"><h2>Зохиогчийн намтар</h2>{authors.map(author => <article className="author-profile" key={author.id}>
    <span className="author-photo">{author.photo ? <Image src={author.photo} alt={author.name} width={88} height={88}/> : <UserRound size={34}/>}</span>
    <div><h3>{author.name}</h3>{author.education && <p className="author-education"><GraduationCap size={15}/>{AUTHOR_EDUCATION_LABELS[author.education]}</p>}{author.bio && <p className="detail-text">{author.bio}</p>}</div>
  </article>)}</section>
}

export function BookIntroduction({ title, text }: { title: string; text?: string }) {
  if (!text) return null
  return <section className="detail-section"><h2>{title}</h2><p className="detail-text">{text}</p></section>
}
