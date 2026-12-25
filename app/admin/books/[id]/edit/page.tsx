import { CloudinaryBookForm } from '@/components/cloudinary-book-form'
import { requireAdminPage } from '@/components/admin-server-guard'
export default async function EditBook() { await requireAdminPage(); return <CloudinaryBookForm editing/> }
