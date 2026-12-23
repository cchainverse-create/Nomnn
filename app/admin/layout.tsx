import { AdminAccessGuard } from '@/components/admin-access'

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <AdminAccessGuard>{children}</AdminAccessGuard>
}
