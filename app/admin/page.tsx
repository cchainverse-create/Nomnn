import AdminDashboard from '@/components/admin-dashboard'
import { requireAdminPage } from '@/components/admin-server-guard'

export default async function AdminPage() { await requireAdminPage(); return <AdminDashboard/> }
