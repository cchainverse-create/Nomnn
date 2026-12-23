'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { House, LibraryBig, ShoppingCart, CreditCard, UsersRound, Music2, Truck, Settings, LogOut, Tags } from 'lucide-react'
import { Logo } from './shared'
import { useFirebaseAuth } from './firebase-auth-provider'
import { useRouter } from 'next/navigation'

const items = [
  ['Ерөнхий самбар', '/admin', House],
  ['Ном удирдах', '/admin/books', LibraryBig],
  ['Захиалга удирдах', '/admin/orders', ShoppingCart],
  ['Төлбөр удирдах', '/admin/payments', CreditCard],
  ['Хэрэглэгчид', '/admin/customers', UsersRound],
  ['Аудио ном', '/admin/audio', Music2],
  ['Мэдээлэл', '/admin/information', Tags],
  ['Нөөц ба хүргэлт', '/admin/inventory', Truck],
  ['Тохиргоо', '/admin/settings', Settings],
] as const

export function AdminSidebar() {
  const path = usePathname()
  const { logout } = useFirebaseAuth()
  const router = useRouter()
  async function signOutAdmin() {
    await logout()
    router.push('/')
  }
  return <aside className="admin-rail"><Link href="/admin" className="admin-logo"><Logo light/><small>Админ</small></Link><nav>{items.map(([label, href, Icon]) => <Link key={href} href={href} className={path === href || (href !== '/admin' && path.startsWith(href)) ? 'active' : ''}><Icon size={17}/><span>{label}</span></Link>)}</nav><button className="admin-logout" onClick={signOutAdmin}><LogOut size={16}/>Гарах</button></aside>
}

export function AdminPageHeader({ title, subtitle }: { title: string; subtitle?: string }) {
  const { user } = useFirebaseAuth()
  return <header className="admin-page-header"><div><h1>{title}</h1>{subtitle && <p>{subtitle}</p>}</div><div className="admin-user"><span className="admin-avatar"><UsersRound size={18}/></span><b>{user?.email ?? 'Админ'}</b></div></header>
}

export function AdminFrame({ children }: { children: React.ReactNode }) {
  return <div className="admin-app"><AdminSidebar/><div className="admin-workspace">{children}</div></div>
}
