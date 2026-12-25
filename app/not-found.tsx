import Link from 'next/link'
import { StoreFooter, StoreHeader } from '@/components/shared'

export default function NotFound() {
  return <main className="store-page">
    <StoreHeader/>
    <section className="content-shell"><div className="empty-cart">
      <h1>Хуудас олдсонгүй</h1>
      <p>Хаяг буруу эсвэл хуудас устсан байна.</p>
      <Link className="primary-btn" href="/books">Ном үзэх</Link>
    </div></section>
    <StoreFooter/>
  </main>
}
