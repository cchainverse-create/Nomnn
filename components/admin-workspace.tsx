'use client'

import { useEffect, useMemo, useState, type FormEvent } from 'react'
import Image from 'next/image'
import { ChevronDown, Search, SlidersHorizontal, Download, MoreHorizontal, Music2, UsersRound, CreditCard, Check, Save, Bell, Store, Truck, ShieldCheck, QrCode, ImagePlus } from 'lucide-react'
import { AdminPageHeader } from './admin'
import { useMockData } from './mock-data-provider'
import { AUDIO_STATUS_LABELS, confirmMockPayment, formatMnt, getAudioRows, getAudioSummary, getCustomerRows, getCustomersSummary, getPaymentLabel, getPaymentRows, getPaymentsSummary, PAYMENT_STATUS_LABELS, rejectMockPayment } from '@/lib/mock-data'
import { StatusBadge } from './shared'
import { AdminUsersPanel } from './admin-users-panel'
import { useFirebaseAuth } from './firebase-auth-provider'
import { uploadCloudinaryFile } from '@/lib/cloudinary-upload'

type Section = 'payments' | 'customers' | 'audio'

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
  const audioBooks = getAudioRows(data)
  const paymentSummary = getPaymentsSummary(data)
  const customerSummary = getCustomersSummary(data)
  const audioSummary = getAudioSummary(data)
  const config = {
    payments: { title: 'Төлбөрийн удирдлага', subtitle: 'Банкны шилжүүлэг болон захиалгын төлбөрийг нэг дор хянана.', icon: CreditCard },
    customers: { title: 'Хэрэглэгчид', subtitle: 'Харилцагчдын бүртгэл, худалдан авалтын мэдээлэл.', icon: UsersRound },
    audio: { title: 'Аудио ном', subtitle: 'Аудио номын каталог, нийтлэлийн төлөвийг удирдана.', icon: Music2 },
  }[section]
  const needle = query.trim().toLocaleLowerCase()
  const filteredPayments = useMemo(() => payments.filter(row => `${row.orderId} ${row.customer?.name ?? ''}`.toLocaleLowerCase().includes(needle) && (filter === 'all' || row.status === filter)), [payments, needle, filter])
  const filteredCustomers = useMemo(() => customers.filter(row => `${row.name} ${row.email} ${row.phone}`.toLocaleLowerCase().includes(needle)), [customers, needle])
  const filteredAudio = useMemo(() => audioBooks.filter(row => `${row.title} ${row.author}`.toLocaleLowerCase().includes(needle)), [audioBooks, needle])

  const exportRows = () => {
    if (section === 'payments') downloadCsv('nom-tulbur.csv', [['Захиалгын дугаар', 'Хэрэглэгч', 'Дүн', 'Төлөв', 'Огноо'], ...filteredPayments.map(row => [row.orderId, row.customer?.name ?? '', formatMnt(row.amount), PAYMENT_STATUS_LABELS[row.status], row.date])])
    else if (section === 'customers') downloadCsv('nom-hereglegch.csv', [['Нэр', 'Имэйл', 'Утас', 'Захиалга', 'Нийт төлсөн'], ...filteredCustomers.map(row => [row.name, row.email, row.phone, String(row.orderCount), formatMnt(row.spent)])])
    else downloadCsv('nom-audio.csv', [['Ном', 'Зохиогч', 'Үргэлжлэх минут', 'Төлөв'], ...filteredAudio.map(row => [row.title, row.author, String(row.durationMinutes), AUDIO_STATUS_LABELS[row.status]])])
  }

  async function approvePayment(paymentId: string, orderId: string) {
    const saved = await updateData(current => confirmMockPayment(current, paymentId))
    if (saved) setNotice(`${orderId} төлбөр баталгаажлаа.`)
  }

  async function rejectPayment(paymentId: string, orderId: string) {
    if (!window.confirm(`${orderId} захиалгын төлбөрийг буцааж, захиалгыг цуцлах уу?`)) return
    const saved = await updateData(current => rejectMockPayment(current, paymentId, 'Админ шалгаад буцаасан.'))
    if (saved) setNotice(`${orderId} төлбөрийг шалгаад буцаалаа.`)
  }

  async function toggleCustomer(customerId: string, active: boolean) {
    const saved = await updateData(current => ({
      ...current,
      customers: current.customers.map(item => item.id === customerId ? { ...item, status: active ? 'archived' : 'active' } : item),
    }))
    if (saved) setNotice(active ? 'Хэрэглэгчийн бүртгэлийг идэвхгүй болголоо.' : 'Хэрэглэгчийн бүртгэлийг идэвхжүүллээ.')
  }

  return <main className="admin-content"><AdminPageHeader title={config.title} subtitle={config.subtitle}/>
    <section className="admin-workspace-stats">
      <article><span className="admin-workspace-icon blue"><config.icon size={19}/></span><div><small>{section === 'payments' ? 'Нийт гүйлгээ' : section === 'customers' ? 'Нийт хэрэглэгч' : 'Нийт аудио ном'}</small><b>{section === 'payments' ? paymentSummary.total : section === 'customers' ? customerSummary.total : audioSummary.total}</b><em>Firebase өгөгдөл</em></div></article>
      <article><span className="admin-workspace-icon green"><Check size={19}/></span><div><small>{section === 'payments' ? 'Төлөгдсөн' : section === 'customers' ? 'Идэвхтэй' : 'Нийтлэгдсэн'}</small><b>{section === 'payments' ? paymentSummary.paid : section === 'customers' ? customerSummary.active : audioSummary.published}</b><em>Жагсаалтаас тооцов</em></div></article>
      <article><span className="admin-workspace-icon amber"><SlidersHorizontal size={19}/></span><div><small>{section === 'payments' ? 'Хүлээгдэж/амжилтгүй' : section === 'customers' ? 'Идэвхгүй' : 'Ноорог'}</small><b>{section === 'payments' ? paymentSummary.pendingOrFailed : section === 'customers' ? customerSummary.archived : audioSummary.draft}</b><em>Жагсаалтаас тооцов</em></div></article>
    </section>
    {notice && <div className="admin-inline-notice"><Check size={16}/>{notice}<button onClick={() => setNotice('')}>Хаах</button></div>}
    <section className="admin-card management-card admin-workspace-table"><div className="admin-workspace-heading"><div><h2>{section === 'payments' ? 'Төлбөрийн жагсаалт' : section === 'customers' ? 'Хэрэглэгчийн жагсаалт' : 'Аудио номын каталог'}</h2><p>Firebase Realtime Database-аас хайж, шүүнэ үү.</p></div><button className="admin-export" onClick={exportRows}><Download size={15}/>CSV татах</button></div>
      <div className="table-toolbar"><label className="admin-search"><Search size={16}/><input value={query} onChange={event => setQuery(event.target.value)} placeholder={section === 'customers' ? 'Нэр, имэйлээр хайх…' : 'Жагсаалтаас хайх…'}/></label>{section === 'payments' && <label className="admin-filter"><select value={filter} onChange={event => setFilter(event.target.value)}><option value="all">Бүгд</option><option value="paid">Төлөгдсөн</option><option value="pending">Төлөгдөөгүй</option><option value="failed">Амжилтгүй</option><option value="rejected">Буцаасан</option></select><ChevronDown size={15}/></label>}</div>
      <div className="data-table-wrap"><table className="data-table"><thead><tr>{section === 'payments' ? <><th>Захиалгын дугаар</th><th>Хэрэглэгч</th><th>Дүн</th><th>Гүйлгээний лавлах</th><th>Төлбөрийн төлөв</th><th>Огноо</th><th>Үйлдэл</th></> : section === 'customers' ? <><th>Хэрэглэгч</th><th>Холбоо барих</th><th>Захиалга</th><th>Нийт төлсөн</th><th>Бүртгүүлсэн</th><th>Төлөв</th><th>Үйлдэл</th></> : <><th>Аудио ном</th><th>Зохиогч</th><th>Ангилал</th><th>Үргэлжлэх хугацаа</th><th>Төлөв</th><th>Үйлдэл</th></>}</tr></thead><tbody>
        {section === 'payments' && filteredPayments.map(row => <tr key={row.id}><td><b>{row.orderId}</b></td><td>{row.customer?.name ?? 'Тодорхойгүй хэрэглэгч'}</td><td><b>{formatMnt(row.amount)}</b></td><td>{row.receiptReference || '—'}</td><td><StatusBadge>{getPaymentLabel(row)}</StatusBadge></td><td>{row.date}</td><td>{row.status === 'pending' ? <><button className="table-link" onClick={() => void approvePayment(row.id, row.orderId)}>Батлах</button><button className="table-link" onClick={() => void rejectPayment(row.id, row.orderId)}>Буцаах</button></> : <span>—</span>}</td></tr>)}
        {section === 'customers' && filteredCustomers.map(row => <tr key={row.id}><td><b>{row.name}</b></td><td>{row.email}<br/>{row.phone}</td><td>{row.orderCount}</td><td><b>{formatMnt(row.spent)}</b></td><td>{row.date}</td><td><StatusBadge>{row.status === 'active' ? 'Идэвхтэй' : 'Идэвхгүй'}</StatusBadge></td><td><button className="table-link" onClick={() => void toggleCustomer(row.id, row.status === 'active')}>{row.status === 'active' ? 'Идэвхгүй болгох' : 'Идэвхжүүлэх'}</button></td></tr>)}
        {section === 'audio' && filteredAudio.map(row => <tr key={row.id}><td><b>{row.title}</b></td><td>{row.author}</td><td>{row.category}</td><td>{row.durationMinutes} минут</td><td><StatusBadge>{AUDIO_STATUS_LABELS[row.status]}</StatusBadge></td><td><button className="table-link" onClick={() => updateData(current => ({ ...current, audioBooks: current.audioBooks.map(item => item.id === row.id ? { ...item, status: item.status === 'published' ? 'draft' : 'published' } : item) }))}>{row.status === 'published' ? 'Ноорог болгох' : 'Нийтлэх'}</button></td></tr>)}
      </tbody></table>{((section === 'payments' && filteredPayments.length === 0) || (section === 'customers' && filteredCustomers.length === 0) || (section === 'audio' && filteredAudio.length === 0)) && <p className="table-empty">Хайлтад тохирох мэдээлэл олдсонгүй.</p>}</div>
      <div className="table-summary">Нийт {section === 'payments' ? filteredPayments.length : section === 'customers' ? filteredCustomers.length : filteredAudio.length} бичлэг <span>Firebase Realtime Database</span></div>
    </section>
  </main>
}

export function AdminSettings() {
  const { data, updateData, loading, storageWarning } = useMockData()
  const { user } = useFirebaseAuth()
  const [saved, setSaved] = useState(false)
  const [qr, setQr] = useState<{ file: File; preview: string } | null>(null)
  const [removeQr, setRemoveQr] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  useEffect(() => () => { if (qr) URL.revokeObjectURL(qr.preview) }, [qr])
  const [storageStatus, setStorageStatus] = useState('')
  const [checkingStorage, setCheckingStorage] = useState(false)
  async function checkFirebaseStorage() {
    if (!user) return
    setCheckingStorage(true)
    setStorageStatus('Firebase Storage шалгаж байна…')
    try {
      const token = await user.getIdToken()
      const response = await fetch('/api/admin/storage', { headers: { Authorization: `Bearer ${token}` }, cache: 'no-store' })
      const result = await response.json() as { connected?: boolean; bucket?: string; error?: string }
      if (!response.ok || !result.connected) throw new Error(result.error ?? 'Firebase Storage холболт амжилтгүй.')
      setStorageStatus(`Firebase Storage холбогдсон: ${result.bucket}`)
    } catch (error) {
      setStorageStatus(error instanceof Error ? error.message : 'Firebase Storage холболт амжилтгүй.')
    } finally {
      setCheckingStorage(false)
    }
  }
  async function saveSettings(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    setSaved(false)
    setError('')
    setSaving(true)
    let paymentQrImage = removeQr ? '' : data.settings.paymentQrImage
    try {
      if (qr) paymentQrImage = (await uploadCloudinaryFile(qr.file, 'payment-qr')).url
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : 'QR зургийг байршуулж чадсангүй.')
      setSaving(false)
      return
    }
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
        bankName: String(form.get('bankName') || '').trim(),
        bankAccountName: String(form.get('bankAccountName') || '').trim(),
        bankAccountNumber: String(form.get('bankAccountNumber') || '').trim(),
        paymentQrImage,
        notifyNewOrders: form.get('notifyNewOrders') === 'on',
        notifyPayments: form.get('notifyPayments') === 'on',
      },
    }))
    setSaved(success)
    setSaving(false)
    if (success) {
      setQr(null)
      setRemoveQr(false)
    }
  }
  return <main className="admin-content"><AdminPageHeader title="Дэлгүүрийн тохиргоо" subtitle="Дэлгүүрийн үндсэн мэдээлэл болон захиалгын тохиргоог удирдана."/>
    {saved && <div className="admin-inline-notice"><Check size={16}/>Тохиргоо хадгалагдлаа.<button onClick={() => setSaved(false)}>Хаах</button></div>}
    <form key={JSON.stringify(data.settings)} className="admin-settings-grid" onSubmit={saveSettings}>
      <section className="admin-card admin-settings-card"><div className="settings-title"><span><Store size={18}/></span><div><h2>Дэлгүүрийн мэдээлэл</h2><p>Хэрэглэгчдэд харагдах үндсэн мэдээлэл.</p></div></div><label>Дэлгүүрийн нэр<input name="storeName" required defaultValue={data.settings.storeName}/></label><label>Холбоо барих имэйл<input name="contactEmail" type="email" required defaultValue={data.settings.contactEmail}/></label><label>Утасны дугаар<input name="phone" defaultValue={data.settings.phone}/></label><label>Байршил<input name="address" defaultValue={data.settings.address}/></label></section>
      <section className="admin-card admin-settings-card"><div className="settings-title"><span><Truck size={18}/></span><div><h2>Хүргэлт</h2><p>Хүргэлтийн төлбөр, нөхцөл.</p></div></div><label>Хүргэлтийн төлбөр<input name="deliveryFee" type="number" min="0" step="1" required defaultValue={data.settings.deliveryFee}/></label><label>Үнэгүй хүргэлтийн босго<input name="freeDeliveryThreshold" type="number" min="0" step="1" required defaultValue={data.settings.freeDeliveryThreshold}/></label><p className="settings-note">Үнэгүй хүргэлт санал болгохгүй бол босгыг 0 гэж үлдээнэ.</p></section>
      <section className="admin-card admin-settings-card"><div className="settings-title"><span><QrCode size={18}/></span><div><h2>Төлбөр хүлээн авах</h2><p>Захиалагчид төлбөрийн хуудсанд харагдана.</p></div></div>
        <div className="qr-setting">
          <div className="pay-qr">{qr || (data.settings.paymentQrImage && !removeQr) ? <Image src={qr?.preview ?? data.settings.paymentQrImage} alt="Төлбөрийн QR код" width={130} height={130} unoptimized/> : <div><QrCode size={34}/><small>QR алга</small></div>}</div>
          <div><p className="settings-note">Банкны апп эсвэл QPay-аас авсан өөрийн QR кодын зургийг оруулна.</p>
            <label className="upload-control"><ImagePlus size={15}/>QR зураг сонгох<input type="file" accept="image/jpeg,image/png,image/webp" onChange={event => { const file = event.target.files?.[0]; if (file) { setQr({ file, preview: URL.createObjectURL(file) }); setRemoveQr(false) } }}/></label>
            {(qr || (data.settings.paymentQrImage && !removeQr)) && <button type="button" className="table-link" onClick={() => { setQr(null); setRemoveQr(true) }}>QR зургийг хасах</button>}
          </div>
        </div>
        <label>Банкны нэр<input name="bankName" maxLength={100} defaultValue={data.settings.bankName}/></label><label>Дансны дугаар<input name="bankAccountNumber" maxLength={50} defaultValue={data.settings.bankAccountNumber}/></label><label>Данс эзэмшигч<input name="bankAccountName" maxLength={120} defaultValue={data.settings.bankAccountName}/></label><label>Нэмэлт тайлбар<textarea name="paymentInstructions" maxLength={1000} defaultValue={data.settings.paymentInstructions} rows={2}/></label></section>
      <section className="admin-card admin-settings-card"><div className="settings-title"><span><Bell size={18}/></span><div><h2>Мэдэгдэл</h2><p>Админд харагдах үйл явдлын мэдэгдлүүд.</p></div></div><label className="settings-toggle"><span><b>Шинэ захиалга</b><small>Шинэ захиалга ирэхэд мэдэгдэх</small></span><input name="notifyNewOrders" type="checkbox" defaultChecked={data.settings.notifyNewOrders}/></label><label className="settings-toggle"><span><b>Төлбөрийн мэдэгдэл</b><small>Захиалагч төлбөрөө төлсөн гэж мэдэгдэхэд</small></span><input name="notifyPayments" type="checkbox" defaultChecked={data.settings.notifyPayments}/></label></section>
      <section className="admin-card admin-settings-card"><div className="settings-title"><span><ShieldCheck size={18}/></span><div><h2>Өгөгдлийн сангийн төлөв</h2><p>Сайтын агуулга Firebase Realtime Database-д хадгалагдана.</p></div></div><div className="system-status"><i/>{loading ? 'Firebase-тай холбогдож байна' : storageWarning ? 'Firebase холболтын алдаа' : 'Firebase Realtime Database холбогдсон'}<small>Ном, захиалга, хэрэглэгч, аудио болон тохиргоо нэг эх үүсвэр ашиглана.</small></div><p><button type="button" className="admin-export" onClick={() => void checkFirebaseStorage()} disabled={checkingStorage}>{checkingStorage ? 'Шалгаж байна…' : 'Firebase Storage шалгах'}</button></p>{storageStatus && <p role="status" className="settings-note">{storageStatus}</p>}<p className="settings-note">Зураг, аудио файл Cloudinary-д хадгалагдана. Firebase Storage заавал шаардлагагүй.</p></section>
      {error && <p role="alert" className="form-error">{error}</p>}
      <div className="admin-settings-actions"><button className="primary-btn" disabled={saving}><Save size={16}/>{saving ? 'Хадгалж байна…' : 'Өөрчлөлтийг хадгалах'}</button></div>
    </form>
    <AdminUsersPanel/>
  </main>
}
