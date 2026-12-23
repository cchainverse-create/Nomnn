'use client'

import { useEffect, useState, type FormEvent } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import Link from 'next/link'
import { createUserWithEmailAndPassword, signInWithEmailAndPassword } from 'firebase/auth'
import { LockKeyhole, UserPlus } from 'lucide-react'
import { useFirebaseAuth } from './firebase-auth-provider'
import { AdminFrame } from './admin'
import { getFirebaseAuth } from '@/lib/firebase-client'

export function AdminAccessGuard({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const router = useRouter()
  const { user, isAdmin, loading, adminError } = useFirebaseAuth()
  const isLoginPage = pathname === '/admin/login'

  useEffect(() => {
    if (!loading && !isLoginPage && !user) router.replace('/admin/login')
  }, [loading, isLoginPage, user, router])

  if (isLoginPage) return <>{children}</>
  if (loading || !user) return <main className="admin-login-page"><p role="status">Нэвтрэлтийг шалгаж байна…</p></main>
  if (!isAdmin) return <main className="admin-login-page"><section className="admin-login-card"><h1>Админы эрх шаардлагатай</h1><p role="alert">{adminError ?? 'Таны бүртгэлд админы эрх олгогдоогүй байна.'}</p><button className="primary-btn" onClick={() => window.location.assign('/admin/login')}>Нэвтрэх эрх солих</button></section></main>
  return <AdminFrame>{children}</AdminFrame>
}

export function AdminLogin() {
  const router = useRouter()
  const { user, isAdmin, loading, adminError, refreshAdmin } = useFirebaseAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [bootstrapSecret, setBootstrapSecret] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [registrationAvailable, setRegistrationAvailable] = useState(false)
  const [checkingRegistration, setCheckingRegistration] = useState(true)
  const [registrationCheckError, setRegistrationCheckError] = useState('')

  useEffect(() => {
    let active = true
    async function checkRegistration() {
      const controller = new AbortController()
      const timeout = window.setTimeout(() => controller.abort(), 10000)
      try {
        const response = await fetch('/api/admin/bootstrap', { cache: 'no-store', signal: controller.signal })
        const result = await response.json() as { available?: boolean; error?: string }
        if (!response.ok) throw new Error(result.error ?? 'Бүртгэлийн төлөвийг шалгаж чадсангүй.')
        if (active) setRegistrationAvailable(result.available === true)
      } catch (checkError) {
        if (active) setRegistrationCheckError(checkError instanceof Error ? checkError.message : 'Бүртгэлийн төлөвийг шалгаж чадсангүй.')
      } finally {
        window.clearTimeout(timeout)
        if (active) setCheckingRegistration(false)
      }
    }
    void checkRegistration()
    return () => { active = false }
  }, [])

  useEffect(() => {
    if (!loading && user && isAdmin) router.replace('/admin')
    if (!loading && user && !isAdmin && mode === 'login') setSubmitting(false)
  }, [loading, user, isAdmin, mode, router])

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSubmitting(true)
    setError('')
    try {
      const auth = getFirebaseAuth()
      if (mode === 'login') {
        await signInWithEmailAndPassword(auth, email.trim(), password)
        return
      }

      if (!registrationAvailable) throw new Error('Анхны админы бүртгэл аль хэдийн хаагдсан байна.')
      if (password !== confirmPassword) throw new Error('Нууц үгийн баталгаажуулалт таарахгүй байна.')
      if (!bootstrapSecret) throw new Error('Bootstrap нууц үгээ оруулна уу.')

      let registeredUser = auth.currentUser?.email?.toLocaleLowerCase() === email.trim().toLocaleLowerCase()
        ? auth.currentUser
        : null
      if (!registeredUser) {
        try {
          registeredUser = (await createUserWithEmailAndPassword(auth, email.trim(), password)).user
        } catch (createError) {
          if (typeof createError !== 'object' || createError === null || !('code' in createError) || createError.code !== 'auth/email-already-in-use') {
            throw createError
          }
          registeredUser = (await signInWithEmailAndPassword(auth, email.trim(), password)).user
        }
      }

      const token = await registeredUser.getIdToken()
      const response = await fetch('/api/admin/bootstrap', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ bootstrapSecret }),
      })
      const result = await response.json() as { error?: string }
      if (response.status === 409) {
        setRegistrationAvailable(false)
        setMode('login')
      }
      if (!response.ok) throw new Error(result.error ?? 'Анхны админы эрх үүсгэж чадсангүй.')

      setRegistrationAvailable(false)
      setMode('login')
      setBootstrapSecret('')
      const adminReady = await refreshAdmin(registeredUser)
      if (!adminReady) throw new Error('Админы эрх үүссэн боловч нэвтрэлтийг баталгаажуулж чадсангүй. Дахин нэвтэрнэ үү.')
      router.replace('/admin')
    } catch (loginError) {
      setError(loginError instanceof Error ? loginError.message : 'Нэвтрэх эсвэл бүртгүүлэхэд алдаа гарлаа.')
    } finally {
      setSubmitting(false)
    }
  }

  return <main className="admin-login-page"><section className="admin-login-card">
    {mode === 'register' ? <UserPlus size={28}/> : <LockKeyhole size={28}/>}
    <h1>{mode === 'register' ? 'Анхны админ бүртгүүлэх' : 'Админ нэвтрэх'}</h1>
    <p>{mode === 'register' ? 'Нэг удаагийн бүртгэлээр эхний админы эрх үүсгэнэ.' : 'Firebase email/password бүртгэлээр нэвтэрнэ үү.'}</p>
    <form onSubmit={submit}>
      <label>Имэйл<input type="email" autoComplete="username" required value={email} onChange={event => setEmail(event.target.value)}/></label>
      <label>Нууц үг<input type="password" autoComplete={mode === 'register' ? 'new-password' : 'current-password'} minLength={mode === 'register' ? 6 : undefined} required value={password} onChange={event => setPassword(event.target.value)}/></label>
      {mode === 'register' && <>
        <label>Нууц үг давтах<input type="password" autoComplete="new-password" minLength={6} required value={confirmPassword} onChange={event => setConfirmPassword(event.target.value)}/></label>
        <label>Нэг удаагийн bootstrap нууц үг<input type="password" autoComplete="off" maxLength={256} required value={bootstrapSecret} onChange={event => setBootstrapSecret(event.target.value)}/></label>
      </>}
      {error && <p role="alert">{error}</p>}
      {user && !isAdmin && adminError && <p role="alert">{adminError}</p>}
      {registrationCheckError && <p role="alert">{registrationCheckError}</p>}
      <button className="primary-btn" disabled={submitting || (mode === 'register' && !registrationAvailable)}>{submitting ? 'Түр хүлээнэ үү…' : mode === 'register' ? 'Админ бүртгүүлэх' : 'Нэвтрэх'}</button>
    </form>
    {registrationAvailable && <button className="admin-login-switch" type="button" onClick={() => { setError(''); setMode(mode === 'login' ? 'register' : 'login') }}>{mode === 'register' ? 'Нэвтрэх хэсэг рүү буцах' : 'Бүртгүүлэх'}</button>}
    {checkingRegistration && <p className="admin-login-hint" role="status">Бүртгэлийн төлөв шалгаж байна…</p>}
    <Link href="/">Дэлгүүр рүү буцах</Link>
  </section></main>
}
