'use client'

import Link from 'next/link'
import { BookOpen, FileText, LogOut, UserRound } from 'lucide-react'
import { StoreFooter, StoreHeader } from '@/components/shared'
import { useMockData } from '@/components/mock-data-provider'

export default function AccountLayout({ children }: { children: React.ReactNode }) {
  const { data, loading } = useMockData()
  const customer = data.customers.find(item => item.id === data.userAccount.customerId)

  return <main className="store-page"><StoreHeader/><section className="account-shell">
    <aside className="account-menu">
      <div className="account-profile"><span><UserRound/></span><b>{loading ? 'Ачаалж байна…' : customer?.name ?? 'Хэрэглэгчийн бүртгэл'}</b><small>{customer?.email ?? ''}</small></div>
      <Link href="/account"><UserRound size={16}/>Миний мэдээлэл</Link>
      <Link href="/account/orders"><FileText size={16}/>Миний захиалга</Link>
      <Link href="/account/library"><BookOpen size={16}/>Дижитал ном</Link>
      <Link href="/"><LogOut size={16}/>Нүүр хуудас</Link>
    </aside>
    <div className="account-main">{children}</div>
  </section><StoreFooter/></main>
}
