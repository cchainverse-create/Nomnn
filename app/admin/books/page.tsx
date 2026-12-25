import { BookManagement } from '@/components/admin-tables'
import { requireAdminPage } from '@/components/admin-server-guard'
export default async function AdminBooks() { await requireAdminPage(); return <BookManagement/> }
