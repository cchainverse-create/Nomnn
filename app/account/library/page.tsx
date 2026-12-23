'use client'
import Image from 'next/image'
import { Download } from 'lucide-react'
import { useMockData } from '@/components/mock-data-provider'
import { PageHeading } from '@/components/shared'
export default function Library(){const {data}=useMockData();const id=data.userAccount.customerId;const paid=new Set(data.payments.filter(p=>p.status==='paid').map(p=>p.orderId));const slugs=new Set(data.orders.filter(o=>o.customerId===id&&paid.has(o.id)).flatMap(o=>o.items.map(i=>i.bookSlug)));const list=data.audioBooks.filter(a=>a.status==='published'&&a.bookSlug&&slugs.has(a.bookSlug));return <><PageHeading eyebrow="ХУВИЙН БУЛАН" title="Дижитал номын сан" description="Худалдан авсан аудио контент."/><div className="library-list">{list.map(a=><article key={a.id}><Image src={a.cover} alt="" width={53} height={73}/><div><span>АУДИО НОМ · {a.durationMinutes} МИН</span><h2>{a.title}</h2><p>{a.author}</p></div><button className="library-download"><Download size={15}/>Нээх</button></article>)}{!list.length&&<p className="empty-results">Худалдан авсан аудио ном алга.</p>}</div></>}
