import { emptyStoreData, type MockData } from '@/lib/mock-data'

export function toPublicCatalog(data: MockData): MockData {
  const publicBooks = data.books.filter(book => book.status === 'active')
  const publicBookSlugs = new Set(publicBooks.map(book => book.slug))
  const publicAudioBooks = data.audioBooks.filter(audio => audio.status === 'published')
  const usedAuthorIds = new Set([...publicBooks.flatMap(book => book.authorIds), ...publicAudioBooks.flatMap(audio => audio.authorIds)])
  const usedCategoryIds = new Set([...publicBooks.flatMap(book => book.categoryIds), ...publicAudioBooks.flatMap(audio => audio.categoryIds)])
  return {
    ...emptyStoreData,
    revision: data.revision,
    updatedAt: data.updatedAt,
    writerId: data.writerId,
    categories: data.categories.filter(category => category.active || usedCategoryIds.has(category.id)),
    authors: data.authors.filter(author => author.active || usedAuthorIds.has(author.id)),
    books: publicBooks,
    audioBooks: publicAudioBooks,
    inventory: data.inventory.filter(item => publicBookSlugs.has(item.bookSlug)),
    settings: {
      ...emptyStoreData.settings,
      storeName: data.settings.storeName,
      contactEmail: data.settings.contactEmail,
      phone: data.settings.phone,
      address: data.settings.address,
      deliveryFee: data.settings.deliveryFee,
      freeDeliveryThreshold: data.settings.freeDeliveryThreshold,
      currency: data.settings.currency,
      paymentInstructions: data.settings.paymentInstructions,
      bankName: data.settings.bankName,
      bankAccountName: data.settings.bankAccountName,
      bankAccountNumber: data.settings.bankAccountNumber,
    },
  }
}

export function getEmptyStoreData(): MockData {
  return structuredClone(emptyStoreData)
}
