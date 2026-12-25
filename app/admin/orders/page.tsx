import { OrderManagement } from '@/components/admin-tables'
import { requireAdminPage } from '@/components/admin-server-guard'
export default async function AdminOrders() { await requireAdminPage(); return <OrderManagement/> }
