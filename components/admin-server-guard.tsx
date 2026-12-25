import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { requireAdminSession } from '@/lib/firebase-admin'

export async function requireAdminPage(): Promise<void> {
  const token = cookies().get('nom_admin_session')?.value
  if (!token) redirect('/admin/login')
  try {
    await requireAdminSession(token)
  } catch {
    redirect('/admin/login')
  }
}
