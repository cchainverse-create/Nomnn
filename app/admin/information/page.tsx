import { InformationManager } from '@/components/information-manager'
import { requireAdminPage } from '@/components/admin-server-guard'

export default async function InformationPage() { await requireAdminPage(); return <InformationManager/> }
