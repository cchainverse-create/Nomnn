import { AdminWorkspace } from '@/components/admin-workspace'
import { requireAdminPage } from '@/components/admin-server-guard'
export default async function Payments() { await requireAdminPage(); return <AdminWorkspace section="payments"/> }
