'use client'

import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { ShieldCheck, UserPlus } from 'lucide-react'
import { useFirebaseAuth } from './firebase-auth-provider'

type AdminUser = { uid: string; email: string; displayName: string }

export function AdminUsersPanel() {
  const { user } = useFirebaseAuth()
  const [admins, setAdmins] = useState<AdminUser[]>([])
  const [email, setEmail] = useState('')
  const [resetLink, setResetLink] = useState('')
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [removingUid, setRemovingUid] = useState('')

  const loadAdmins = useCallback(async () => {
    if (!user) return
    const token = await user.getIdToken()
    const response = await fetch('/api/admin/users', { headers: { Authorization: `Bearer ${token}` }, cache: 'no-store' })
    const result = await response.json() as { admins?: AdminUser[]; error?: string }
    if (!response.ok) throw new Error(result.error ?? 'Админы жагсаалтыг ачаалж чадсангүй.')
    setAdmins(result.admins ?? [])
  }, [user])

  useEffect(() => { void loadAdmins().catch(loadError => setError(loadError instanceof Error ? loadError.message : 'Алдаа гарлаа.')) }, [loadAdmins])

  async function createAdmin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!user) return
    setBusy(true)
    setError('')
    setNotice('')
    setResetLink('')
    try {
      const token = await user.getIdToken()
      const response = await fetch('/api/admin/users', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      })
      const result = await response.json() as { email?: string; passwordResetLink?: string; error?: string }
      if (!response.ok) throw new Error(result.error ?? 'Админ бүртгэж чадсангүй.')
      setEmail('')
      setNotice(`${result.email} хаягт админы эрх үүсгэлээ. Нууц үг тохируулах холбоосыг тухайн хүнд аюулгүйгээр дамжуулаарай.`)
      setResetLink(result.passwordResetLink ?? '')
      await loadAdmins()
    } catch (createError) {
      setError(createError instanceof Error ? createError.message : 'Админ бүртгэхэд алдаа гарлаа.')
    } finally {
      setBusy(false)
    }
  }

  async function copyResetLink() {
    try {
      await navigator.clipboard.writeText(resetLink)
      setNotice('Нууц үг тохируулах холбоосыг хууллаа. Одоо тухайн админд аюулгүйгээр явуулна уу.')
    } catch {
      setError('Холбоосыг автоматаар хуулж чадсангүй. Доорх холбоос дээр дарж хуулна уу.')
    }
  }

  async function removeAdmin(admin: AdminUser) {
    if (!user || admin.uid === user.uid) return
    if (!window.confirm(`${admin.email || admin.uid} админы эрхийг цуцлах уу? Firebase Auth хэрэглэгчийг устгахгүй.`)) return
    setRemovingUid(admin.uid)
    setError('')
    setNotice('')
    try {
      const token = await user.getIdToken()
      const response = await fetch('/api/admin/users', {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ uid: admin.uid }),
      })
      const result = await response.json() as { error?: string }
      if (!response.ok) throw new Error(result.error ?? 'Админы эрхийг цуцалж чадсангүй.')
      setNotice(`${admin.email || admin.uid} админы эрхийг цуцаллаа.`)
      await loadAdmins()
    } catch (removeError) {
      setError(removeError instanceof Error ? removeError.message : 'Админы эрхийг цуцлахад алдаа гарлаа.')
    } finally {
      setRemovingUid('')
    }
  }

  return <section className="admin-card admin-settings-card" style={{ marginTop: 16 }}>
    <div className="settings-title"><span><ShieldCheck size={18}/></span><div><h2>Админ эрхүүд</h2><p>Одоогийн админ зөвхөн өөрөө шинэ админ нэмнэ.</p></div></div>
    <ul className="catalog-term-list">
      {admins.map(admin => <li key={admin.uid}><span>{admin.email || admin.uid}{admin.uid === user?.uid && <small>Та</small>}</span>{admin.uid !== user?.uid && <button type="button" className="table-link" disabled={!!removingUid} onClick={() => void removeAdmin(admin)}>{removingUid === admin.uid ? 'Цуцалж байна…' : 'Эрх цуцлах'}</button>}</li>)}
    </ul>
    <form onSubmit={createAdmin} className="catalog-term-add">
      <label htmlFor="new-admin-email">Шинэ админы имэйл</label>
      <div><input id="new-admin-email" type="email" required maxLength={254} value={email} onChange={event => setEmail(event.target.value)} placeholder="admin@example.com"/><button className="primary-btn" disabled={busy}><UserPlus size={15}/>{busy ? 'Бүртгэж байна…' : 'Админ нэмэх'}</button></div>
    </form>
    {notice && <p role="status" className="admin-inline-notice">{notice}</p>}
    {error && <p role="alert" className="catalog-term-error">{error}</p>}
    {resetLink && <div className="catalog-term-add"><label htmlFor="admin-reset-link">Нууц үг тохируулах холбоос</label><div><input id="admin-reset-link" readOnly value={resetLink}/><button type="button" className="primary-btn" onClick={() => void copyResetLink()}>Хуулах</button></div><p className="settings-note">Энэ холбоосыг имэйлээр автоматаар явуулахгүй. Зөвхөн тухайн админд дамжуулна уу.</p></div>}
  </section>
}
