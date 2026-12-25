import { FirebaseAudioAdmin } from '@/components/firebase-audio-admin'
import { requireAdminPage } from '@/components/admin-server-guard'

export default async function AudioAdmin() { await requireAdminPage(); return <FirebaseAudioAdmin /> }
