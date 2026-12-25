'use client'

import { useEffect, useState } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import Link from 'next/link'
import Image from 'next/image'
import { ArrowLeft, ImagePlus } from 'lucide-react'
import { AdminPageHeader } from './admin'
import { CatalogTermChoices } from './catalog-term-choices'
import { useMockData } from './mock-data-provider'
import { uploadCloudinaryFile } from '@/lib/cloudinary-upload'

export function CloudinaryBookForm({ editing = false }: { editing?: boolean }) {
  const pathname = usePathname()
  const router = useRouter()
  const { data, updateData, loading } = useMockData()
  const slug = editing ? pathname.split('/').filter(Boolean).at(-2) : undefined
  const record = slug ? data.books.find(book => book.slug === slug) : undefined
  const [preview, setPreview] = useState<string | null>(null)
  const [coverFile, setCoverFile] = useState<File | null>(null)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!preview?.startsWith('blob:')) return
    return () => URL.revokeObjectURL(preview)
  }, [preview])

  if (editing && !record && loading) return <main className="admin-content"><p role="status">Ном ачаалж байна…</p></main>
  if (editing && !record) {
    return <main className="admin-content"><AdminPageHeader title="Ном олдсонгүй"/><section className="admin-card book-edit-card"><Link className="back-link" href="/admin/books"><ArrowLeft size={15}/>Номын жагсаалт руу буцах</Link></section></main>
  }

  async function saveBook(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setUploading(true)
    try {
      const form = new FormData(event.currentTarget)
      const title = String(form.get('title') || '').trim()
      const authorIds = form.getAll('authorIds').filter((value): value is string => typeof value === 'string')
      const categoryIds = form.getAll('categoryIds').filter((value): value is string => typeof value === 'string')
      const price = Number(form.get('price'))
      if (!authorIds.length || !categoryIds.length) throw new Error('Дор хаяж нэг зохиогч, ангилал сонгоно уу.')
      if (data.authors.filter(author => authorIds.includes(author.id)).length !== authorIds.length
        || data.categories.filter(category => categoryIds.includes(category.id)).length !== categoryIds.length) {
        throw new Error('Сонгосон зохиогч эсвэл ангилал олдсонгүй.')
      }
      if (!Number.isFinite(price) || price < 0) {
        throw new Error('Үнээ шалгана уу.')
      }
      if (!coverFile && !record) throw new Error('Номын нүүр зургийг сонгоно уу.')
      const cover = coverFile
        ? (await uploadCloudinaryFile(coverFile, 'book-cover')).url
        : record?.cover ?? ''
      const baseSlug = title.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || `book-${Date.now()}`
      const nextSlug = editing && record
        ? record.slug
        : data.books.some(book => book.slug === baseSlug) ? `${baseSlug}-${Date.now()}` : baseSlug
      const nextBook = {
        slug: nextSlug,
        title,
        author: '',
        authorIds,
        category: '',
        categoryIds,
        price,
        currency: 'MNT' as const,
        cover,
        description: String(form.get('description') ?? '').trim(),
        ...(Number(form.get('pages')) > 0 ? { pages: Number(form.get('pages')) } : {}),
        ...(Number(form.get('publishedYear')) > 0 ? { publishedYear: Number(form.get('publishedYear')) } : {}),
        status: form.get('active') === 'on' ? 'active' as const : 'archived' as const,
      }
      const saved = await updateData(current => {
        const selectedAuthors = current.authors.filter(author => authorIds.includes(author.id))
        const selectedCategories = current.categories.filter(category => categoryIds.includes(category.id))
        if (selectedAuthors.length !== authorIds.length || selectedCategories.length !== categoryIds.length) {
          throw new Error('Сонгосон зохиогч эсвэл ангилал өөрчлөгдсөн байна.')
        }
        const book = {
          ...nextBook,
          author: selectedAuthors.map(author => author.name).join(' · '),
          category: selectedCategories.map(category => category.name).join(' · '),
        }
        return {
          ...current,
          books: editing
            ? current.books.map(item => item.slug === record?.slug ? book : item)
            : [...current.books, book],
        }
      })
      if (!saved) throw new Error('Номын мэдээллийг хадгалж чадсангүй. Дахин оролдоно уу.')
      router.push('/admin/books')
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : 'Ном хадгалахад алдаа гарлаа.')
    } finally {
      setUploading(false)
    }
  }

  return <main className="admin-content">
    <AdminPageHeader title={editing ? 'Ном засах' : 'Ном нэмэх'} subtitle="Номын мэдээлэл, үнэ болон файлыг бөглөнө үү."/>
    <section className="admin-card book-edit-card">
      <Link className="back-link" href="/admin/books"><ArrowLeft size={15}/>Номын жагсаалт руу буцах</Link>
      <form key={record?.slug ?? 'new'} className="book-edit-form" onSubmit={saveBook}>
        <div className="edit-cover-column">
          <div className="edit-cover"><Image src={preview ?? record?.cover ?? '/covers/default.svg'} alt="Номын нүүрний урьдчилсан харагдац" width={143} height={200} unoptimized/></div>
          <label className="upload-control"><ImagePlus size={15}/>Зураг сонгох<input type="file" accept="image/jpeg,image/png,image/webp,image/avif" onChange={event => {
            const file = event.target.files?.[0]
            if (!file) return
            setCoverFile(file)
            setPreview(URL.createObjectURL(file))
            setError('')
          }}/></label>
          <small>10 MB хүртэл</small>
          {uploading && <small role="status">Байршуулж байна…</small>}
          {error && <small role="alert">{error}</small>}
        </div>
        <div className="edit-fields">
          <label>Номын нэр *<input name="title" required defaultValue={record?.title ?? ''} placeholder="Номын нэр"/></label>
          <label>Номын танилцуулга<textarea name="description" rows={7} maxLength={5000} defaultValue={record?.description ?? ''} placeholder="Номын товч агуулга"/></label>
          <CatalogTermChoices label="Зохиогч" name="authorIds" terms={data.authors} selectedIds={record?.authorIds}/>
          <CatalogTermChoices label="Ангилал" name="categoryIds" terms={data.categories} selectedIds={record?.categoryIds}/>
          <div className="form-pair">
            <label>Хуудасны тоо<input name="pages" type="number" min="1" step="1" defaultValue={record?.pages ?? ''}/></label>
            <label>Хэвлэгдсэн он<input name="publishedYear" type="number" min="1500" max="2100" step="1" defaultValue={record?.publishedYear ?? ''}/></label>
          </div>
          <label>Цаасан номын үнэ *<input name="price" type="number" min="0" step="1" required placeholder="25000" defaultValue={record?.price ?? ''}/></label>
          <label className="check-line"><input name="active" type="checkbox" defaultChecked={record?.status !== 'archived'}/> Дэлгүүрт харуулах</label>
          <div className="edit-actions"><button className="primary-btn" disabled={uploading}>{uploading ? 'Байршуулж байна…' : 'Хадгалах'}</button><Link className="cancel-btn" href="/admin/books">Цуцлах</Link></div>
        </div>
      </form>
    </section>
  </main>
}
