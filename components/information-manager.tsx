'use client'

import { useState, type FormEvent } from 'react'
import { Check, Pencil, Plus, Save, Tags, UserRound, X } from 'lucide-react'
import { AdminPageHeader } from './admin'
import { useMockData } from './mock-data-provider'

type EditingTerm = { id: string; name: string } | null

function hasDuplicateTermName(terms: Array<{ id: string; name: string }>, name: string, exceptId?: string): boolean {
  return terms.some(term => term.id !== exceptId && term.name.trim().toLocaleLowerCase() === name.toLocaleLowerCase())
}

export function InformationManager() {
  const { data, updateData, loading } = useMockData()
  const [newAuthor, setNewAuthor] = useState('')
  const [newCategory, setNewCategory] = useState('')
  const [editingAuthor, setEditingAuthor] = useState<EditingTerm>(null)
  const [editingCategory, setEditingCategory] = useState<EditingTerm>(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  async function addAuthor(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const name = newAuthor.trim()
    if (!name || hasDuplicateTermName(data.authors, name)) {
      setError(name ? 'Ийм нэртэй зохиогч бүртгэлтэй байна.' : 'Зохиогчийн нэр оруулна уу.')
      return
    }
    setSaving(true)
    setError('')
    setNotice('')
    const saved = await updateData(current => ({
      ...current,
      authors: [...current.authors, { id: crypto.randomUUID(), name, active: true }],
    }))
    setSaving(false)
    if (!saved) {
      setError('Зохиогчийг Firebase-д хадгалж чадсангүй.')
      return
    }
    setNewAuthor('')
    setNotice('Зохиогчийг Firebase-д нэмлээ.')
  }

  async function addCategory(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const name = newCategory.trim()
    if (!name || hasDuplicateTermName(data.categories, name)) {
      setError(name ? 'Ийм нэртэй ангилал бүртгэлтэй байна.' : 'Ангиллын нэр оруулна уу.')
      return
    }
    setSaving(true)
    setError('')
    setNotice('')
    const saved = await updateData(current => ({
      ...current,
      categories: [...current.categories, { id: crypto.randomUUID(), name, active: true }],
    }))
    setSaving(false)
    if (!saved) {
      setError('Ангиллыг Firebase-д хадгалж чадсангүй.')
      return
    }
    setNewCategory('')
    setNotice('Ангиллыг Firebase-д нэмлээ.')
  }

  async function saveAuthor(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!editingAuthor) return
    const name = editingAuthor.name.trim()
    if (!name || hasDuplicateTermName(data.authors, name, editingAuthor.id)) {
      setError(name ? 'Ийм нэртэй зохиогч бүртгэлтэй байна.' : 'Зохиогчийн нэр оруулна уу.')
      return
    }
    setSaving(true)
    setError('')
    setNotice('')
    const saved = await updateData(current => {
      const authors = current.authors.map(author => author.id === editingAuthor.id ? { ...author, name } : author)
      const names = new Map(authors.map(author => [author.id, author.name]))
      const getName = (ids: string[]) => ids.map(id => names.get(id)).filter((value): value is string => Boolean(value)).join(' · ')
      return {
        ...current,
        authors,
        books: current.books.map(book => book.authorIds.includes(editingAuthor.id) ? { ...book, author: getName(book.authorIds) } : book),
        audioBooks: current.audioBooks.map(audio => audio.authorIds.includes(editingAuthor.id) ? { ...audio, author: getName(audio.authorIds) } : audio),
      }
    })
    setSaving(false)
    if (!saved) {
      setError('Зохиогчийн өөрчлөлтийг Firebase-д хадгалж чадсангүй.')
      return
    }
    setEditingAuthor(null)
    setNotice('Зохиогчийн нэр шинэчлэгдлээ.')
  }

  async function saveCategory(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!editingCategory) return
    const name = editingCategory.name.trim()
    if (!name || hasDuplicateTermName(data.categories, name, editingCategory.id)) {
      setError(name ? 'Ийм нэртэй ангилал бүртгэлтэй байна.' : 'Ангиллын нэр оруулна уу.')
      return
    }
    setSaving(true)
    setError('')
    setNotice('')
    const saved = await updateData(current => {
      const categories = current.categories.map(category => category.id === editingCategory.id ? { ...category, name } : category)
      const names = new Map(categories.map(category => [category.id, category.name]))
      const getName = (ids: string[]) => ids.map(id => names.get(id)).filter((value): value is string => Boolean(value)).join(' · ')
      return {
        ...current,
        categories,
        books: current.books.map(book => book.categoryIds.includes(editingCategory.id) ? { ...book, category: getName(book.categoryIds) } : book),
        audioBooks: current.audioBooks.map(audio => audio.categoryIds.includes(editingCategory.id) ? { ...audio, category: getName(audio.categoryIds) } : audio),
      }
    })
    setSaving(false)
    if (!saved) {
      setError('Ангиллын өөрчлөлтийг Firebase-д хадгалж чадсангүй.')
      return
    }
    setEditingCategory(null)
    setNotice('Ангиллын нэр шинэчлэгдлээ.')
  }

  return <main className="admin-content">
    <AdminPageHeader title="Мэдээлэл" subtitle="Ном болон аудио номд ашиглах зохиогч, ангиллыг удирдана."/>
    {notice && <div className="admin-inline-notice" role="status"><Check size={16}/>{notice}</div>}
    {error && <div className="admin-inline-notice catalog-term-error" role="alert">{error}</div>}
    <div className="admin-settings-grid information-grid">
      <section className="admin-card admin-settings-card">
        <div className="settings-title"><span><UserRound size={18}/></span><div><h2>Зохиогч</h2><p>Ном болон аудио номд сонгож ашиглана.</p></div></div>
        <form className="catalog-term-add" onSubmit={addAuthor}>
          <label htmlFor="new-author">Зохиогчийн нэр</label>
          <div><input id="new-author" value={newAuthor} maxLength={120} onChange={event => setNewAuthor(event.target.value)} required/><button className="primary-btn" type="submit" disabled={saving || loading}><Plus size={15}/>Нэмэх</button></div>
        </form>
        {loading ? <p role="status">Ачаалж байна…</p> : <ul className="catalog-term-list">{data.authors.map(author => <li key={author.id}>
          {editingAuthor?.id === author.id
            ? <form className="catalog-term-edit" onSubmit={saveAuthor}><input aria-label="Зохиогчийн нэр засах" value={editingAuthor.name} maxLength={120} onChange={event => setEditingAuthor({ ...editingAuthor, name: event.target.value })}/><button type="submit" aria-label="Хадгалах" disabled={saving}><Save size={15}/></button><button type="button" aria-label="Цуцлах" onClick={() => setEditingAuthor(null)}><X size={15}/></button></form>
            : <><span>{author.name}{!author.active && <small>Идэвхгүй</small>}</span><button type="button" aria-label={`${author.name} засах`} onClick={() => { setEditingAuthor({ id: author.id, name: author.name }); setError('') }}><Pencil size={15}/>Засах</button></>}
        </li>)}</ul>}
        {!loading && data.authors.length === 0 && <p className="table-empty">Зохиогч бүртгэгдээгүй байна.</p>}
      </section>

      <section className="admin-card admin-settings-card">
        <div className="settings-title"><span><Tags size={18}/></span><div><h2>Ангилал</h2><p>Ном болон аудио номд сонгож ашиглана.</p></div></div>
        <form className="catalog-term-add" onSubmit={addCategory}>
          <label htmlFor="new-category">Ангиллын нэр</label>
          <div><input id="new-category" value={newCategory} maxLength={80} onChange={event => setNewCategory(event.target.value)} required/><button className="primary-btn" type="submit" disabled={saving || loading}><Plus size={15}/>Нэмэх</button></div>
        </form>
        {loading ? <p role="status">Ачаалж байна…</p> : <ul className="catalog-term-list">{data.categories.map(category => <li key={category.id}>
          {editingCategory?.id === category.id
            ? <form className="catalog-term-edit" onSubmit={saveCategory}><input aria-label="Ангиллын нэр засах" value={editingCategory.name} maxLength={80} onChange={event => setEditingCategory({ ...editingCategory, name: event.target.value })}/><button type="submit" aria-label="Хадгалах" disabled={saving}><Save size={15}/></button><button type="button" aria-label="Цуцлах" onClick={() => setEditingCategory(null)}><X size={15}/></button></form>
            : <><span>{category.name}{!category.active && <small>Идэвхгүй</small>}</span><button type="button" aria-label={`${category.name} засах`} onClick={() => { setEditingCategory({ id: category.id, name: category.name }); setError('') }}><Pencil size={15}/>Засах</button></>}
        </li>)}</ul>}
        {!loading && data.categories.length === 0 && <p className="table-empty">Ангилал бүртгэгдээгүй байна.</p>}
      </section>
    </div>
  </main>
}
