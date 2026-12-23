'use client'

import { useState, type FormEvent } from 'react'
import { Check, Music2, Plus, Trash2 } from 'lucide-react'
import { AdminPageHeader } from './admin'
import { CatalogTermChoices } from './catalog-term-choices'
import { useMockData } from './mock-data-provider'
import { uploadCloudinaryFile } from '@/lib/cloudinary-upload'
import type { AudioBook } from '@/lib/mock-data'

function getErrorMessage(error: unknown): string {
  if (error instanceof Error && error.message) return error.message
  return 'Firebase үйлдэл амжилтгүй боллоо.'
}

export function FirebaseAudioAdmin() {
  const { data, updateData, loading } = useMockData()
  const audioBooks = data.audioBooks
  const [saving, setSaving] = useState(false)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')

  async function addAudioBook(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const formElement = event.currentTarget
    const form = new FormData(formElement)
    const file = form.get('audioFile')
    const authorIds = form.getAll('authorIds').filter((value): value is string => typeof value === 'string')
    const categoryIds = form.getAll('categoryIds').filter((value): value is string => typeof value === 'string')
    if (!(file instanceof File) || file.size === 0) {
      setError('MP3 файлаа сонгоно уу.')
      return
    }
    if (!authorIds.length || !categoryIds.length
      || data.authors.filter(author => authorIds.includes(author.id)).length !== authorIds.length
      || data.categories.filter(category => categoryIds.includes(category.id)).length !== categoryIds.length) {
      setError('Дор хаяж нэг бүртгэлтэй зохиогч, ангилал сонгоно уу.')
      return
    }

    setSaving(true)
    setError('')
    setNotice('')
    try {
      const asset = await uploadCloudinaryFile(file, 'audio')
      const saved = await updateData(current => {
        const selectedAuthors = current.authors.filter(author => authorIds.includes(author.id))
        const selectedCategories = current.categories.filter(category => categoryIds.includes(category.id))
        if (selectedAuthors.length !== authorIds.length || selectedCategories.length !== categoryIds.length) {
          throw new Error('Сонгосон зохиогч эсвэл ангилал өөрчлөгдсөн байна.')
        }
        return {
          ...current,
          audioBooks: [...current.audioBooks, {
          id: crypto.randomUUID(),
          bookSlug: null,
          title: String(form.get('title') ?? '').trim(),
          author: selectedAuthors.map(author => author.name).join(' · '),
          authorIds,
          category: selectedCategories.map(category => category.name).join(' · '),
          categoryIds,
          durationMinutes: Number(form.get('durationMinutes')),
          price: Number(form.get('price')),
          currency: 'MNT',
          cover: String(form.get('cover') ?? '').trim() || '/covers/diplom.svg',
          status: form.get('status') === 'published' ? 'published' : 'draft',
          file: { name: asset.name, size: asset.size, type: asset.type, url: asset.url, cloudinaryId: asset.id },
        }],
        }
      })
      if (!saved) throw new Error('Firebase хадгалалтыг баталгаажуулж чадсангүй.')
      formElement.reset()
      setNotice('Аудио ном Firebase-д хадгалагдлаа.')
    } catch (saveError) {
      setError(getErrorMessage(saveError))
    } finally {
      setSaving(false)
    }
  }

  async function removeAudioBook(audioBook: AudioBook) {
    if (!window.confirm(`"${audioBook.title}" аудио номыг Firebase-с устгах уу?`)) return
    setError('')
    setNotice('')
    try {
      const saved = await updateData(current => ({
        ...current,
        audioBooks: current.audioBooks.filter(item => item.id !== audioBook.id),
      }))
      if (saved) setNotice(`"${audioBook.title}" Firebase-с устгагдлаа.`)
    } catch (deleteError) {
      setError(getErrorMessage(deleteError))
    }
  }

  async function toggleStatus(audioBook: AudioBook) {
    setError('')
    try {
      await updateData(current => ({
        ...current,
        audioBooks: current.audioBooks.map(item => item.id === audioBook.id
          ? { ...item, status: item.status === 'published' ? 'draft' : 'published' }
          : item),
      }))
    } catch (updateError) {
      setError(getErrorMessage(updateError))
    }
  }

  return <main className="admin-content">
    <AdminPageHeader title="Аудио ном" subtitle="Firebase Realtime Database-д хадгалж, MP3 файлыг Cloudinary-д байршуулна."/>
    {notice && <div className="admin-inline-notice" role="status"><Check size={16}/>{notice}</div>}
    {error && <div className="admin-inline-notice" role="alert">{error}</div>}

    <section className="admin-card management-card">
      <div className="admin-workspace-heading"><div><h2><Plus size={17}/>Аудио ном нэмэх</h2><p>MP3 файлаа оруулж, аудио номын мэдээллийг бөглөнө үү.</p></div></div>
      <form className="admin-settings-grid" onSubmit={addAudioBook}>
        <label>Номын нэр<input name="title" required maxLength={160}/></label>
        <CatalogTermChoices label="Зохиогч" name="authorIds" terms={data.authors}/>
        <CatalogTermChoices label="Ангилал" name="categoryIds" terms={data.categories}/>
        <label>Үргэлжлэх хугацаа (минут)<input name="durationMinutes" type="number" min="1" max="10000" required/></label>
        <label>Үнэ (₮)<input name="price" type="number" min="0" step="1" required/></label>
        <label>Нүүр зургийн URL<input name="cover" type="text" defaultValue="/covers/diplom.svg"/></label>
        <label>Төлөв<select name="status" defaultValue="draft"><option value="draft">Ноорог</option><option value="published">Нийтлэх</option></select></label>
        <label>MP3 файл<input name="audioFile" type="file" accept=".mp3,audio/mpeg" required/></label>
        <button className="primary-btn" type="submit" disabled={saving}><Music2 size={15}/>{saving ? 'Хадгалж байна…' : 'Аудио ном нэмэх'}</button>
      </form>
    </section>

    <section className="admin-card management-card admin-workspace-table">
      <div className="admin-workspace-heading"><div><h2>Аудио номын сан</h2><p>Firebase Realtime Database-аас бодитоор уншиж байна.</p></div></div>
      {loading ? <p role="status">Аудио ном ачаалж байна…</p> : audioBooks.length === 0
        ? <p className="table-empty">Firebase-д аудио ном алга.</p>
        : <div className="data-table-wrap"><table className="data-table"><thead><tr><th>Ном</th><th>Зохиогч</th><th>Ангилал</th><th>Хугацаа</th><th>MP3 файл</th><th>Төлөв</th><th>Үйлдэл</th></tr></thead><tbody>
          {audioBooks.map(audio => <tr key={audio.id}>
            <td><b>{audio.title}</b></td><td>{audio.author}</td><td>{audio.category}</td><td>{audio.durationMinutes} мин</td>
            <td>{audio.file?.url ? <a href={audio.file.url} target="_blank" rel="noreferrer">{audio.file.name}</a> : 'Файл байхгүй'}</td>
            <td><button className="table-link" type="button" onClick={() => toggleStatus(audio)}>{audio.status === 'published' ? 'Нийтэлсэн' : 'Ноорог'}</button></td>
            <td><button className="table-link" type="button" onClick={() => removeAudioBook(audio)}><Trash2 size={14}/>Устгах</button></td>
          </tr>)}
        </tbody></table></div>}
    </section>
  </main>
}
