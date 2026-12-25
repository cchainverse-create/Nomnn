'use client'

import { useEffect, useState, type FormEvent } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import Link from 'next/link'
import { createUserWithEmailAndPassword, sendPasswordResetEmail, signInWithEmailAndPassword } from 'firebase/auth'
import { LockKeyhole, UserPlus } from 'lucide-react'
import { useFirebaseAuth } from './firebase-auth-provider'
import { AdminFrame } from './admin'
import { getFirebaseAuth } from '@/lib/firebase-client'

async function getRegistrationAvailability(signal?: AbortSignal): Promise<boolean> {
  const controller = new AbortController()
  const timeout = window.setTimeout(() => controller.abort(), 10000)
  const abortRequest = () => controller.abort()
  signal?.addEventListener('abort', abortRequest, { once: true })
  if (signal?.aborted) controller.abort()

  let response: Response
  try {
    response = await fetch('/api/admin/bootstrap', { cache: 'no-store', signal: controller.signal })
  } catch (error) {
    if (error instanceof Error && (error.name === 'AbortError' || error.name === 'TimeoutError')) {
      throw new Error('Firebase холболтын хариу удааширлаа. Дахин оролдоно уу.')
    }
    throw new Error('Firebase-ийн бүртгэлийн төлөвийг шалгаж чадсангүй. Холболтоо шалгаад дахин оролдоно уу.')
  } finally {
    window.clearTimeout(timeout)
    signal?.removeEventListener('abort', abortRequest)
  }

  const result = await response.json() as { available?: boolean; error?: string }
  if (!response.ok) throw new Error(result.error ?? 'Бүртгэлийн төлөвийг шалгаж чадсангүй.')
  return result.available === true
}

function getFirebaseAuthErrorMessage(error: unknown): string | null {
  const code = typeof error === 'object' && error !== null && 'code' in error && typeof error.code === 'string'
    ? error.code
    : ''

  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Имэйл эсвэл нууц үг буруу байна.'
    case 'auth/weak-password':
      return 'Нууц үг дор хаяж 6 тэмдэгт байна.'
    case 'auth/invalid-email':
      return 'Имэйл хаяг буруу байна.'
    case 'auth/user-disabled':
      return 'Энэ бүртгэлийг идэвхгүй болгосон байна.'
    case 'auth/operation-not-allowed':
      return 'Firebase Authentication-ийн Email/Password нэвтрэлтийг идэвхжүүлнэ үү.'
    case 'auth/network-request-failed':
      return 'Firebase Auth серверт холбогдож чадсангүй. Сүлжээгээ шалгаад дахин оролдоно уу.'
    case 'auth/too-many-requests':
      return 'Олон удаа амжилтгүй оролдлоо. Түр хүлээгээд дахин оролдоно уу.'
    case 'auth/invalid-api-key':
      return 'Firebase Web API key тохиргоог шалгана уу.'
    default:
      return null
  }
}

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
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [registrationAvailable, setRegistrationAvailable] = useState(false)
  const [checkingRegistration, setCheckingRegistration] = useState(true)
  const [registrationCheckError, setRegistrationCheckError] = useState('')

  useEffect(() => {
    let active = true
    async function checkRegistration() {
      const controller = new AbortController()
      try {
        const available = await getRegistrationAvailability(controller.signal)
        if (active) setRegistrationAvailable(available)
      } catch (checkError) {
        if (active) setRegistrationCheckError(checkError instanceof Error ? checkError.message : 'Firebase бүртгэлийн төлөвийг шалгаж чадсангүй.')
      } finally {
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
    setNotice('')
    try {
      const auth = getFirebaseAuth()
      if (mode === 'login') {
        await signInWithEmailAndPassword(auth, email.trim(), password)
        return
      }

      if (password !== confirmPassword) throw new Error('Нууц үгийн баталгаажуулалт таарахгүй байна.')

      // The visible button is only a UI affordance; always re-check eligibility server-side before creating an Auth account.
      const available = await getRegistrationAvailability()
      setRegistrationAvailable(available)
      if (!available) throw new Error('Анхны админы бүртгэл аль хэдийн хийгдсэн байна.')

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
          try {
            registeredUser = (await signInWithEmailAndPassword(auth, email.trim(), password)).user
          } catch (signInError) {
            const code = typeof signInError === 'object' && signInError !== null && 'code' in signInError ? signInError.code : ''
            if (code !== 'auth/invalid-credential' && code !== 'auth/wrong-password') throw signInError
            throw new Error('Энэ имэйл өмнө нь бүртгэгдсэн, харин нууц үг таарахгүй байна. Өмнөх нууц үгээ оруулах эсвэл «Нууц үг мартсан уу?» дээр дарж шинэчилнэ үү.')
          }
        }
      }

      const token = await registeredUser.getIdToken()
      const response = await fetch('/api/admin/bootstrap', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })
      const result = await response.json() as { error?: string }
      if (response.status === 409) {
        setRegistrationAvailable(false)
        setMode('login')
      }
      if (!response.ok) throw new Error(result.error ?? 'Анхны админы эрх үүсгэж чадсангүй.')

      setRegistrationAvailable(false)
      setMode('login')
      const adminReady = await refreshAdmin(registeredUser)
      if (!adminReady) throw new Error('Админы эрх үүссэн боловч нэвтрэлтийг баталгаажуулж чадсангүй. Дахин нэвтэрнэ үү.')
      router.replace('/admin')
    } catch (loginError) {
      setError(getFirebaseAuthErrorMessage(loginError) ?? (loginError instanceof Error ? loginError.message : 'Нэвтрэх эсвэл бүртгүүлэхэд алдаа гарлаа.'))
    } finally {
      setSubmitting(false)
    }
  }

  async function resetPassword() {
    setError('')
    setNotice('')
    if (!email.trim()) {
      setError('Нууц үг сэргээх имэйл хаягаа оруулна уу.')
      return
    }
    try {
      await sendPasswordResetEmail(getFirebaseAuth(), email.trim())
      setNotice('Энэ имэйл бүртгэлтэй бол нууц үг сэргээх холбоос очно. Ирсэн имэйл, спам хавтсаа шалгана уу.')
    } catch (resetError) {
      setError(getFirebaseAuthErrorMessage(resetError) ?? 'Сэргээх имэйл илгээж чадсангүй. Дахин оролдоно уу.')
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
      </>}
      {error && <p role="alert">{error}</p>}
      {notice && <p role="status">{notice}</p>}
      {user && !isAdmin && adminError && <p role="alert">{adminError}</p>}
      {mode === 'register' && registrationCheckError && <p role="alert">{registrationCheckError}</p>}
      <button className="primary-btn" disabled={submitting}>{submitting ? 'Түр хүлээнэ үү…' : mode === 'register' ? 'Админ бүртгүүлэх' : 'Нэвтрэх'}</button>
    </form>
    <button className="admin-login-switch" type="button" onClick={() => void resetPassword()}>Нууц үг мартсан уу?</button>
    <button className="admin-login-switch" type="button" onClick={() => { setError(''); setNotice(''); setMode(mode === 'login' ? 'register' : 'login') }}>{mode === 'register' ? 'Нэвтрэх хэсэг рүү буцах' : 'Анхны админаар бүртгүүлэх'}</button>
    {checkingRegistration && <p className="admin-login-hint" role="status">Бүртгэлийн төлөв шалгаж байна…</p>}
    <Link href="/">Дэлгүүр рүү буцах</Link>
  </section></main>
}
