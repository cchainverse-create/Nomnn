'use client'

import { useState, type FormEvent } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { createUserWithEmailAndPassword, sendPasswordResetEmail, updateProfile, signInWithEmailAndPassword } from 'firebase/auth'
import { getFirebaseAuth } from '@/lib/firebase-client'

export function AccountAuthForm({ mode }: { mode: 'login' | 'register' }) {
  const router = useRouter()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy(true)
    setError('')
    setNotice('')
    try {
      const auth = getFirebaseAuth()
      if (mode === 'register') {
        const credential = await createUserWithEmailAndPassword(auth, email.trim(), password)
        if (name.trim()) await updateProfile(credential.user, { displayName: name.trim() })
      } else {
        await signInWithEmailAndPassword(auth, email.trim(), password)
      }
      router.replace('/account')
    } catch (authError) {
      const code = typeof authError === 'object' && authError && 'code' in authError ? String(authError.code) : ''
      setError(code === 'auth/email-already-in-use' ? 'Энэ имэйлээр бүртгэл үүссэн байна.'
        : code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found' ? 'Имэйл эсвэл нууц үг буруу байна.'
          : code === 'auth/weak-password' ? 'Нууц үг дор хаяж 6 тэмдэгт байна.'
            : authError instanceof Error ? authError.message : 'Нэвтрэх хүсэлтийг гүйцэтгэж чадсангүй.')
    } finally {
      setBusy(false)
    }
  }

  async function resetPassword() {
    if (!email.trim()) {
      setError('Нууц үг сэргээх имэйл хаягаа оруулна уу.')
      return
    }
    setError('')
    try {
      await sendPasswordResetEmail(getFirebaseAuth(), email.trim())
      setNotice('Нууц үг сэргээх холбоосыг имэйл рүү илгээлээ.')
    } catch (resetError) {
      setError(resetError instanceof Error ? resetError.message : 'Сэргээх имэйл илгээж чадсангүй.')
    }
  }

  return <main className="admin-login-page"><section className="admin-login-card">
    <h1>{mode === 'register' ? 'Хэрэглэгчээр бүртгүүлэх' : 'Хэрэглэгчээр нэвтрэх'}</h1>
    <p>{mode === 'register' ? 'Захиалга, аудио номоо аль ч төхөөрөмжөөс үзэхийн тулд бүртгүүлээрэй.' : 'Захиалга, аудио номоо үзэхийн тулд нэвтэрнэ үү.'}</p>
    <form onSubmit={submit}>
      {mode === 'register' && <label>Нэр<input value={name} onChange={event => setName(event.target.value)} autoComplete="name" maxLength={100}/></label>}
      <label>Имэйл<input type="email" required autoComplete="email" value={email} onChange={event => setEmail(event.target.value)} maxLength={160}/></label>
      <label>Нууц үг<input type="password" required minLength={6} autoComplete={mode === 'register' ? 'new-password' : 'current-password'} value={password} onChange={event => setPassword(event.target.value)}/></label>
      {error && <p role="alert">{error}</p>}{notice && <p role="status">{notice}</p>}
      <button className="primary-btn" disabled={busy}>{busy ? 'Түр хүлээнэ үү…' : mode === 'register' ? 'Бүртгүүлэх' : 'Нэвтрэх'}</button>
    </form>
    {mode === 'login' && <button type="button" className="admin-login-switch" onClick={() => void resetPassword()}>Нууц үг мартсан уу?</button>}
    <Link href={mode === 'register' ? '/account/login' : '/account/register'}>{mode === 'register' ? 'Бүртгэлтэй бол нэвтрэх' : 'Шинээр бүртгүүлэх'}</Link>
    <Link href="/account">Хэрэглэгчийн булан руу буцах</Link>
  </section></main>
}
