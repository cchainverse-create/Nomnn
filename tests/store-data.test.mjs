import assert from 'node:assert/strict'
import test from 'node:test'
import storeModule from '../scripts/load-store-data.mjs'

const {
  emptyStoreData,
  finalizeStoreUpdate,
  getAudioSummary,
  getDashboardMetrics,
  getInventorySummary,
  getPaymentsSummary,
  parseStoredStoreData,
} = storeModule

test('new store data has no seeded catalog or transactions', () => {
  assert.deepEqual(emptyStoreData.books, [])
  assert.deepEqual(emptyStoreData.authors, [])
  assert.deepEqual(emptyStoreData.orders, [])
  assert.deepEqual(emptyStoreData.customers, [])
  assert.deepEqual(emptyStoreData.audioBooks, [])
  assert.deepEqual(emptyStoreData.inventory, [])

  const dashboard = getDashboardMetrics(emptyStoreData)
  assert.equal(dashboard.bookCount, 0)
  assert.equal(dashboard.orderCount, 0)
  assert.equal(dashboard.revenue, 0)
  assert.deepEqual(dashboard.categories, [])
  assert.deepEqual(getPaymentsSummary(emptyStoreData), { total: 0, paid: 0, pending: 0, failed: 0, rejected: 0, pendingOrFailed: 0 })
  assert.deepEqual(getAudioSummary(emptyStoreData), { total: 0, published: 0, draft: 0 })
  assert.deepEqual(getInventorySummary(emptyStoreData), { bookCount: 0, units: 0, lowStock: 0 })
})

test('Firebase store data parser accepts valid records and preserves Cloudinary URLs', () => {
  const uploadedUrl = 'https://res.cloudinary.com/example/video/upload/audio.mp3'
  const cloudinaryId = 'nom/audio/audio-file'
  const stored = {
    ...emptyStoreData,
    audioBooks: [{
      id: 'audio-1',
      bookSlug: null,
      title: 'Аудио ном',
      author: 'Зохиогч',
      category: 'Уран зохиол',
      durationMinutes: 45,
      price: 12000,
      currency: 'MNT',
      cover: '/covers/diplom.svg',
      status: 'published',
      file: { name: 'audio.mp3', size: 1024, type: 'audio/mpeg', url: uploadedUrl, cloudinaryId },
    }],
  }

  const parsed = parseStoredStoreData(stored)
  assert.equal(parsed.audioBooks[0].file.url, uploadedUrl)
  assert.equal(parsed.audioBooks[0].file.cloudinaryId, cloudinaryId)
  assert.equal(parsed.authors[0].name, 'Зохиогч')
  assert.equal(parsed.categories[0].name, 'Уран зохиол')
  assert.deepEqual(parsed.audioBooks[0].authorIds, [parsed.authors[0].id])
  assert.deepEqual(parsed.audioBooks[0].categoryIds, [parsed.categories[0].id])
})

test('Firebase parser preserves multiple authors and categories on books', () => {
  const stored = {
    ...emptyStoreData,
    authors: [
      { id: 'author-1', name: 'Зохиогч нэг', active: true },
      { id: 'author-2', name: 'Зохиогч хоёр', active: true },
    ],
    categories: [
      { id: 'category-1', name: 'Ангилал нэг', active: true },
      { id: 'category-2', name: 'Ангилал хоёр', active: true },
    ],
    books: [{
      slug: 'test-book',
      title: 'Туршилтын ном',
      author: 'Зохиогч нэг · Зохиогч хоёр',
      authorIds: ['author-1', 'author-2'],
      price: 1000,
      currency: 'MNT',
      category: 'Ангилал нэг · Ангилал хоёр',
      categoryIds: ['category-1', 'category-2'],
      cover: '/covers/test.svg',
      description: '',
      status: 'active',
    }],
  }

  const parsed = parseStoredStoreData(stored)
  assert.deepEqual(parsed.books[0].authorIds, ['author-1', 'author-2'])
  assert.deepEqual(parsed.books[0].categoryIds, ['category-1', 'category-2'])
  assert.deepEqual(getDashboardMetrics(parsed).categories.map(category => category.value), [50, 50])
  assert.equal(parseStoredStoreData({
    ...stored,
    books: [{ ...stored.books[0], categoryIds: ['missing-category'] }],
  }), null)
})

test('Firebase parser rejects malformed data without replacing it with defaults', () => {
  assert.equal(parseStoredStoreData(null), null)
  assert.equal(parseStoredStoreData({ ...emptyStoreData, schemaVersion: 1 }), null)
  assert.equal(parseStoredStoreData({ ...emptyStoreData, books: [{ title: 'Буруу ном' }] }), null)
})

test('store updates advance the revision and retain the Firebase writer', () => {
  const updated = finalizeStoreUpdate(emptyStoreData, 'browser-tab', '2026-01-01T00:00:00.000Z')
  assert.equal(updated.revision, 1)
  assert.equal(updated.writerId, 'browser-tab')
  assert.equal(updated.updatedAt, '2026-01-01T00:00:00.000Z')
})
