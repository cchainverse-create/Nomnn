'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { House, LibraryBig, ShoppingCart, CreditCard, UsersRound, Music2, Settings, LogOut, Tags, BellRing, Store } from 'lucide-react'
import { Logo } from './shared'
import { useFirebaseAuth } from './firebase-auth-provider'
import { useMockData } from './mock-data-provider'
import { useRouter } from 'next/navigation'

const items = [
  ['Ерөнхий самбар', '/admin', House],
  ['Ном удирдах', '/admin/books', LibraryBig],
  ['Захиалга удирдах', '/admin/orders', ShoppingCart],
  ['Төлбөр удирдах', '/admin/payments', CreditCard],
  ['Хэрэглэгчид', '/admin/customers', UsersRound],
  ['Аудио ном', '/admin/audio', Music2],
  ['Мэдээлэл', '/admin/information', Tags],
  ['Тохиргоо', '/admin/settings', Settings],
] as const

export function AdminSidebar() {
  const path = usePathname()
  const { logout } = useFirebaseAuth()
  const { data } = useMockData()
  const waiting: Record<string, number> = {
    '/admin/orders': data.orders.filter(order => order.status === 'new').length,
    '/admin/payments': data.payments.filter(payment => payment.status === 'pending' && payment.reportedAt).length,
  }
  const router = useRouter()
  async function signOutAdmin() {
    await logout()
    router.push('/')
  }
  return <aside className="admin-rail"><Link href="/admin" className="admin-logo"><Logo light/><small>Админ</small></Link><nav>{items.map(([label, href, Icon]) => <Link key={href} href={href} className={path === href || (href !== '/admin' && path.startsWith(href)) ? 'active' : ''}><Icon size={17}/><span>{label}</span>{waiting[href] > 0 && <i className="nav-count">{waiting[href]}</i>}</Link>)}<Link href="/"><Store size={17}/><span>Дэлгүүр үзэх</span></Link></nav><button className="admin-logout" onClick={signOutAdmin}><LogOut size={16}/>Гарах</button></aside>
}

export function AdminPageHeader({ title, subtitle }: { title: string; subtitle?: string }) {
  const { user } = useFirebaseAuth()
  return <header className="admin-page-header"><div><h1>{title}</h1>{subtitle && <p>{subtitle}</p>}</div><div className="admin-user"><span className="admin-avatar"><UsersRound size={18}/></span><b>{user?.email ?? 'Админ'}</b></div></header>
}

/** Announces orders and payment reports that arrive while the admin area is open. */
function AdminAlerts() {
  const { data, adminReady } = useMockData()
  const seen = useRef<Set<string> | null>(null)
  const [alert, setAlert] = useState<{ text: string; href: string } | null>(null)

  useEffect(() => {
    // The public catalog has no orders; comparing against it would announce every old order as new.
    if (!adminReady) return
    const reported = data.payments.filter(payment => payment.reportedAt)
    const known = seen.current
    seen.current = new Set([...data.orders.map(order => order.id), ...reported.map(payment => payment.id)])
    if (!known) return
    const newReport = data.settings.notifyPayments ? reported.find(payment => !known.has(payment.id)) : undefined
    const newOrder = data.settings.notifyNewOrders ? data.orders.find(order => !known.has(order.id)) : undefined
    if (newReport) setAlert({ text: `${newReport.orderId} захиалгын төлбөрийг төлсөн гэж мэдэгдлээ.`, href: '/admin/orders' })
    else if (newOrder) setAlert({ text: `Шинэ захиалга ирлээ: ${newOrder.id}`, href: '/admin/orders' })
  }, [data, adminReady])

  if (!alert) return null
  return <div className="admin-alert" role="status"><BellRing size={17}/><Link href={alert.href} onClick={() => setAlert(null)}>{alert.text}</Link><button type="button" aria-label="Мэдэгдэл хаах" onClick={() => setAlert(null)}>×</button></div>
}

export function AdminFrame({ children }: { children: React.ReactNode }) {
  return <div className="admin-app"><AdminSidebar/><div className="admin-workspace"><AdminAlerts/>{children}</div></div>
}
