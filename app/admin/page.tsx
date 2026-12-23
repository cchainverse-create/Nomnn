'use client'

import { BookOpen, ShoppingCart, CircleDollarSign, UsersRound, ArrowRight, Headphones } from 'lucide-react'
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
  return <main className="admin-content">
    <AdminPageHeader title="Ерөнхий самбар" subtitle="Firebase Realtime Database дахь дэлгүүрийн мэдээллийн тойм." />
    <section className="kpi-grid">
      <Kpi icon={<BookOpen />} tone="blue" label="Нийт ном" value={String(metrics.bookCount)} note="Идэвхтэй каталог" />
      <Kpi icon={<ShoppingCart />} tone="green" label="Нийт захиалга" value={String(metrics.orderCount)} note="Бүртгэгдсэн захиалга" />
      <Kpi icon={<CircleDollarSign />} tone="purple" label="Төлөгдсөн орлого" value={formatMnt(metrics.revenue)} note="Төлөгдсөн гүйлгээний нийлбэр" />
      <Kpi icon={<UsersRound />} tone="orange" label="Хэрэглэгч" value={String(data.customers.length)} note="Нийт бүртгэлтэй" />
    </section>
    <section className="admin-dash-grid">
      <article className="admin-card sales-card"><h2>Сүүлийн 7 хоногийн борлуулалт</h2><div className="chart-box"><ResponsiveContainer width="100%" height="100%"><AreaChart data={metrics.sales} margin={{ top: 10, right: 12, bottom: 0, left: -15 }}><defs><linearGradient id="salesFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#2673f5" stopOpacity={.26}/><stop offset="100%" stopColor="#2673f5" stopOpacity={0}/></linearGradient></defs><CartesianGrid stroke="#e9eef8" vertical={false}/><XAxis dataKey="day" tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: '#526582' }}/><YAxis tickFormatter={value => value === 0 ? '0₮' : value >= 1000000 ? `${(value / 1000000).toFixed(1)} сая` : `${Math.round(value / 1000)} мянга`} tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: '#526582' }}/><Tooltip formatter={value => [formatMnt(Number(value)), 'Төлөгдсөн борлуулалт']}/><Area type="monotone" dataKey="value" stroke="#2673f5" strokeWidth={3} fill="url(#salesFill)"/></AreaChart></ResponsiveContainer></div></article>
      <article className="admin-card recent-card"><div className="admin-card-heading"><h2>Шинэ захиалга</h2><Link href="/admin/orders">Бүгдийг харах <ArrowRight size={13}/></Link></div>{recentOrders.map(order => <div className="recent-order" key={order.id}><div><b>{order.id}</b><small>{order.date}</small></div><StatusBadge>{ORDER_STATUS_LABELS[order.status]}</StatusBadge></div>)}{recentOrders.length === 0 && <p className="table-empty">Захиалга алга.</p>}</article>
      <article className="admin-card category-card"><h2>Номын ангилал</h2>{metrics.categories.length ? <div className="category-chart"><ResponsiveContainer width="52%" height="100%"><PieChart><Pie data={metrics.categories} dataKey="value" innerRadius="57%" outerRadius="93%" paddingAngle={1}>{metrics.categories.map(category => <Cell key={category.name} fill={category.color}/>)}</Pie><Tooltip formatter={value => [`${value}%`, 'Эзлэх хувь']}/></PieChart></ResponsiveContainer><ul>{metrics.categories.map(category => <li key={category.name}><i style={{ background: category.color }}/>{category.name}<b>{category.value}%</b></li>)}</ul></div> : <p className="table-empty">Идэвхтэй ном алга.</p>}</article>
      <article className="admin-audio"><div><span>СОНСОХ СУРАЛЦ</span><h2>Аудио ном</h2><p>Ямар ч үед, хаана ч<br/>сонсох боломжтой.</p><Link href="/admin/audio" className="primary-btn">Удирдах <ArrowRight size={14}/></Link></div><Headphones size={104} strokeWidth={1.15}/></article>
    </section>
  </main>
}

function Kpi({ icon, tone, label, value, note }: { icon: React.ReactNode; tone: string; label: string; value: string; note: string }) {
  return <article className="kpi-card"><span className={`kpi-icon ${tone}`}>{icon}</span><div><small>{label}</small><b>{value}</b><em>{note}</em></div></article>
}
