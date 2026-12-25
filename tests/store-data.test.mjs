import assert from 'node:assert/strict'
import test from 'node:test'
import storeModule from '../scripts/load-store-data.mjs'

const {
  emptyStoreData,
  finalizeStoreUpdate,
  getAudioSummary,
  addBookToCart,
  confirmMockPayment,
  getCartRows,
  getCartSummary,
  placeMockOrder,
  toPublicCatalog,
  getDashboardMetrics,
  saveAuthor,
  setCartQuantity,
  getPaymentsSummary,
  parseStoredStoreData,
  rejectMockPayment,
  reportPayment,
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
  assert.deepEqual(toPublicCatalog(parsed).audioBooks[0].file, { name: 'audio.mp3', size: 1024, type: 'audio/mpeg' })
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

test('published audio is sold in the cart without physical shipping or inventory changes', () => {
  const data = parseStoredStoreData({
    ...emptyStoreData,
    authors: [{ id: 'author-1', name: 'Зохиогч', active: true }],
    categories: [{ id: 'category-1', name: 'Аудио', active: true }],
    audioBooks: [{
      id: 'audio-1', bookSlug: null, title: 'Аудио ном', author: 'Зохиогч', authorIds: ['author-1'],
      category: 'Аудио', categoryIds: ['category-1'], durationMinutes: 60, price: 12000, currency: 'MNT',
      cover: '/covers/diplom.svg', status: 'published', file: { name: 'audio.mp3', size: 1024, type: 'audio/mpeg', url: 'https://res.cloudinary.com/example/audio.mp3' },
    }],
  })
  const cart = addBookToCart(data, 'audio:audio-1')
  assert.equal(getCartRows(cart)[0].audioBook.title, 'Аудио ном')
  assert.equal(getCartSummary(cart).total, 12000)
  assert.equal(getCartSummary(cart).deliveryFee, 0)

  const orderData = placeMockOrder(cart, {
    name: 'Хэрэглэгч', phone: '99112233', email: 'buyer@example.com', city: '', district: '', address: '', note: '', receiptReference: '',
  }, '2026-12-24T00:00:00.000Z')
  assert.equal(orderData.orders[0].items[0].bookSlug, 'audio:audio-1')
  assert.equal(orderData.orders[0].delivery.address, '')
  assert.deepEqual(orderData.inventory, [])
  const paid = confirmMockPayment(orderData, orderData.payments[0].id, '2026-12-24T00:01:00.000Z')
  assert.equal(paid.orders[0].status, 'delivered')
    assert.throws(() => storeModule.changeOrderStatus(orderData, orderData.orders[0].id, 'shipped'), /дараагийн зөв шат/)
})

/** Realtime Database stores neither null values nor empty arrays. */
function storeInDatabase(value) {
  if (Array.isArray(value)) return value.length ? value.map(storeInDatabase) : undefined
  if (value && typeof value === 'object') {
    const entries = Object.entries(value).map(([key, item]) => [key, storeInDatabase(item)]).filter(([, item]) => item !== undefined)
    return entries.length ? Object.fromEntries(entries) : undefined
  }
  return value === null ? undefined : value
}

const buyer = { name: 'Хэрэглэгч', phone: '99112233', email: 'buyer@example.com', city: 'УБ', district: 'БЗД', address: '1-р хороо 5-12', note: '', receiptReference: '' }

function storeWithBook(settings = {}) {
  return parseStoredStoreData({
    ...emptyStoreData,
    settings: { ...emptyStoreData.settings, deliveryFee: 5000, ...settings },
    books: [{ slug: 'book', title: 'Ном', author: 'Зохиогч', category: 'Роман', price: 20000, currency: 'MNT', cover: '/covers/diplom.svg', description: '', status: 'active' }],
  })
}

test('data survives a round trip through Realtime Database', () => {
  const data = storeWithBook()
  assert.deepEqual(parseStoredStoreData(storeInDatabase(data)), data)
  const ordered = placeMockOrder(addBookToCart(data, 'book'), buyer)
  assert.deepEqual(parseStoredStoreData(storeInDatabase(ordered)), ordered)
})

test('stores saved by the early demo version can still be opened', () => {
  const { paymentQrImage, ...settings } = emptyStoreData.settings
  const parsed = parseStoredStoreData({ ...emptyStoreData, settings, userAccount: { mode: 'demo', customerId: '' } })
  assert.equal(parsed.userAccount.mode, 'guest')
  assert.equal(parsed.settings.paymentQrImage, '')
})

test('delivery is free only above a threshold the store has set', () => {
  const fee = settings => getCartSummary(addBookToCart(storeWithBook(settings), 'book')).deliveryFee
  assert.equal(fee({ freeDeliveryThreshold: 0 }), 5000)
  assert.equal(fee({ freeDeliveryThreshold: 20001 }), 5000)
  assert.equal(fee({ freeDeliveryThreshold: 20000 }), 0)
})

test('a customer payment report waits for the admin and rejection cancels the order', () => {
  const ordered = placeMockOrder(addBookToCart(storeWithBook(), 'book'), buyer)
  const reported = reportPayment(ordered, ordered.orders[0].id, ' Бат ', '2026-01-02T00:00:00.000Z')
  assert.equal(reported.payments[0].status, 'pending')
  assert.equal(reported.payments[0].reportedAt, '2026-01-02T00:00:00.000Z')
  assert.equal(reported.payments[0].receiptReference, 'Бат')
  const rejected = rejectMockPayment(reported, reported.payments[0].id, '')
  assert.equal(rejected.orders[0].status, 'cancelled')
  assert.throws(() => reportPayment(rejected, ordered.orders[0].id, ''), /шалгасан/)
})

test('cancelling an unpaid order closes its payment', () => {
  const ordered = placeMockOrder(addBookToCart(storeWithBook(), 'book'), buyer)
  const cancelled = storeModule.changeOrderStatus(ordered, ordered.orders[0].id, 'cancelled')
  assert.equal(cancelled.payments[0].status, 'rejected')
  assert.equal(cancelled.orders[0].delivery.status, 'cancelled')
})

test('a paid order is prepared for delivery, and a paid audio-only order is complete', () => {
  const ordered = placeMockOrder(addBookToCart(storeWithBook(), 'book'), buyer)
  assert.equal(confirmMockPayment(ordered, ordered.payments[0].id).orders[0].status, 'processing')
  const order = { ...ordered.orders[0], items: [{ ...ordered.orders[0].items[0], bookSlug: 'audio:one' }] }
  const audio = confirmMockPayment({ ...ordered, orders: [order] }, ordered.payments[0].id)
  assert.equal(audio.orders[0].status, 'delivered')
})

test('any number of copies can be ordered without a stock count', () => {
  const data = { ...storeWithBook(), inventory: [{ bookSlug: 'book', quantity: 0, updatedAt: '2026-01-01T00:00:00.000Z' }] }
  const cart = setCartQuantity(addBookToCart(data, 'book'), 'book', 250)
  const ordered = placeMockOrder(cart, buyer)
  assert.equal(ordered.orders[0].subtotal, 250 * 20000)
  assert.deepEqual(ordered.inventory, data.inventory)
  assert.throws(() => setCartQuantity(cart, 'book', 1001), /1000/)
})

test('author education and biography reach the public catalog and renames follow to books', () => {
  const data = structuredClone(emptyStoreData)
  data.categories = [{ id: 'c1', name: 'Боловсрол', active: true }]
  data.authors = [{ id: 'a1', name: 'Бат', active: true }]
  data.books = [{ slug: 'b1', title: 'Ном', author: 'Бат', authorIds: ['a1'], price: 1000, currency: 'MNT', category: 'Боловсрол', categoryIds: ['c1'], cover: '/c.svg', description: 'Танилцуулга', pages: 120, status: 'active' }]
  const saved = parseStoredStoreData(JSON.parse(JSON.stringify(saveAuthor(data, { id: 'a1', name: 'Б. Бат', active: true, education: 'doctor', bio: 'Намтар' }))))
  assert.equal(saved.books[0].author, 'Б. Бат')
  assert.deepEqual([saved.books[0].pages, 'publishedYear' in saved.books[0]], [120, false])
  assert.deepEqual(toPublicCatalog(saved).authors, [{ id: 'a1', name: 'Б. Бат', active: true, education: 'doctor', bio: 'Намтар' }])
  saved.authors[0].education = 'unknown'
  assert.equal('education' in parseStoredStoreData(saved).authors[0], false)
})
