import { AdminSettings } from '@/components/admin-workspace'
import { requireAdminPage } from '@/components/admin-server-guard'
export default async function SettingsPage() { await requireAdminPage(); return <AdminSettings/> }
