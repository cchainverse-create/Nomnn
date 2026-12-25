import { AdminWorkspace } from '@/components/admin-workspace'
import { requireAdminPage } from '@/components/admin-server-guard'
export default async function Customers() { await requireAdminPage(); return <AdminWorkspace section="customers"/> }
