'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { Check, ChevronDown, Search, SlidersHorizontal } from 'lucide-react'
import { BookTile, PageHeading } from './shared'
import { useMockData } from './mock-data-provider'

export function Catalog(){
  const { data, loading } = useMockData()
  const books = useMemo(() => data.books.filter(book => book.status === 'active'), [data.books])
  const params=useSearchParams()
  const [query,setQuery]=useState(params.get('q')||'')
  const [category,setCategory]=useState('')
  const [menuOpen,setMenuOpen]=useState(false)
  const filterRef=useRef<HTMLDivElement>(null)
  const triggerRef=useRef<HTMLButtonElement>(null)
  const categories=data.categories.filter(item=>item.active)
  const selectedCategory=categories.find(item=>item.id===category)?.name??'Бүх ангилал'
  const filtered=useMemo(()=>books.filter(b=>(!category||b.categoryIds.includes(category))&&`${b.title} ${b.author}`.toLowerCase().includes(query.toLowerCase())),[books,category,query])

  useEffect(()=>{
    if(!menuOpen)return
    const handlePointer=(event:PointerEvent)=>{if(!filterRef.current?.contains(event.target as Node))setMenuOpen(false)}
    const handleKey=(event:KeyboardEvent)=>{if(event.key==='Escape'){setMenuOpen(false);triggerRef.current?.focus()}}
    document.addEventListener('pointerdown',handlePointer)
    document.addEventListener('keydown',handleKey)
    return ()=>{document.removeEventListener('pointerdown',handlePointer);document.removeEventListener('keydown',handleKey)}
  },[menuOpen])

  return <><PageHeading eyebrow="NOM НОМЫН ДЭЛГҮҮР" title="Бүх номууд" description="Танд хэрэгтэй мэдлэг, урам зоригийг нэг дороос."/><div className="catalog-toolbar"><label className="catalog-search"><Search size={16}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Ном, зохиогч хайх..."/></label><div className={`catalog-filter ${menuOpen?'is-open':''}`} ref={filterRef}><button ref={triggerRef} type="button" className="catalog-filter-trigger" aria-haspopup="listbox" aria-expanded={menuOpen} aria-controls="book-category-options" onClick={()=>setMenuOpen(value=>!value)} onKeyDown={event=>{if(event.key==='ArrowDown'){event.preventDefault();setMenuOpen(true)}}}><span className="catalog-filter-icon"><SlidersHorizontal size={16}/></span><span className="catalog-filter-label"><small>АНГИЛАЛ</small><b>{selectedCategory}</b></span><ChevronDown className="catalog-filter-chevron" size={16}/></button>{menuOpen&&<div className="catalog-filter-menu" id="book-category-options" role="listbox" aria-label="Номын ангилал"><div className="catalog-filter-menu-title"><b>Ангилал сонгох</b><small>{filtered.length} ном</small></div><button type="button" role="option" aria-selected={!category} className={`catalog-filter-option ${!category?'selected':''}`} onClick={()=>{setCategory('');setMenuOpen(false);triggerRef.current?.focus()}}><span>Бүх ангилал</span><small>{books.length} ном</small>{!category&&<Check size={15}/>}</button>{categories.map(option=>{const count=books.filter(book=>book.categoryIds.includes(option.id)).length;const selected=category===option.id;return <button type="button" role="option" aria-selected={selected} className={`catalog-filter-option ${selected?'selected':''}`} key={option.id} onClick={()=>{setCategory(option.id);setMenuOpen(false);triggerRef.current?.focus()}}><span>{option.name}</span><small>{count} ном</small>{selected&&<Check size={15}/>}</button>})}</div>}</div></div><div className="catalog-grid">{filtered.map(book=><BookTile key={book.slug} book={book}/>)}</div>{filtered.length===0&&<p className="empty-results">{loading?'Ном ачаалж байна…':'Хайлтад тохирох ном олдсонгүй.'}</p>}</>
}
