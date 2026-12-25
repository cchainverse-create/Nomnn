'use client'

import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import Image from 'next/image'
import { useSearchParams } from 'next/navigation'
import { Check, ImagePlus, Music2, Pencil, Plus, Trash2 } from 'lucide-react'
import { AdminPageHeader } from './admin'
import { CatalogTermChoices } from './catalog-term-choices'
import { useMockData } from './mock-data-provider'
import { StatusBadge } from './shared'
import { uploadCloudinaryFile } from '@/lib/cloudinary-upload'
import { AUDIO_STATUS_LABELS, formatMnt, type AudioBook, type Book, type FileMetadata } from '@/lib/mock-data'

const DEFAULT_COVER = '/covers/default.svg'

function readDurationMinutes(file: File): Promise<number | null> {
  return new Promise(resolve => {
    const url = URL.createObjectURL(file)
    const audio = new Audio()
    const finish = (value: number | null) => { URL.revokeObjectURL(url); resolve(value) }
    audio.onloadedmetadata = () => finish(Number.isFinite(audio.duration) ? Math.max(1, Math.round(audio.duration / 60)) : null)
    audio.onerror = () => finish(null)
    audio.src = url
  })
}

export function FirebaseAudioAdmin() {
  const { data, updateData, loading } = useMockData()
  const [editing, setEditing] = useState<AudioBook | null>(null)
  // The book list links here with ?book=, to add or edit the audio version of that book.
  const requestedSlug = useSearchParams().get('book')
  const [handledSlug, setHandledSlug] = useState<string | null>(null)
  const requestedBook = data.books.find(book => book.slug === requestedSlug)
  const [prefill, setPrefill] = useState<Book>()
  const [formVersion, setFormVersion] = useState(0)
  const [cover, setCover] = useState<{ file: File; preview: string } | null>(null)
  const [saving, setSaving] = useState('')
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const durationRef = useRef<HTMLInputElement>(null)
  const formRef = useRef<HTMLElement>(null)

  if (!loading && requestedBook && handledSlug !== requestedSlug) {
    const existing = data.audioBooks.find(audio => audio.bookSlug === requestedSlug)
    setHandledSlug(requestedSlug)
    setEditing(existing ?? null)
    setPrefill(existing ? undefined : requestedBook)
    setFormVersion(version => version + 1)
  }

  useEffect(() => () => { if (cover) URL.revokeObjectURL(cover.preview) }, [cover])

  function openForm(audioBook: AudioBook | null) {
    setEditing(audioBook)
    setPrefill(undefined)
    setCover(null)
    setError('')
    setFormVersion(version => version + 1)
    if (audioBook) formRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  async function fillDuration(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    const minutes = file ? await readDurationMinutes(file) : null
    if (minutes && durationRef.current) durationRef.current.value = String(minutes)
  }

  /** The audio version usually shares everything with the paper book, so choosing it fills the empty fields. */
  function fillFromBook(event: ChangeEvent<HTMLSelectElement>) {
    const book = data.books.find(item => item.slug === event.target.value)
    const form = event.target.form
    if (!book || !form || editing) return
    const fillText = (name: string, value: string) => {
      const field = form.elements.namedItem(name)
      if ((field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement) && !field.value.trim()) field.value = value
    }
    fillText('title', book.title)
    fillText('description', book.description)
    for (const [name, ids] of [['authorIds', book.authorIds], ['categoryIds', book.categoryIds]] as const) {
      const boxes = Array.from(form.querySelectorAll<HTMLInputElement>(`input[name="${name}"]`))
      if (!boxes.some(box => box.checked)) boxes.forEach(box => { box.checked = ids.includes(box.value) })
    }
  }

  async function saveAudioBook(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const file = form.get('audioFile')
    const newFile = file instanceof File && file.size > 0 ? file : null
    const authorIds = form.getAll('authorIds').map(String)
    const categoryIds = form.getAll('categoryIds').map(String)
    setNotice('')
    setError('')
    if (!newFile && !editing?.file) return setError('Аудио файлаа сонгоно уу.')
    if (!authorIds.length || !categoryIds.length) return setError('Дор хаяж нэг зохиогч, ангилал сонгоно уу.')

    setSaving('Хадгалж байна…')
    try {
      const coverUrl = cover ? (await uploadCloudinaryFile(cover.file, 'book-cover')).url
        : editing?.cover ?? data.books.find(book => book.slug === form.get('bookSlug'))?.cover ?? DEFAULT_COVER
      let storedFile: FileMetadata | null = editing?.file ?? null
      if (newFile) {
        const asset = await uploadCloudinaryFile(newFile, 'audio', percent => setSaving(`Аудио байршуулж байна… ${percent}%`))
        storedFile = { name: asset.name, size: asset.size, type: asset.type, url: asset.url, ...(asset.provider === 'cloudinary' ? { cloudinaryId: asset.id } : { storageProvider: 'firebase-storage' as const, assetId: asset.id }) }
      }
      setSaving('Хадгалж байна…')
      const id = editing?.id ?? crypto.randomUUID()
      const title = String(form.get('title') ?? '').trim()
      const description = String(form.get('description') ?? '').trim()
      const saved = await updateData(current => {
        const authors = current.authors.filter(author => authorIds.includes(author.id))
        const categories = current.categories.filter(category => categoryIds.includes(category.id))
        if (authors.length !== authorIds.length || categories.length !== categoryIds.length) throw new Error('Сонгосон зохиогч эсвэл ангилал өөрчлөгдсөн байна.')
        const audioBook: AudioBook = {
          id,
          bookSlug: String(form.get('bookSlug') ?? '') || null,
          title,
          author: authors.map(author => author.name).join(' · '),
          authorIds,
          category: categories.map(category => category.name).join(' · '),
          categoryIds,
          durationMinutes: Number(form.get('durationMinutes')),
          price: Number(form.get('price')),
          currency: 'MNT',
          cover: coverUrl,
          ...(description ? { description } : {}),
          status: form.get('status') === 'published' ? 'published' : 'draft',
          file: storedFile,
        }
        return {
          ...current,
          audioBooks: current.audioBooks.some(item => item.id === id)
            ? current.audioBooks.map(item => item.id === id ? audioBook : item)
            : [...current.audioBooks, audioBook],
        }
      })
      if (!saved) throw new Error('Аудио номыг хадгалж чадсангүй. Дахин оролдоно уу.')
      openForm(null)
      setNotice(`"${title}" хадгалагдлаа.`)
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Аудио ном хадгалахад алдаа гарлаа.')
    } finally {
      setSaving('')
    }
  }

  async function removeAudioBook(audioBook: AudioBook) {
    const sold = data.orders.some(order => order.items.some(item => item.bookSlug === `audio:${audioBook.id}`))
    const warning = sold ? ' Энэ номыг захиалсан хэрэглэгчид цаашид сонсох боломжгүй болно.' : ''
    if (!window.confirm(`"${audioBook.title}" аудио номыг устгах уу?${warning}`)) return
    setError('')
    const saved = await updateData(current => ({ ...current, audioBooks: current.audioBooks.filter(item => item.id !== audioBook.id) }))
    if (!saved) return
    if (editing?.id === audioBook.id) openForm(null)
    setNotice(`"${audioBook.title}" устгагдлаа.`)
  }

  return <main className="admin-content">
    <AdminPageHeader title="Аудио ном" subtitle="Аудио номоо нэмж, засаж, нийтэлнэ."/>
    {notice && <div className="admin-inline-notice" role="status"><Check size={16}/>{notice}<button type="button" onClick={() => setNotice('')}>Хаах</button></div>}

    <section className="admin-card book-edit-card audio-form-card" ref={formRef}>
      <div className="admin-workspace-heading"><div><h2>{editing ? `"${editing.title}" засах` : 'Аудио ном нэмэх'}</h2><p>{editing ? 'Аудио файлыг солихгүй бол файл сонгох шаардлагагүй.' : 'Аудио файлаа сонгоход үргэлжлэх хугацаа автоматаар бөглөгдөнө.'}</p></div></div>
      <form key={formVersion} className="book-edit-form" onSubmit={saveAudioBook}>
        <div className="edit-cover-column">
          <div className="edit-cover"><Image src={cover?.preview ?? editing?.cover ?? DEFAULT_COVER} alt="Нүүр зургийн урьдчилсан харагдац" width={143} height={200} unoptimized/></div>
          <label className="upload-control"><ImagePlus size={15}/>Зураг сонгох<input type="file" accept="image/jpeg,image/png,image/webp,image/avif" onChange={event => {
            const file = event.target.files?.[0]
            if (file) setCover({ file, preview: URL.createObjectURL(file) })
          }}/></label>
          <small>Сонгохгүй бол цаасан хувилбарын зургийг ашиглана</small>
        </div>
        <div className="edit-fields">
          <label>Цаасан хувилбар<select name="bookSlug" defaultValue={editing?.bookSlug ?? prefill?.slug ?? ''} onChange={fillFromBook}><option value="">Холбохгүй</option>{data.books.map(book => <option key={book.slug} value={book.slug}>{book.title}</option>)}</select><small>Дэлгүүрт байгаа номоо сонговол нэр, танилцуулга, зохиогч, ангилал өөрөө бөглөгдөнө.</small></label>
          <label>Номын нэр *<input name="title" required maxLength={160} defaultValue={editing?.title ?? prefill?.title}/></label>
          <label>Аудио файл {editing ? '' : '*'}<input name="audioFile" type="file" accept="audio/mpeg,audio/mp4,audio/x-m4a,audio/aac,audio/ogg,audio/wav,.mp3,.m4a" required={!editing?.file} onChange={event => void fillDuration(event)}/><small>{editing?.file ? `Одоогийн файл: ${editing.file.name}` : 'MP3, M4A, AAC, OGG, WAV. 100 MB хүртэл.'}</small></label>
          <div className="form-pair">
            <label>Үргэлжлэх хугацаа (минут) *<input ref={durationRef} name="durationMinutes" type="number" min="1" max="10000" required defaultValue={editing?.durationMinutes}/></label>
            <label>Үнэ (₮) *<input name="price" type="number" min="0" step="1" required defaultValue={editing?.price}/></label>
          </div>
          <CatalogTermChoices label="Зохиогч" name="authorIds" terms={data.authors} selectedIds={editing?.authorIds ?? prefill?.authorIds}/>
          <CatalogTermChoices label="Ангилал" name="categoryIds" terms={data.categories} selectedIds={editing?.categoryIds ?? prefill?.categoryIds}/>
          <label>Номын танилцуулга<textarea name="description" rows={6} maxLength={5000} defaultValue={editing?.description ?? prefill?.description} placeholder="Номын товч агуулга"/></label>
          <label>Төлөв<select name="status" defaultValue={editing?.status ?? 'published'}><option value="published">Нийтлэх</option><option value="draft">Ноорог</option></select></label>
          {error && <p role="alert" className="form-error">{error}</p>}
          <div className="edit-actions">
            <button className="primary-btn" type="submit" disabled={Boolean(saving)}>{editing ? <Music2 size={15}/> : <Plus size={15}/>}{saving || (editing ? 'Хадгалах' : 'Аудио ном нэмэх')}</button>
            {editing && <button className="cancel-btn" type="button" onClick={() => openForm(null)} disabled={Boolean(saving)}>Болих</button>}
          </div>
        </div>
      </form>
    </section>

    <section className="admin-card management-card admin-workspace-table">
      <div className="admin-workspace-heading"><div><h2>Аудио номын сан</h2><p>Зөвхөн нийтэлсэн ном дэлгүүрт харагдана.</p></div></div>
      {loading ? <p role="status">Аудио ном ачаалж байна…</p> : data.audioBooks.length === 0
        ? <p className="table-empty">Аудио ном алга.</p>
        : <div className="data-table-wrap"><table className="data-table"><thead><tr><th>Ном</th><th>Зохиогч</th><th>Хугацаа</th><th>Үнэ</th><th>Файл</th><th>Төлөв</th><th>Үйлдэл</th></tr></thead><tbody>
          {data.audioBooks.map(audio => <tr key={audio.id}>
            <td><div className="table-book"><Image src={audio.cover} alt="" width={36} height={49}/><b>{audio.title}</b></div></td>
            <td>{audio.author}</td><td>{audio.durationMinutes} мин</td><td><b>{formatMnt(audio.price)}</b></td>
            <td>{audio.file?.url ? <a href={audio.file.url} target="_blank" rel="noreferrer">Сонсох</a> : 'Файл байхгүй'}</td>
            <td><StatusBadge>{AUDIO_STATUS_LABELS[audio.status]}</StatusBadge></td>
            <td><div className="row-actions"><button type="button" aria-label={`${audio.title} засах`} title="Засах" onClick={() => openForm(audio)}><Pencil size={15}/></button><button type="button" aria-label={`${audio.title} устгах`} title="Устгах" onClick={() => void removeAudioBook(audio)}><Trash2 size={15}/></button></div></td>
          </tr>)}
        </tbody></table></div>}
    </section>
  </main>
}
