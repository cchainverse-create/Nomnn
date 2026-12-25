'use client'

import { useEffect, useState } from 'react'
import Image from 'next/image'
import { ImagePlus, Save, UserRound, X } from 'lucide-react'
import { useMockData } from './mock-data-provider'
import { uploadCloudinaryFile } from '@/lib/cloudinary-upload'
import { AUTHOR_EDUCATION_LABELS, saveAuthor, type Author, type AuthorEducation } from '@/lib/mock-data'

/** Not a <form>, because it is also used inside the book and audio forms. */
export function AuthorEditor({ author, onDone, onCancel }: { author?: Author; onDone: (saved: Author) => void; onCancel?: () => void }) {
  const { data, updateData } = useMockData()
  const [name, setName] = useState(author?.name ?? '')
  const [education, setEducation] = useState<AuthorEducation | ''>(author?.education ?? '')
  const [bio, setBio] = useState(author?.bio ?? '')
  const [photo, setPhoto] = useState<{ file: File; preview: string } | null>(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => () => { if (photo) URL.revokeObjectURL(photo.preview) }, [photo])

  async function save() {
    const trimmed = name.trim()
    if (!trimmed) return setError('Зохиогчийн нэр оруулна уу.')
    if (data.authors.some(item => item.id !== author?.id && item.name.trim().toLocaleLowerCase() === trimmed.toLocaleLowerCase())) return setError('Ийм нэртэй зохиогч бүртгэлтэй байна.')
    setSaving(true)
    setError('')
    try {
      const photoUrl = photo ? (await uploadCloudinaryFile(photo.file, 'book-cover')).url : author?.photo
      const next: Author = {
        id: author?.id ?? crypto.randomUUID(),
        name: trimmed,
        active: author?.active ?? true,
        ...(education ? { education } : {}),
        ...(bio.trim() ? { bio: bio.trim() } : {}),
        ...(photoUrl ? { photo: photoUrl } : {}),
      }
      if (!await updateData(current => saveAuthor(current, next))) throw new Error('Зохиогчийг хадгалж чадсангүй. Дахин оролдоно уу.')
      onDone(next)
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Зохиогчийг хадгалж чадсангүй.')
    } finally {
      setSaving(false)
    }
  }

  const image = photo?.preview ?? author?.photo
  return <div className="author-editor" role="group" aria-label={author ? `${author.name} засах` : 'Шинэ зохиогч'}>
    <div className="author-editor-photo">
      <span className="author-photo">{image ? <Image src={image} alt="" width={72} height={72} unoptimized/> : <UserRound size={28}/>}</span>
      <label className="upload-control"><ImagePlus size={14}/>Зураг<input type="file" accept="image/jpeg,image/png,image/webp,image/avif" onChange={event => {
        const file = event.target.files?.[0]
        if (file) setPhoto({ file, preview: URL.createObjectURL(file) })
      }}/></label>
    </div>
    <div className="author-editor-fields">
      <label>Зохиогчийн нэр *<input value={name} maxLength={120} onChange={event => setName(event.target.value)} onKeyDown={event => { if (event.key === 'Enter') { event.preventDefault(); void save() } }}/></label>
      <label>Боловсрол<select value={education} onChange={event => setEducation(event.target.value as AuthorEducation | '')}><option value="">Сонгоогүй</option>{Object.entries(AUTHOR_EDUCATION_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
      <label>Намтар<textarea value={bio} rows={5} maxLength={5000} placeholder="Төрсөн он, мэргэжил, бүтээлүүд, шагнал…" onChange={event => setBio(event.target.value)}/></label>
      {error && <p role="alert" className="form-error">{error}</p>}
      <div className="author-editor-actions">
        <button type="button" className="primary-btn" disabled={saving} onClick={() => void save()}><Save size={14}/>{saving ? 'Хадгалж байна…' : 'Зохиогч хадгалах'}</button>
        {onCancel && <button type="button" className="cancel-btn" disabled={saving} onClick={onCancel}><X size={14}/>Болих</button>}
      </div>
    </div>
  </div>
}
