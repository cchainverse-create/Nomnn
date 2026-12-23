import { Suspense } from 'react'
import { StoreFooter, StoreHeader } from '@/components/shared'
import { Catalog } from '@/components/catalog'
export default function BooksPage(){return <main className="store-page"><StoreHeader/><section className="content-shell"><Suspense fallback={<div className="loading-space"/>}><Catalog/></Suspense></section><StoreFooter/></main>}
