'use client'

import { useMemo, useState, type FormEvent } from 'react'
import { Search, SlidersHorizontal, Download, MoreHorizontal, Music2, Package, UsersRound, CreditCard, Check, Save, Bell, Store, Truck, ShieldCheck } from 'lucide-react'
import { AdminPageHeader } from './admin'
import { useMockData } from './mock-data-provider'
import { AUDIO_STATUS_LABELS, formatMnt, getAudioRows, getAudioSummary, getCustomerRows, getCustomersSummary, getInventoryRows, getInventorySummary, getPaymentRows, getPaymentsSummary, PAYMENT_STATUS_LABELS } from '@/lib/mock-data'
import { StatusBadge } from './shared'
import { AdminUsersPanel } from './admin-users-panel'

type Section = 'payments' | 'customers' | 'audio' | 'inventory'

function downloadCsv(name: string, rows: string[][]) {
  const content = '\uFEFF' + rows.map(row => row.map(value => `"${value.replaceAll('"', '""')}"`).join(',')).join('\r\n')
  const url = URL.createObjectURL(new Blob([content], { type: 'text/csv;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = name
  link.click()
  URL.revokeObjectURL(url)
}

export function AdminWorkspace({ section }: { section: Section }) {
  const { data, updateData } = useMockData()
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('all')
  const [notice, setNotice] = useState('')
  const payments = getPaymentRows(data)
  const customers = getCustomerRows(data)
  const inventory = getInventoryRows(data)
  const audioBooks = getAudioRows(data)
  const paymentSummary = getPaymentsSummary(data)
  const customerSummary = getCustomersSummary(data)
  const inventorySummary = getInventorySummary(data)
  const audioSummary = getAudioSummary(data)
  const config = {
    payments: { title: 'Төлбөрийн удирдлага', subtitle: 'Банкны шилжүүлэг болон захиалгын төлбөрийг нэг дор хянана.', icon: CreditCard },
    customers: { title: 'Хэрэглэгчид', subtitle: 'Харилцагчдын бүртгэл, худалдан авалтын мэдээлэл.', icon: UsersRound },
    audio: { title: 'Аудио ном', subtitle: 'Аудио номын каталог, нийтлэлийн төлөвийг удирдана.', icon: Music2 },
    inventory: { title: 'Нөөц ба хүргэлт', subtitle: 'Номын үлдэгдэл болон нөөцийн төлөвийг хянана.', icon: Package },
  }[section]
  const needle = query.trim().toLocaleLowerCase()
  const filteredPayments = useMemo(() => payments.filter(row => `${row.orderId} ${row.customer?.name ?? ''}`.toLocaleLowerCase().includes(needle) && (filter === 'all' || row.status === filter)), [payments, needle, filter])
  const filteredCustomers = useMemo(() => customers.filter(row => `${row.name} ${row.email} ${row.phone}`.toLocaleLowerCase().includes(needle)), [customers, needle])
  const filteredInventory = useMemo(() => inventory.filter(row => `${row.book?.title ?? row.bookSlug} ${row.book?.author ?? ""}`.toLocaleLowerCase().includes(needle)), [inventory, needle])
  const filteredAudio = useMemo(() => audioBooks.filter(row => `${row.title} ${row.author}`.toLocaleLowerCase().includes(needle)), [audioBooks, needle])

  const exportRows = () => {
    if (section === 'payments') downloadCsv('nom-tulbur.csv', [['Захиалгын дугаар', 'Хэрэглэгч', 'Дүн', 'Төлөв', 'Огноо'], ...filteredPayments.map(row => [row.orderId, row.customer?.name ?? '', formatMnt(row.amount), PAYMENT_STATUS_LABELS[row.status], row.date])])
    else if (section === 'customers') downloadCsv('nom-hereglegch.csv', [['Нэр', 'Имэйл', 'Утас', 'Захиалга', 'Нийт төлсөн'], ...filteredCustomers.map(row => [row.name, row.email, row.phone, String(row.orderCount), formatMnt(row.spent)])])
    else if (section === 'inventory') downloadCsv('nom-noots.csv', [['Ном', 'Зохиогч', 'Ангилал', 'Үнэ', 'Үлдэгдэл'], ...filteredInventory.map(row => [row.book?.title ?? row.bookSlug, row.book?.author ?? "", row.book?.category ?? "", row.book ? formatMnt(row.book.price) : "—", String(row.quantity)])])
    else downloadCsv('nom-audio.csv', [['Ном', 'Зохиогч', 'Үргэлжлэх минут', 'Төлөв'], ...filteredAudio.map(row => [row.title, row.author, String(row.durationMinutes), AUDIO_STATUS_LABELS[row.status]])])
  }

  async function approvePayment(paymentId: string, orderId: string) {
    const saved = await updateData(current => ({
      ...current,
      payments: current.payments.map(item => item.id === paymentId ? { ...item, status: 'paid' } : item),
    }))
    if (saved) setNotice(`${orderId} төлбөр Firebase-д баталгаажлаа.`)
  }

  return <main className="admin-content"><AdminPageHeader title={config.title} subtitle={config.subtitle}/>
    <section className="admin-workspace-stats">
      <article><span className="admin-workspace-icon blue"><config.icon size={19}/></span><div><small>{section === 'payments' ? 'Нийт гүйлгээ' : section === 'customers' ? 'Нийт хэрэглэгч' : section === 'audio' ? 'Нийт аудио ном' : 'Нөөцийн ном'}</small><b>{section === 'payments' ? paymentSummary.total : section === 'customers' ? customerSummary.total : section === 'audio' ? audioSummary.total : inventorySummary.bookCount}</b><em>Firebase өгөгдөл</em></div></article>
      <article><span className="admin-workspace-icon green"><Check size={19}/></span><div><small>{section === 'payments' ? 'Төлөгдсөн' : section === 'customers' ? 'Идэвхтэй' : section === 'audio' ? 'Нийтлэгдсэн' : 'Нийт ширхэг'}</small><b>{section === 'payments' ? paymentSummary.paid : section === 'customers' ? customerSummary.active : section === 'audio' ? audioSummary.published : inventorySummary.units}</b><em>{section === 'inventory' ? 'Бүх нөөцийн мөрийн нийлбэр' : 'Жагсаалтаас тооцов'}</em></div></article>
      <article><span className="admin-workspace-icon amber"><SlidersHorizontal size={19}/></span><div><small>{section === 'payments' ? 'Хүлээгдэж/амжилтгүй' : section === 'customers' ? 'Идэвхгүй' : section === 'audio' ? 'Ноорог' : 'Нөөц багатай'}</small><b>{section === 'payments' ? paymentSummary.pendingOrFailed : section === 'customers' ? customerSummary.archived : section === 'audio' ? audioSummary.draft : inventorySummary.lowStock}</b><em>Жагсаалтаас тооцов</em></div></article>
    </section>
    {notice && <div className="admin-inline-notice"><Check size={16}/>{notice}<button onClick={() => setNotice('')}>Хаах</button></div>}
    <section className="admin-card management-card admin-workspace-table"><div className="admin-workspace-heading"><div><h2>{section === 'payments' ? 'Төлбөрийн жагсаалт' : section === 'customers' ? 'Хэрэглэгчийн жагсаалт' : section === 'audio' ? 'Аудио номын каталог' : 'Барааны үлдэгдэл'}</h2><p>Firebase Realtime Database-аас хайж, шүүнэ үү.</p></div><button className="admin-export" onClick={exportRows}><Download size={15}/>CSV татах</button></div>
      <div className="table-toolbar"><label className="admin-search"><Search size={16}/><input value={query} onChange={event => setQuery(event.target.value)} placeholder={section === 'customers' ? 'Нэр, имэйлээр хайх…' : 'Жагсаалтаас хайх…'}/></label>{section === 'payments' && <label className="admin-filter"><select value={filter} onChange={event => setFilter(event.target.value)}><option value="all">Бүгд</option><option value="paid">Төлөгдсөн</option><option value="pending">Төлөгдөөгүй</option><option value="failed">Амжилтгүй</option></select></label>}</div>
      <div className="data-table-wrap"><table className="data-table"><thead><tr>{section === 'payments' ? <><th>Захиалгын дугаар</th><th>Хэрэглэгч</th><th>Дүн</th><th>Төлбөрийн төлөв</th><th>Огноо</th><th>Үйлдэл</th></> : section === 'customers' ? <><th>Хэрэглэгч</th><th>Холбоо барих</th><th>Захиалга</th><th>Нийт төлсөн</th><th>Бүртгүүлсэн</th><th>Төлөв</th><th>Үйлдэл</th></> : section === 'inventory' ? <><th>Ном</th><th>Зохиогч</th><th>Ангилал</th><th>Үнэ</th><th>Үлдэгдэл</th><th>Үйлдэл</th></> : <><th>Аудио ном</th><th>Зохиогч</th><th>Ангилал</th><th>Үргэлжлэх хугацаа</th><th>Төлөв</th><th>Үйлдэл</th></>}</tr></thead><tbody>
        {section === 'payments' && filteredPayments.map(row => <tr key={row.id}><td><b>{row.orderId}</b></td><td>{row.customer?.name ?? 'Тодорхойгүй хэрэглэгч'}</td><td><b>{formatMnt(row.amount)}</b></td><td><StatusBadge>{PAYMENT_STATUS_LABELS[row.status]}</StatusBadge></td><td>{row.date}</td><td>{row.status === 'pending' ? <button className="table-link" onClick={() => void approvePayment(row.id, row.orderId)}>Төлбөр батлах</button> : <span>—</span>}</td></tr>)}
        {section === 'customers' && filteredCustomers.map(row => <tr key={row.id}><td><b>{row.name}</b></td><td>{row.email}<br/>{row.phone}</td><td>{row.orderCount}</td><td><b>{formatMnt(row.spent)}</b></td><td>{row.date}</td><td><StatusBadge>{row.status === 'active' ? 'Идэвхтэй' : 'Идэвхгүй'}</StatusBadge></td><td><button className="row-more" aria-label="Дэлгэрэнгүй" onClick={() => setNotice(`${row.name}: ${row.email}, ${row.phone}, ${row.orderCount} захиалга.`)}><MoreHorizontal size={17}/></button></td></tr>)}
        {section === 'inventory' && filteredInventory.map(row => <tr key={row.bookSlug}><td><b>{row.book?.title ?? row.bookSlug}</b></td><td>{row.book?.author ?? ""}</td><td>{row.book?.category ?? ""}</td><td><b>{row.book ? formatMnt(row.book.price) : "—"}</b></td><td><span className={row.quantity < 5 ? 'availability low-stock' : 'availability'}>{row.quantity} ширхэг</span></td><td><button className="table-link" aria-label="Нөөц хасах" onClick={() => updateData(current => ({ ...current, inventory: current.inventory.map(item => item.bookSlug === row.bookSlug ? { ...item, quantity: Math.max(0, item.quantity - 1) } : item) }))}>−</button><button className="table-link" aria-label="Нөөц нэмэх" onClick={() => updateData(current => ({ ...current, inventory: current.inventory.map(item => item.bookSlug === row.bookSlug ? { ...item, quantity: item.quantity + 1 } : item) }))}> + </button></td></tr>)}
        {section === 'audio' && filteredAudio.map(row => <tr key={row.id}><td><b>{row.title}</b></td><td>{row.author}</td><td>{row.category}</td><td>{row.durationMinutes} минут</td><td><StatusBadge>{AUDIO_STATUS_LABELS[row.status]}</StatusBadge></td><td><button className="table-link" onClick={() => updateData(current => ({ ...current, audioBooks: current.audioBooks.map(item => item.id === row.id ? { ...item, status: item.status === 'published' ? 'draft' : 'published' } : item) }))}>{row.status === 'published' ? 'Ноорог болгох' : 'Нийтлэх'}</button></td></tr>)}
      </tbody></table>{((section === 'payments' && filteredPayments.length === 0) || (section === 'customers' && filteredCustomers.length === 0) || (section === 'inventory' && filteredInventory.length === 0) || (section === 'audio' && filteredAudio.length === 0)) && <p className="table-empty">Хайлтад тохирох мэдээлэл олдсонгүй.</p>}</div>
      <div className="table-summary">Нийт {section === 'payments' ? filteredPayments.length : section === 'customers' ? filteredCustomers.length : section === 'audio' ? filteredAudio.length : filteredInventory.length} бичлэг <span>Firebase Realtime Database</span></div>
    </section>
  </main>
}

export function AdminSettings() {
  const { data, updateData, loading, storageWarning } = useMockData()
  const [saved, setSaved] = useState(false)
  async function saveSettings(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const success = await updateData(current => ({
      ...current,
      settings: {
        ...current.settings,
        storeName: String(form.get('storeName') || ''),
        contactEmail: String(form.get('contactEmail') || ''),
        phone: String(form.get('phone') || ''),
        address: String(form.get('address') || ''),
        deliveryFee: Number(form.get('deliveryFee') || 0),
        freeDeliveryThreshold: Number(form.get('freeDeliveryThreshold') || 0),
        paymentInstructions: String(form.get('paymentInstructions') || ''),
        notifyNewOrders: form.get('notifyNewOrders') === 'on',
        notifyPayments: form.get('notifyPayments') === 'on',
      },
    }))
    setSaved(success)
  }
  return <main className="admin-content"><AdminPageHeader title="Дэлгүүрийн тохиргоо" subtitle="Дэлгүүрийн үндсэн мэдээлэл болон захиалгын тохиргоог удирдана."/>
    {saved && <div className="admin-inline-notice"><Check size={16}/>Тохиргоо Firebase-д хадгалагдлаа.<button onClick={() => setSaved(false)}>Хаах</button></div>}
    <form key={JSON.stringify(data.settings)} className="admin-settings-grid" onSubmit={saveSettings}>
      <section className="admin-card admin-settings-card"><div className="settings-title"><span><Store size={18}/></span><div><h2>Дэлгүүрийн мэдээлэл</h2><p>Хэрэглэгчдэд харагдах үндсэн мэдээлэл.</p></div></div><label>Дэлгүүрийн нэр<input name="storeName" required defaultValue={data.settings.storeName}/></label><label>Холбоо барих имэйл<input name="contactEmail" type="email" required defaultValue={data.settings.contactEmail}/></label><label>Утасны дугаар<input name="phone" defaultValue={data.settings.phone}/></label><label>Байршил<input name="address" defaultValue={data.settings.address}/></label></section>
      <section className="admin-card admin-settings-card"><div className="settings-title"><span><Truck size={18}/></span><div><h2>Хүргэлт ба төлбөр</h2><p>Захиалгын төлбөр, хүргэлтийн нөхцөл.</p></div></div><label>Хүргэлтийн төлбөр<input name="deliveryFee" type="number" min="0" step="1" required defaultValue={data.settings.deliveryFee}/></label><label>Үнэгүй хүргэлтийн босго<input name="freeDeliveryThreshold" type="number" min="0" step="1" required defaultValue={data.settings.freeDeliveryThreshold}/></label><label>Төлбөрийн тайлбар<textarea name="paymentInstructions" defaultValue={data.settings.paymentInstructions} rows={3}/></label></section>
      <section className="admin-card admin-settings-card"><div className="settings-title"><span><Bell size={18}/></span><div><h2>Мэдэгдэл</h2><p>Админд харагдах үйл явдлын мэдэгдлүүд.</p></div></div><label className="settings-toggle"><span><b>Шинэ захиалга</b><small>Шинэ захиалга ирэхэд мэдэгдэх</small></span><input name="notifyNewOrders" type="checkbox" defaultChecked={data.settings.notifyNewOrders}/></label><label className="settings-toggle"><span><b>Төлбөр баталгаажих</b><small>Төлбөрийн төлөв өөрчлөгдөхөд мэдэгдэх</small></span><input name="notifyPayments" type="checkbox" defaultChecked={data.settings.notifyPayments}/></label></section>
      <section className="admin-card admin-settings-card"><div className="settings-title"><span><ShieldCheck size={18}/></span><div><h2>Өгөгдлийн сангийн төлөв</h2><p>Сайтын агуулга Firebase Realtime Database-д хадгалагдана.</p></div></div><div className="system-status"><i/>{loading ? 'Firebase-тай холбогдож байна' : storageWarning ? 'Firebase холболтын алдаа' : 'Firebase Realtime Database холбогдсон'}<small>Ном, захиалга, хэрэглэгч, аудио болон тохиргоо нэг эх үүсвэр ашиглана.</small></div><p className="settings-note">Өгөгдөл хадгалахад Firebase Realtime Database-ийн security rules зөвшөөрөл өгөх шаардлагатай.</p></section>
      <div className="admin-settings-actions"><button className="primary-btn"><Save size={16}/>Өөрчлөлтийг хадгалах</button></div>
    </form>
    <AdminUsersPanel/>
  </main>
}
