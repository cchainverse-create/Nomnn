import { CloudinaryBookForm } from '@/components/cloudinary-book-form'
import { requireAdminPage } from '@/components/admin-server-guard'
export default async function NewBook() { await requireAdminPage(); return <CloudinaryBookForm/> }
