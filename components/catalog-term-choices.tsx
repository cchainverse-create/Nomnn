'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Pencil, Plus } from 'lucide-react'
import { AuthorEditor } from './author-editor'
import { AUTHOR_EDUCATION_LABELS, type Author, type Category } from '@/lib/mock-data'

export function CatalogTermChoices({
  label,
  name,
  terms,
  selectedIds = [],
}: {
  label: string
  name: 'authorIds' | 'categoryIds'
  terms: Array<Author | Category>
  selectedIds?: string[]
}) {
  const isAuthors = name === 'authorIds'
  const [editing, setEditing] = useState<string | null>(null)
  const [addedIds, setAddedIds] = useState<string[]>([])
  const editedAuthor = isAuthors ? terms.find(term => term.id === editing) as Author | undefined : undefined

  return <fieldset className="catalog-term-choices" aria-required="true">
    <legend>{label} *</legend>
    {terms.length > 0 && <div className="catalog-term-options">{terms.map(term => {
      const education = isAuthors ? (term as Author).education : undefined
      const added = addedIds.includes(term.id)
      // The list shows a new author before the save finishes; the changed key then remounts its checkbox as checked.
      return <div className="catalog-term-option" key={added ? `${term.id}-added` : term.id}>
        <label>
          <input type="checkbox" name={name} value={term.id} defaultChecked={selectedIds.includes(term.id) || added}/>
          <span>{term.name}</span>
          {education && <small>{AUTHOR_EDUCATION_LABELS[education]}</small>}
          {!term.active && <small>Идэвхгүй</small>}
        </label>
        {isAuthors && <button type="button" aria-label={`${term.name}: боловсрол, намтар засах`} title="Боловсрол, намтар засах" onClick={() => setEditing(term.id)}><Pencil size={13}/></button>}
      </div>
    })}</div>}
    {!isAuthors && !terms.length && <p>Эхлээд <Link href="/admin/information">Мэдээлэл</Link> хэсэгт бүртгэнэ үү.</p>}
    {isAuthors && editing === null && <button type="button" className="catalog-term-new" onClick={() => setEditing('new')}><Plus size={14}/>Шинэ зохиогч нэмэх</button>}
    {isAuthors && (editing === 'new' || editedAuthor) && <AuthorEditor key={editing} author={editedAuthor} onCancel={() => setEditing(null)} onDone={saved => {
      if (editing === 'new') setAddedIds(ids => [...ids, saved.id])
      setEditing(null)
    }}/>}
  </fieldset>
}
