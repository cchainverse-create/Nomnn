'use client'

import { BookOpen, ShoppingCart, CircleDollarSign, UsersRound, ArrowRight, Headphones, Download } from 'lucide-react'
import { Area, AreaChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import Link from 'next/link'
import { AdminPageHeader } from '@/components/admin'
import { useMockData } from '@/components/mock-data-provider'
import { formatMnt, getDashboardMetrics, getOrderRows, ORDER_STATUS_LABELS } from '@/lib/mock-data'
import { StatusBadge } from '@/components/shared'

export default function AdminDashboard() {
  const { data } = useMockData()
  const metrics = getDashboardMetrics(data)
  const recentOrders = getOrderRows(data).slice(0, 3)
  function exportSales() {
    const rows = [['Өдөр', 'Борлуулалт (₮)'], ...metrics.sales.map(row => [row.day, String(row.value)])]
    const content = '\uFEFF' + rows.map(row => row.map(value => `"${value.replaceAll('"', '""')}"`).join(',')).join('\r\n')
    const url = URL.createObjectURL(new Blob([content], { type: 'text/csv;charset=utf-8' }))
    const link = document.createElement('a')
    link.href = url
    link.download = 'nom-borluulalt-7-honog.csv'
    link.click()
    URL.revokeObjectURL(url)
  }
  return <main className="admin-content">
    <AdminPageHeader title="Ерөнхий самбар" subtitle="Firebase Realtime Database дахь дэлгүүрийн мэдээллийн тойм." />
    <section className="kpi-grid">
      <Kpi icon={<BookOpen />} tone="blue" label="Нийт ном" value={String(metrics.bookCount)} note="Идэвхтэй каталог" />
      <Kpi icon={<ShoppingCart />} tone="green" label="Нийт захиалга" value={String(metrics.orderCount)} note="Бүртгэгдсэн захиалга" />
      <Kpi icon={<CircleDollarSign />} tone="purple" label="Төлөгдсөн орлого" value={formatMnt(metrics.revenue)} note="Төлөгдсөн гүйлгээний нийлбэр" />
      <Kpi icon={<UsersRound />} tone="orange" label="Хэрэглэгч" value={String(data.customers.length)} note="Нийт бүртгэлтэй" />
    </section>
    <nav className="admin-quick-actions" aria-label="Шуурхай үйлдлүүд">
      <Link href="/admin/books/new"><BookOpen size={17}/><span><b>Ном нэмэх</b><small>Каталогт шинэ ном оруулах</small></span><ArrowRight size={15}/></Link>
      <Link href="/admin/orders"><ShoppingCart size={17}/><span><b>Захиалга шалгах</b><small>Захиалгын төлөв шинэчлэх</small></span><ArrowRight size={15}/></Link>
      <Link href="/admin/audio"><Headphones size={17}/><span><b>Аудио ном нэмэх</b><small>Номын аудио хувилбар оруулах</small></span><ArrowRight size={15}/></Link>
    </nav>
    <section className="admin-dash-grid">
      <article className="admin-card sales-card"><div className="admin-card-heading"><h2>Сүүлийн 7 хоногийн борлуулалт</h2><button className="admin-export" onClick={exportSales}><Download size={14}/>CSV тайлан</button></div><div className="chart-box"><ResponsiveContainer width="100%" height="100%"><AreaChart data={metrics.sales} margin={{ top: 10, right: 12, bottom: 0, left: 0 }}><defs><linearGradient id="salesFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#2673f5" stopOpacity={.26}/><stop offset="100%" stopColor="#2673f5" stopOpacity={0}/></linearGradient></defs><CartesianGrid stroke="#e9eef8" vertical={false}/><XAxis dataKey="day" tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: '#526582' }}/><YAxis width={72} domain={[0, (max: number) => max || 100000]} tickFormatter={value => value < 1000 ? `${Math.round(value)}₮` : value >= 1000000 ? `${(value / 1000000).toFixed(1)} сая` : `${Math.round(value / 1000)} мянга`} tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: '#526582' }}/><Tooltip formatter={value => [formatMnt(Number(value)), 'Төлөгдсөн борлуулалт']}/><Area isAnimationActive={false} type="monotone" dataKey="value" stroke="#2673f5" strokeWidth={3} fill="url(#salesFill)"/></AreaChart></ResponsiveContainer></div></article>
      <article className="admin-card recent-card"><div className="admin-card-heading"><h2>Шинэ захиалга</h2><Link href="/admin/orders">Бүгдийг харах <ArrowRight size={13}/></Link></div>{recentOrders.map(order => <div className="recent-order" key={order.id}><div><b>{order.id}</b><small>{order.date}</small></div><StatusBadge>{ORDER_STATUS_LABELS[order.status]}</StatusBadge></div>)}{recentOrders.length === 0 && <p className="table-empty">Захиалга алга.</p>}</article>
      <article className="admin-card category-card"><h2>Номын ангилал</h2>{metrics.categories.length ? <div className="category-chart"><ResponsiveContainer width="52%" height="100%"><PieChart><Pie isAnimationActive={false} data={metrics.categories} dataKey="value" innerRadius="57%" outerRadius="93%" paddingAngle={metrics.categories.length > 1 ? 1 : 0}>{metrics.categories.map(category => <Cell key={category.name} fill={category.color}/>)}</Pie><Tooltip formatter={value => [`${value}%`, 'Эзлэх хувь']}/></PieChart></ResponsiveContainer><ul>{metrics.categories.map(category => <li key={category.name}><i style={{ background: category.color }}/>{category.name}<b>{category.value}%</b></li>)}</ul></div> : <p className="table-empty">Идэвхтэй ном алга.</p>}</article>
      <article className="admin-audio"><div><span>СОНСОХ СУРАЛЦ</span><h2>Аудио ном</h2><p>Ямар ч үед, хаана ч<br/>сонсох боломжтой.</p><Link href="/admin/audio" className="primary-btn">Удирдах <ArrowRight size={14}/></Link></div><Headphones size={104} strokeWidth={1.15}/></article>
    </section>
  </main>
}

function Kpi({ icon, tone, label, value, note }: { icon: React.ReactNode; tone: string; label: string; value: string; note: string }) {
  return <article className="kpi-card"><span className={`kpi-icon ${tone}`}>{icon}</span><div><small>{label}</small><b>{value}</b><em>{note}</em></div></article>
}
