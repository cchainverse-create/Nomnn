import { emptyStoreData, type MockData } from '@/lib/mock-data'
export { toPublicCatalog } from '@/lib/mock-data'

export function getEmptyStoreData(): MockData {
  return structuredClone(emptyStoreData)
}
