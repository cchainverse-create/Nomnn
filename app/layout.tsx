import type { Metadata } from 'next'
import './globals.css'
import './refinements.css'
import { MockDataProvider } from '@/components/mock-data-provider'
import { FirebaseAuthProvider } from '@/components/firebase-auth-provider'

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL

export const metadata: Metadata = {
  ...(siteUrl ? { metadataBase: new URL(siteUrl) } : {}),
  title: 'NOM — Мэдлэг таны гарт',
  description: 'NOM онлайн номын дэлгүүр',
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="mn"><body><FirebaseAuthProvider><MockDataProvider>{children}</MockDataProvider></FirebaseAuthProvider></body></html>
}
