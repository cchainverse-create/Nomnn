'use client'

import Link from 'next/link'
import { BookOpen, FileText, LogOut, UserRound } from 'lucide-react'
import { StoreFooter, StoreHeader } from '@/components/shared'
import { useMockData } from '@/components/mock-data-provider'
import { useFirebaseAuth } from '@/components/firebase-auth-provider'

export default function AccountLayout({ children }: { children: React.ReactNode }) {
  const { data, loading } = useMockData()
  const { user, logout } = useFirebaseAuth()
  const customer = data.customers.find(item => item.id === data.userAccount.customerId)

  return <main className="store-page"><StoreHeader/><section className="account-shell">
    <aside className="account-menu">
      <div className="account-profile"><span><UserRound/></span><b>{loading ? 'Ачаалж байна…' : user?.displayName || customer?.name || 'Хэрэглэгчийн бүртгэл'}</b><small>{user?.email ?? customer?.email ?? ''}</small></div>
      {!user ? <Link href="/account/login"><UserRound size={16}/>Нэвтрэх, бүртгүүлэх</Link> : <button type="button" className="account-logout" onClick={() => void logout()}><LogOut size={16}/>Гарах</button>}
      <Link href="/account"><UserRound size={16}/>Миний мэдээлэл</Link>
      <Link href="/account/orders"><FileText size={16}/>Миний захиалга</Link>
      <Link href="/account/library"><BookOpen size={16}/>Дижитал ном</Link>
      <Link href="/"><LogOut size={16}/>Нүүр хуудас</Link>
    </aside>
    <div className="account-main">{children}</div>
  </section><StoreFooter/></main>
}
