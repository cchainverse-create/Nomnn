import type { Author, Category } from '@/lib/mock-data'
import Link from 'next/link'

type CatalogTerm = Author | Category

export function CatalogTermChoices({
  label,
  name,
  terms,
  selectedIds = [],
}: {
  label: string
  name: 'authorIds' | 'categoryIds'
  terms: CatalogTerm[]
  selectedIds?: string[]
}) {
  return <fieldset className="catalog-term-choices" aria-required="true">
    <legend>{label} *</legend>
    {terms.length
      ? <div className="catalog-term-options">{terms.map(term => <label key={term.id}>
        <input type="checkbox" name={name} value={term.id} defaultChecked={selectedIds.includes(term.id)}/>
        <span>{term.name}</span>
        {!term.active && <small>Идэвхгүй</small>}
      </label>)}</div>
      : <p>Эхлээд <Link href="/admin/information">Мэдээлэл</Link> хэсэгт бүртгэнэ үү.</p>}
  </fieldset>
}
