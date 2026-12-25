'use client'

import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { PageHeading, StatusBadge } from '@/components/shared'
import { useMockData } from '@/components/mock-data-provider'
import { formatMnt, getOrderRows, ORDER_STATUS_LABELS } from '@/lib/mock-data'
import { useFirebaseAuth } from '@/components/firebase-auth-provider'

export default function AccountHome() {
  const { data, loading } = useMockData()
  const { user } = useFirebaseAuth()
  const customer = data.customers.find(item => item.id === data.userAccount.customerId)
  const lastOrder = getOrderRows(data)[0]

  return <>
    <PageHeading eyebrow="ХУВИЙН БУЛАН" title="Миний бүртгэл" description={user ? `${user.displayName || user.email} хэрэглэгчээр нэвтэрсэн.` : customer ? `${customer.name} захиалгын мэдээлэл.` : 'Захиалгыг нэвтрэхгүйгээр хийх боломжтой. Захиалгаа харахын тулд бүртгэл үүсгээрэй.'}/>
    {loading ? <p role="status">Бүртгэлийн мэдээлэл ачаалж байна…</p> : <div className="account-summary">
      <article className="account-card">
        <h2>Хувийн мэдээлэл</h2>
        <p><span>Овог нэр</span><b>{customer?.name ?? user?.displayName ?? '—'}</b></p>
        <p><span>Имэйл</span><b>{customer?.email ?? user?.email ?? '—'}</b></p>
        <p><span>Утас</span><b>{customer?.phone ?? '—'}</b></p>
      </article>
      <article className="account-card">
        <div className="account-order-head">
          <h2>Сүүлийн захиалга</h2>
          {lastOrder && <StatusBadge>{ORDER_STATUS_LABELS[lastOrder.status]}</StatusBadge>}
        </div>
        {lastOrder ? <>
          <b>{lastOrder.id}</b>
          <small>{lastOrder.date} · {formatMnt(lastOrder.total)}</small>
          <p>{lastOrder.items.map(item => item.titleSnapshot).join(', ')}</p>
        </> : <p>Одоогоор захиалга алга.</p>}
        <Link className="text-link" href="/account/orders">Захиалгаа харах <ArrowRight size={14}/></Link>
      </article>
    </div>}
  </>
}
