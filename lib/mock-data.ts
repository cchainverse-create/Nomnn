export type Currency = 'MNT'
export type BookStatus = 'active' | 'archived'
export type OrderStatus = 'new' | 'processing' | 'shipped' | 'delivered' | 'cancelled'
export type PaymentStatus = 'pending' | 'paid' | 'failed' | 'rejected'
export type CustomerStatus = 'active' | 'archived'
export type AudioStatus = 'draft' | 'published'
export type DeliveryStatus = 'pending' | 'preparing' | 'shipped' | 'delivered' | 'cancelled'

export type FileMetadata = { name: string; size: number; type: string; url?: string; cloudinaryId?: string }
export type Category = { id: string; name: string; active: boolean }
export type Author = { id: string; name: string; active: boolean }
export type Book = {
  slug: string
  title: string
  author: string
  authorIds: string[]
  price: number
  currency: Currency
  category: string
  categoryIds: string[]
  cover: string
  description: string
  status: BookStatus
}
export type Customer = {
  id: string
  name: string
  email: string
  phone: string
  status: CustomerStatus
  createdAt: string
}
export type OrderLine = { bookSlug: string; titleSnapshot: string; quantity: number; unitPrice: number; currency: Currency }
export type DeliveryInfo = {
  recipient: string
  phone: string
  city: string
  district: string
  address: string
  note: string
  status: DeliveryStatus
}
export type Order = {
  id: string
  customerId: string
  items: OrderLine[]
  subtotal: number
  deliveryFee: number
  total: number
  currency: Currency
  status: OrderStatus
  delivery: DeliveryInfo
  createdAt: string
}
export type Payment = {
  id: string
  orderId: string
  amount: number
  currency: Currency
  status: PaymentStatus
  method: 'bank-transfer'
  receiptReference: string
  receiptFile: FileMetadata | null
  reviewNote: string
  createdAt: string
  reviewedAt: string | null
}
export type AudioBook = {
  id: string
  bookSlug: string | null
  title: string
  author: string
  authorIds: string[]
  category: string
  categoryIds: string[]
  durationMinutes: number
  price: number
  currency: Currency
  cover: string
  status: AudioStatus
  file: FileMetadata | null
}
export type InventoryItem = { bookSlug: string; quantity: number; updatedAt: string }
export type InventoryMovement = { id: string; bookSlug: string; delta: number; reason: string; createdAt: string }
export type CartItem = { bookSlug: string; quantity: number }
export type StoreAccount = { mode: 'guest'; customerId: string }
export type StoreSettings = {
  storeName: string
  contactEmail: string
  phone: string
  address: string
  deliveryFee: number
  freeDeliveryThreshold: number
  currency: Currency
  paymentInstructions: string
  bankName: string
  bankAccountName: string
  bankAccountNumber: string
  notifyNewOrders: boolean
  notifyPayments: boolean
}
export type MockData = {
  schemaVersion: 2
  revision: number
  updatedAt: string
  writerId: string
  categories: Category[]
  authors: Author[]
  books: Book[]
  customers: Customer[]
  orders: Order[]
  payments: Payment[]
  audioBooks: AudioBook[]
  inventory: InventoryItem[]
  inventoryMovements: InventoryMovement[]
  cart: CartItem[]
  checkoutKeys: string[]
  userAccount: StoreAccount
  settings: StoreSettings
}

export type CheckoutDetails = {
  name: string
  phone: string
  email: string
  city: string
  district: string
  address: string
  note: string
  receiptReference: string
}

export type MockDataErrorCode = 'NOT_FOUND' | 'VALIDATION' | 'CONFLICT' | 'OUT_OF_STOCK' | 'EMPTY_CART'
export class MockDataError extends Error {
  constructor(public readonly code: MockDataErrorCode, message: string, public readonly fieldErrors?: Record<string, string>) {
    super(message)
    this.name = 'MockDataError'
  }
}

export const emptyStoreData: MockData = {
  schemaVersion: 2,
  revision: 0,
  updatedAt: new Date(0).toISOString(),
  writerId: '',
  categories: [],
  authors: [],
  books: [],
  customers: [],
  orders: [],
  payments: [],
  audioBooks: [],
  inventory: [],
  inventoryMovements: [],
  cart: [],
  checkoutKeys: [],
  userAccount: { mode: 'guest', customerId: '' },
  settings: {
    storeName: '',
    contactEmail: '',
    phone: '',
    address: '',
    deliveryFee: 0,
    freeDeliveryThreshold: 0,
    currency: 'MNT',
    paymentInstructions: '',
    bankName: '',
    bankAccountName: '',
    bankAccountNumber: '',
    notifyNewOrders: false,
    notifyPayments: false,
  },
}
export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = { new: 'Шинэ', processing: 'Боловсруулж байна', shipped: 'Хүргэлтэд гарсан', delivered: 'Хүргэсэн', cancelled: 'Цуцалсан' }
export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = { pending: 'Хүлээгдэж буй', paid: 'Төлөгдсөн', failed: 'Амжилтгүй', rejected: 'Татгалзсан' }
export const AUDIO_STATUS_LABELS: Record<AudioStatus, string> = { draft: 'Ноорог', published: 'Нийтлэгдсэн' }
export const DELIVERY_STATUS_LABELS: Record<DeliveryStatus, string> = { pending: 'Хүлээгдэж буй', preparing: 'Бэлтгэж байна', shipped: 'Хүргэлтэд гарсан', delivered: 'Хүргэсэн', cancelled: 'Цуцалсан' }

export function formatMnt(amount: number): string { return `${Math.round(amount).toLocaleString('en-US')}₮` }
export function formatMockDate(value: string): string {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? value : new Intl.DateTimeFormat('mn-MN', { timeZone: 'UTC', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false }).format(date)
}
export function getOrderRows(data: MockData) {
  return data.orders.map(order => ({ ...order, customer: data.customers.find(customer => customer.id === order.customerId), payment: data.payments.find(payment => payment.orderId === order.id), date: formatMockDate(order.createdAt) })).sort((a, b) => b.createdAt.localeCompare(a.createdAt))
}
export function getPaymentRows(data: MockData) {
  return data.payments.map(payment => { const order = data.orders.find(candidate => candidate.id === payment.orderId); return { ...payment, order, customer: order ? data.customers.find(customer => customer.id === order.customerId) : undefined, date: formatMockDate(payment.createdAt) } })
}
export function getCustomerRows(data: MockData) {
  return data.customers.map(customer => {
    const orders = data.orders.filter(order => order.customerId === customer.id)
    const orderIds = new Set(orders.map(order => order.id))
    const spent = data.payments.filter(payment => payment.status === 'paid' && orderIds.has(payment.orderId)).reduce((sum, payment) => sum + payment.amount, 0)
    return { ...customer, orderCount: orders.length, spent, date: formatMockDate(customer.createdAt).slice(0, 10), orders }
  })
}
export function getAudioRows(data: MockData) { return data.audioBooks.map(audio => ({ ...audio, linkedBook: audio.bookSlug ? data.books.find(book => book.slug === audio.bookSlug) : undefined })) }
export function getInventoryRows(data: MockData) { return data.inventory.map(item => ({ ...item, book: data.books.find(book => book.slug === item.bookSlug) })) }
export function getCartRows(data: MockData) {
  return data.cart.map(item => {
    const book = data.books.find(candidate => candidate.slug === item.bookSlug)
    const stock = data.inventory.find(inventory => inventory.bookSlug === item.bookSlug)?.quantity ?? 0
    const available = Boolean(book && book.status === 'active' && stock >= item.quantity)
    return { ...item, book, available, lineTotal: book?.status === 'active' ? book.price * item.quantity : 0, stock }
  })
}
export function getCartSummary(data: MockData) {
  const subtotal = getCartRows(data).reduce((sum, item) => sum + item.lineTotal, 0)
  const deliveryFee = subtotal === 0 || subtotal >= data.settings.freeDeliveryThreshold ? 0 : data.settings.deliveryFee
  return { subtotal, deliveryFee, total: subtotal + deliveryFee, currency: data.settings.currency }
}
export function getDeliveryRows(data: MockData) { return getOrderRows(data).map(order => ({ ...order, delivery: order.delivery })) }

export function getDashboardMetrics(data: MockData) {
  const paidPayments = data.payments.filter(payment => payment.status === 'paid')
  const latest = [...paidPayments].map(payment => payment.createdAt).sort().at(-1)?.slice(0, 10) ?? [...data.orders].map(order => order.createdAt).sort().at(-1)?.slice(0, 10) ?? '1970-01-01'
  const latestDate = new Date(`${latest}T00:00:00.000Z`)
  const sales = Array.from({ length: 7 }, (_, index) => {
    const day = new Date(latestDate); day.setUTCDate(day.getUTCDate() - (6 - index)); const key = day.toISOString().slice(0, 10)
    const value = paidPayments.filter(payment => payment.createdAt.slice(0, 10) === key).reduce((sum, payment) => sum + payment.amount, 0)
    return { day: ['Ням', 'Даваа', 'Мягмар', 'Лхагва', 'Пүрэв', 'Баасан', 'Бямба'][day.getUTCDay()], value }
  })
  const colors = ['#2673f5', '#32b3be', '#ffbd33', '#ff7953', '#9c72d9']
  const activeBooks = data.books.filter(book => book.status === 'active')
  const activeCategoryIds = data.categories.filter(category => category.active && activeBooks.some(book => book.categoryIds.includes(category.id)))
  const categoryAssignments = activeBooks.reduce((sum, book) => sum + book.categoryIds.length, 0)
  const names = activeCategoryIds.map(category => category.name)
  const shares = activeCategoryIds.map(category => categoryAssignments
    ? activeBooks.reduce((sum, book) => sum + book.categoryIds.filter(id => id === category.id).length, 0) / categoryAssignments * 100
    : 0)
  const percentages = shares.map(Math.floor)
  let leftover = 100 - percentages.reduce((sum, value) => sum + value, 0)
  const remainderOrder = shares.map((value, index) => ({ index, remainder: value - Math.floor(value) })).sort((a, b) => b.remainder - a.remainder)
  for (let index = 0; index < remainderOrder.length && leftover > 0; index++, leftover--) percentages[remainderOrder[index].index]++
  const categories = names.map((name, index) => ({ name, value: percentages[index], color: colors[index % colors.length] }))
  return { bookCount: activeBooks.length, orderCount: data.orders.length, revenue: paidPayments.reduce((sum, payment) => sum + payment.amount, 0), sales, categories }
}
export function getPaymentsSummary(data: MockData) {
  const paid = data.payments.filter(row => row.status === 'paid').length, pending = data.payments.filter(row => row.status === 'pending').length, failed = data.payments.filter(row => row.status === 'failed').length, rejected = data.payments.filter(row => row.status === 'rejected').length
  return { total: data.payments.length, paid, pending, failed, rejected, pendingOrFailed: pending + failed + rejected }
}
export function getCustomersSummary(data: MockData) { return { total: data.customers.length, active: data.customers.filter(row => row.status === 'active').length, archived: data.customers.filter(row => row.status === 'archived').length } }
export function getAudioSummary(data: MockData) { return { total: data.audioBooks.length, published: data.audioBooks.filter(row => row.status === 'published').length, draft: data.audioBooks.filter(row => row.status === 'draft').length } }
export function getInventorySummary(data: MockData) { return { bookCount: data.inventory.length, units: data.inventory.reduce((sum, row) => sum + row.quantity, 0), lowStock: data.inventory.filter(row => row.quantity < 5).length } }

function makeUniqueId(prefix: string, existing: string[]): string {
  const existingSet = new Set(existing)
  let id = `${prefix}-${Date.now().toString(36)}`
  let suffix = 1
  while (existingSet.has(id)) id = `${prefix}-${Date.now().toString(36)}-${suffix++}`
  return id
}

export function addBookToCart(data: MockData, bookSlug: string): MockData {
  const book = data.books.find(item => item.slug === bookSlug && item.status === 'active')
  if (!book) throw new MockDataError('NOT_FOUND', 'Идэвхтэй ном олдсонгүй.')
  const stock = data.inventory.find(item => item.bookSlug === bookSlug)?.quantity ?? 0
  const current = data.cart.find(item => item.bookSlug === bookSlug)?.quantity ?? 0
  if (current >= stock) throw new MockDataError('OUT_OF_STOCK', 'Нөөц хүрэлцэхгүй байна.')
  const cart = data.cart.some(item => item.bookSlug === bookSlug)
    ? data.cart.map(item => item.bookSlug === bookSlug ? { ...item, quantity: item.quantity + 1 } : item)
    : [...data.cart, { bookSlug, quantity: 1 }]
  return { ...data, cart }
}

export function setCartQuantity(data: MockData, bookSlug: string, quantity: number): MockData {
  if (!Number.isInteger(quantity) || quantity < 1) throw new MockDataError('VALIDATION', 'Тоо ширхэг 1-ээс багагүй бүхэл тоо байна.')
  const stock = data.inventory.find(item => item.bookSlug === bookSlug)?.quantity ?? 0
  if (quantity > stock) throw new MockDataError('OUT_OF_STOCK', 'Нөөц хүрэлцэхгүй байна.')
  return { ...data, cart: data.cart.map(item => item.bookSlug === bookSlug ? { ...item, quantity } : item) }
}
export function removeCartItem(data: MockData, bookSlug: string): MockData { return { ...data, cart: data.cart.filter(item => item.bookSlug !== bookSlug) } }

export function placeMockOrder(data: MockData, details: CheckoutDetails, createdAt = new Date().toISOString(), idempotencyKey = ''): MockData {
  if (idempotencyKey && data.checkoutKeys.includes(idempotencyKey)) return data
  const rows = getCartRows(data)
  if (!rows.length) throw new MockDataError('EMPTY_CART', 'Сагсанд захиалах ном алга.')
  const unavailable = rows.find(row => !row.available)
  if (unavailable) throw new MockDataError('OUT_OF_STOCK', `${unavailable.book?.title ?? 'Ном'} идэвхгүй эсвэл нөөц хүрэлцэхгүй байна.`)
  const availableRows = rows.filter((row): row is typeof row & { book: Book } => !!row.book && row.available)
  const subtotal = availableRows.reduce((sum, row) => sum + row.book.price * row.quantity, 0)
  const deliveryFee = subtotal >= data.settings.freeDeliveryThreshold ? 0 : data.settings.deliveryFee
  const year = new Date(createdAt).getUTCFullYear()
  const seq = data.orders.reduce((max, order) => Math.max(max, Number(order.id.match(/(\d+)$/)?.[1] ?? 0)), 1240) + 1
  const orderId = `#NOM-${year}-${seq}`
  if (data.orders.some(order => order.id === orderId) || data.payments.some(payment => payment.orderId === orderId)) throw new MockDataError('CONFLICT', 'Захиалгын дугаар давхардлаа. Дахин оролдоно уу.')
  const existingCustomer = data.customers.find(customer => customer.email.toLocaleLowerCase() === details.email.trim().toLocaleLowerCase())
  const customerId = existingCustomer?.id ?? makeUniqueId('customer', data.customers.map(customer => customer.id))
  const customer: Customer = { id: customerId, name: details.name.trim(), email: details.email.trim().toLocaleLowerCase(), phone: details.phone.trim(), status: 'active', createdAt }
  const order: Order = {
    id: orderId, customerId, subtotal, deliveryFee, total: subtotal + deliveryFee, currency: data.settings.currency,
    status: 'new', createdAt,
    items: availableRows.map(row => ({ bookSlug: row.book.slug, titleSnapshot: row.book.title, quantity: row.quantity, unitPrice: row.book.price, currency: row.book.currency })),
    delivery: { recipient: details.name.trim(), phone: details.phone.trim(), city: details.city.trim(), district: details.district.trim(), address: details.address.trim(), note: details.note.trim(), status: 'pending' },
  }
  const payment: Payment = { id: makeUniqueId('payment', data.payments.map(item => item.id)), orderId, amount: order.total, currency: order.currency, status: 'pending', method: 'bank-transfer', receiptReference: details.receiptReference.trim(), receiptFile: null, reviewNote: '', createdAt, reviewedAt: null }
  const movementIds = data.inventoryMovements.map(item => item.id)
  const orderMovements = availableRows.map(row => { const id = makeUniqueId('movement', movementIds); movementIds.push(id); return { id, bookSlug: row.bookSlug, delta: -row.quantity, reason: `Mock захиалга ${orderId}`, createdAt } })
  const inventory = data.inventory.map(item => { const orderLine = availableRows.find(row => row.bookSlug === item.bookSlug); return orderLine ? { ...item, quantity: item.quantity - orderLine.quantity, updatedAt: createdAt } : item })
  return { ...data, customers: existingCustomer ? data.customers.map(item => item.id === customerId ? customer : item) : [...data.customers, customer], orders: [order, ...data.orders], payments: [payment, ...data.payments], inventory, inventoryMovements: [...orderMovements, ...data.inventoryMovements], cart: [], checkoutKeys: idempotencyKey ? [...data.checkoutKeys, idempotencyKey].slice(-100) : data.checkoutKeys, userAccount: { mode: 'guest', customerId } }
}

export function confirmMockPayment(data: MockData, paymentId: string, reviewedAt = new Date().toISOString()): MockData {
  const payment = data.payments.find(item => item.id === paymentId)
  if (!payment) throw new MockDataError('NOT_FOUND', 'Төлбөр олдсонгүй.')
  if (payment.status !== 'pending') throw new MockDataError('CONFLICT', 'Зөвхөн хүлээгдэж буй төлбөрийг батална.')
  const order = data.orders.find(item => item.id === payment.orderId)
  if (!order || order.status === 'cancelled') throw new MockDataError('CONFLICT', 'Цуцлагдсан захиалгын төлбөрийг батлах боломжгүй.')
  return { ...data, payments: data.payments.map(item => item.id === paymentId ? { ...item, status: 'paid', reviewedAt } : item), orders: data.orders.map(item => item.id === payment.orderId && item.status === 'new' ? { ...item, status: 'processing' } : item) }
}

export function rejectMockPayment(data: MockData, paymentId: string, reviewNote: string, reviewedAt = new Date().toISOString()): MockData {
  const payment = data.payments.find(item => item.id === paymentId)
  if (!payment) throw new MockDataError('NOT_FOUND', 'Төлбөр олдсонгүй.')
  if (payment.status !== 'pending') throw new MockDataError('CONFLICT', 'Зөвхөн хүлээгдэж буй төлбөрийг татгалзана.')
  const rejected: MockData = { ...data, payments: data.payments.map(item => item.id === paymentId ? { ...item, status: 'rejected' as const, reviewNote: reviewNote.trim(), reviewedAt } : item) }
  return changeOrderStatus(rejected, payment.orderId, 'cancelled')
}

export function changeOrderStatus(data: MockData, orderId: string, status: OrderStatus): MockData {
  const target = data.orders.find(order => order.id === orderId)
  if (!target) throw new MockDataError('NOT_FOUND', 'Захиалга олдсонгүй.')
  if (target.status === 'cancelled' || status === target.status) return data
  const deliveryStatus: DeliveryStatus = status === 'cancelled' ? 'cancelled' : status === 'shipped' ? 'shipped' : status === 'delivered' ? 'delivered' : status === 'processing' ? 'preparing' : 'pending'
  const restoring = status === 'cancelled'
  const movements = restoring ? target.items.map(line => ({ id: makeUniqueId('movement', data.inventoryMovements.map(item => item.id)), bookSlug: line.bookSlug, delta: line.quantity, reason: `Цуцалсан захиалга ${orderId}`, createdAt: new Date().toISOString() })) : []
  const inventory = restoring ? data.inventory.map(item => { const line = target.items.find(candidate => candidate.bookSlug === item.bookSlug); return line ? { ...item, quantity: item.quantity + line.quantity, updatedAt: movements.find(move => move.bookSlug === item.bookSlug)?.createdAt ?? item.updatedAt } : item }) : data.inventory
  return { ...data, inventory, inventoryMovements: [...movements, ...data.inventoryMovements], orders: data.orders.map(order => order.id === orderId ? { ...order, status, delivery: { ...order.delivery, status: deliveryStatus } } : order) }
}

const ORDER_STATUS_TO_LABEL: Record<OrderStatus, string> = { new: 'Шинэ', processing: 'Боловсруулж байна', shipped: 'Хүргэлтэд гарсан', delivered: 'Хүргэсэн', cancelled: 'Цуцалсан' }
export { ORDER_STATUS_TO_LABEL }

function isRecord(value: unknown): value is Record<string, unknown> { return typeof value === 'object' && value !== null && !Array.isArray(value) }
function isText(value: unknown): value is string { return typeof value === 'string' }
function isAmount(value: unknown): value is number { return typeof value === 'number' && Number.isFinite(value) && value >= 0 }
function isCurrency(value: unknown): value is Currency { return value === 'MNT' }
function oneOf<T extends string>(value: unknown, values: readonly T[]): value is T { return typeof value === 'string' && values.includes(value as T) }
function parseTermIds(value: unknown, legacyName: string, terms: Array<{ id: string; name: string }>): string[] | null {
  const ids = value === undefined
    ? terms.filter(term => term.name.toLocaleLowerCase() === legacyName.trim().toLocaleLowerCase()).map(term => term.id)
    : Array.isArray(value) && value.every(isText) ? value : null
  if (!ids || ids.length === 0 || new Set(ids).size !== ids.length || ids.some(id => !terms.some(term => term.id === id))) return null
  return ids
}
function legacyTermId(prefix: string, name: string): string {
  let hash = 2166136261
  for (let index = 0; index < name.length; index++) hash = Math.imul(hash ^ name.charCodeAt(index), 16777619)
  return `legacy-${prefix}-${(hash >>> 0).toString(36)}`
}
function addLegacyTerms(
  terms: Array<{ id: string; name: string; active: boolean }>,
  records: unknown[],
  field: 'author' | 'category',
  prefix: string,
): Array<{ id: string; name: string; active: boolean }> {
  const result = [...terms]
  const knownNames = new Set(terms.map(term => term.name.trim().toLocaleLowerCase()))
  const knownIds = new Set(terms.map(term => term.id))
  for (const record of records) {
    if (!isRecord(record) || !isText(record[field])) continue
    const name = record[field].trim()
    const normalizedName = name.toLocaleLowerCase()
    if (!name || knownNames.has(normalizedName)) continue
    let id = legacyTermId(prefix, normalizedName)
    let suffix = 1
    while (knownIds.has(id)) id = `${legacyTermId(prefix, normalizedName)}-${suffix++}`
    result.push({ id, name, active: true })
    knownNames.add(normalizedName)
    knownIds.add(id)
  }
  return result
}
function parseFile(value: unknown): FileMetadata | null | undefined {
  if (value === null) return null
  if (!isRecord(value) || !isText(value.name) || !isAmount(value.size) || !isText(value.type)) return undefined
  if (value.url !== undefined && !isText(value.url)) return undefined
  if (value.cloudinaryId !== undefined && !isText(value.cloudinaryId)) return undefined
  return {
    name: value.name,
    size: value.size,
    type: value.type,
    ...(isText(value.url) ? { url: value.url } : {}),
    ...(isText(value.cloudinaryId) ? { cloudinaryId: value.cloudinaryId } : {}),
  }
}
function parseBook(value: unknown, authors: Author[], categories: Category[]): Book | null {
  if (!isRecord(value) || !isText(value.slug) || !isText(value.title) || !isText(value.author) || !isText(value.category) || !isText(value.cover) || !isText(value.description) || !isAmount(value.price) || !isCurrency(value.currency) || !oneOf(value.status, ['active', 'archived'] as const)) return null
  const authorIds = parseTermIds(value.authorIds, value.author, authors)
  const categoryIds = parseTermIds(value.categoryIds, value.category, categories)
  if (!authorIds || !categoryIds) return null
  return { slug: value.slug, title: value.title, author: value.author, authorIds, price: value.price, currency: value.currency, category: value.category, categoryIds, cover: value.cover, description: value.description, status: value.status }
}
function parseCustomer(value: unknown): Customer | null {
  return isRecord(value) && isText(value.id) && isText(value.name) && isText(value.email) && isText(value.phone) && oneOf(value.status, ['active', 'archived'] as const) && isText(value.createdAt) ? value as Customer : null
}
function parseAudioBook(value: unknown, authors: Author[], categories: Category[]): AudioBook | null {
  if (!isRecord(value) || !isText(value.id) || !(value.bookSlug === null || isText(value.bookSlug)) || !isText(value.title) || !isText(value.author) || !isText(value.category) || typeof value.durationMinutes !== 'number' || !Number.isInteger(value.durationMinutes) || value.durationMinutes <= 0 || !isAmount(value.price) || !isCurrency(value.currency) || !isText(value.cover) || !oneOf(value.status, ['draft', 'published'] as const) || parseFile(value.file) === undefined) return null
  const authorIds = parseTermIds(value.authorIds, value.author, authors)
  const categoryIds = parseTermIds(value.categoryIds, value.category, categories)
  if (!authorIds || !categoryIds) return null
  return { id: value.id, bookSlug: value.bookSlug, title: value.title, author: value.author, authorIds, category: value.category, categoryIds, durationMinutes: value.durationMinutes, price: value.price, currency: value.currency, cover: value.cover, status: value.status, file: parseFile(value.file) ?? null }
}
function parseV2(value: unknown): MockData | null {
  if (!isRecord(value) || value.schemaVersion !== 2 || !Number.isInteger(value.revision) || !isText(value.updatedAt) || !isText(value.writerId)) return null
  const categoryValues = Array.isArray(value.categories) ? value.categories : null
  const authorValues = value.authors === undefined ? [] : Array.isArray(value.authors) ? value.authors : null
  const bookValues = Array.isArray(value.books) ? value.books : null
  const customerValues = Array.isArray(value.customers) ? value.customers : null
  const orderValues = Array.isArray(value.orders) ? value.orders : null
  const paymentValues = Array.isArray(value.payments) ? value.payments : null
  const audioValues = Array.isArray(value.audioBooks) ? value.audioBooks : null
  const inventoryValues = Array.isArray(value.inventory) ? value.inventory : null
  const movementValues = Array.isArray(value.inventoryMovements) ? value.inventoryMovements : null
  const cartValues = Array.isArray(value.cart) ? value.cart : null
  const parsedCategories = categoryValues ? categoryValues.filter((row): row is Category => isRecord(row) && isText(row.id) && isText(row.name) && typeof row.active === 'boolean') : null
  const parsedAuthors = authorValues ? authorValues.filter((row): row is Author => isRecord(row) && isText(row.id) && isText(row.name) && typeof row.active === 'boolean') : null
  const customers = customerValues ? customerValues.map(parseCustomer).filter((row): row is Customer => row !== null) : null
  if (!categoryValues || !authorValues || !bookValues || !customerValues || !parsedCategories || !parsedAuthors || !customers || !orderValues || !paymentValues || !audioValues || !inventoryValues || !movementValues || !cartValues || !Array.isArray(value.checkoutKeys) || !value.checkoutKeys.every(isText) || !isRecord(value.userAccount) || !isRecord(value.settings)) return null
  const catalogRecords = [...bookValues, ...audioValues]
  const categories = addLegacyTerms(parsedCategories, catalogRecords, 'category', 'category')
  const authors = addLegacyTerms(parsedAuthors, catalogRecords, 'author', 'author')
  const books = bookValues.map(row => parseBook(row, authors, categories)).filter((row): row is Book => row !== null)
  const orders = orderValues.filter((row): row is Order => isRecord(row) && isText(row.id) && isText(row.customerId) && isAmount(row.subtotal) && isAmount(row.deliveryFee) && isAmount(row.total) && isCurrency(row.currency) && oneOf(row.status, ['new', 'processing', 'shipped', 'delivered', 'cancelled'] as const) && isText(row.createdAt) && Array.isArray(row.items) && row.items.every(line => isRecord(line) && isText(line.bookSlug) && isText(line.titleSnapshot) && Number.isInteger(line.quantity) && typeof line.quantity === 'number' && line.quantity > 0 && isAmount(line.unitPrice) && isCurrency(line.currency)) && isRecord(row.delivery) && isText(row.delivery.recipient) && isText(row.delivery.phone) && isText(row.delivery.city) && isText(row.delivery.district) && isText(row.delivery.address) && isText(row.delivery.note) && oneOf(row.delivery.status, ['pending', 'preparing', 'shipped', 'delivered', 'cancelled'] as const))
  const payments = paymentValues.filter((row): row is Payment => isRecord(row) && isText(row.id) && isText(row.orderId) && isAmount(row.amount) && isCurrency(row.currency) && oneOf(row.status, ['pending', 'paid', 'failed', 'rejected'] as const) && row.method === 'bank-transfer' && isText(row.receiptReference) && parseFile(row.receiptFile) !== undefined && isText(row.reviewNote) && isText(row.createdAt) && (row.reviewedAt === null || isText(row.reviewedAt)))
  const audioBooks = audioValues.map(row => parseAudioBook(row, authors, categories)).filter((row): row is AudioBook => row !== null)
  const inventory = inventoryValues.filter((row): row is InventoryItem => isRecord(row) && isText(row.bookSlug) && typeof row.quantity === 'number' && Number.isInteger(row.quantity) && row.quantity >= 0 && isText(row.updatedAt))
  const inventoryMovements = movementValues.filter((row): row is InventoryMovement => isRecord(row) && isText(row.id) && isText(row.bookSlug) && Number.isInteger(row.delta) && typeof row.delta === 'number' && isText(row.reason) && isText(row.createdAt))
  const cart = cartValues.filter((row): row is CartItem => isRecord(row) && isText(row.bookSlug) && typeof row.quantity === 'number' && Number.isInteger(row.quantity) && row.quantity > 0)
  const account = value.userAccount
  const settings = value.settings
  const validAccount = account.mode === 'guest' && isText(account.customerId)
  const validSettings = isText(settings.storeName) && isText(settings.contactEmail) && isText(settings.phone) && isText(settings.address) && isAmount(settings.deliveryFee) && isAmount(settings.freeDeliveryThreshold) && isCurrency(settings.currency) && isText(settings.paymentInstructions) && isText(settings.bankName) && isText(settings.bankAccountName) && isText(settings.bankAccountNumber) && typeof settings.notifyNewOrders === 'boolean' && typeof settings.notifyPayments === 'boolean'
  if (!validAccount || !validSettings || parsedCategories.length !== categoryValues.length || parsedAuthors.length !== authorValues.length || books.length !== bookValues.length || customers.length !== customerValues.length || orders.length !== orderValues.length || payments.length !== paymentValues.length || audioBooks.length !== audioValues.length || inventory.length !== inventoryValues.length || inventoryMovements.length !== movementValues.length || cart.length !== cartValues.length) return null
  return { schemaVersion: 2, revision: value.revision as number, updatedAt: value.updatedAt, writerId: value.writerId, categories, authors, books, customers, orders, payments, audioBooks, inventory, inventoryMovements, cart, checkoutKeys: value.checkoutKeys, userAccount: account as StoreAccount, settings: settings as StoreSettings }
}

export function parseStoredStoreData(value: unknown): MockData | null {
  return parseV2(value)
}

export function finalizeStoreUpdate(data: MockData, writerId: string, now = new Date().toISOString()): MockData {
  return { ...data, schemaVersion: 2, revision: data.revision + 1, writerId, updatedAt: now }
}

