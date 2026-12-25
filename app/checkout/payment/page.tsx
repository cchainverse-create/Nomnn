import { Suspense } from 'react'
import { OrderPayment } from '@/components/order-payment'
import { PageHeading, StoreFooter, StoreHeader } from '@/components/shared'

export default function CheckoutPaymentPage() {
  return <main className="store-page">
    <StoreHeader/>
    <section className="content-shell">
      <PageHeading eyebrow="ЗАХИАЛГА" title="Төлбөр төлөх" description="Банкны аппаараа QR кодыг уншуулж төлнө үү."/>
      <Suspense fallback={<p role="status">Захиалга ачаалж байна…</p>}><OrderPayment/></Suspense>
    </section>
    <StoreFooter/>
  </main>
}
