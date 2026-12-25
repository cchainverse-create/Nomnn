'use client'

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return <main className="store-page"><section className="content-shell"><div className="empty-cart" role="alert">
    <h1>Алдаа гарлаа</h1>
    <p>Хуудсыг харуулж чадсангүй. Дахин оролдоно уу.</p>
    <button type="button" className="primary-btn" onClick={reset}>Дахин оролдох</button>
  </div></section></main>
}
