import type { AudioBook, Book, Category, CheckoutDetails, Customer, DeliveryInfo, InventoryItem, InventoryMovement, MockData, Order, OrderStatus, Payment, StoreSettings } from './mock-data'
import type { AudioBookInput, BookInput, CustomerInput, StoreSettingsInput } from './validation'

export type RepositoryErrorCode = 'NOT_FOUND' | 'VALIDATION' | 'CONFLICT' | 'UNAUTHORIZED' | 'FORBIDDEN' | 'NETWORK' | 'STORAGE' | 'UNKNOWN'
export type RepositoryError = { code: RepositoryErrorCode; message: string; fieldErrors?: Record<string, string>; retriable: boolean }
export type RepositoryResult<T> = { ok: true; data: T } | { ok: false; error: RepositoryError }
export type ListQuery = { page: number; pageSize: number; search?: string; filters?: Record<string, string | number | boolean> }
export type PageResult<T> = { items: T[]; total: number; page: number; pageSize: number }
export type ApiRequest<T> = { requestId: string; data: T }
export type ApiResponse<T> = { requestId: string; result: RepositoryResult<T> }
export type OrderCreateInput = { customer: CustomerInput; items: Array<{ bookSlug: string; quantity: number }>; delivery: Omit<DeliveryInfo, 'status'> }
export type FileUploadInput = { name: string; size: number; type: string; lastModified?: number; purpose: 'book-cover' | 'audio' | 'payment-receipt' }
export type FileAsset = { id: string; url: string; name: string; size: number; type: string; createdAt: string }
export type AuthSession = { mode: 'demo' | 'authenticated'; user: Customer | null; roles: string[] }

export interface BookRepository {
  list(query: ListQuery): Promise<RepositoryResult<PageResult<Book>>>
  getById(slug: string): Promise<RepositoryResult<Book>>
  create(input: BookInput): Promise<RepositoryResult<Book>>
  update(slug: string, input: Partial<BookInput>): Promise<RepositoryResult<Book>>
  archive(slug: string): Promise<RepositoryResult<Book>>
  restore(slug: string): Promise<RepositoryResult<Book>>
}
export interface CategoryRepository {
  list(): Promise<RepositoryResult<Category[]>>
  create(category: Category): Promise<RepositoryResult<Category>>
  update(id: string, category: Partial<Category>): Promise<RepositoryResult<Category>>
}
export interface OrderRepository {
  list(query: ListQuery): Promise<RepositoryResult<PageResult<Order>>>
  getById(id: string): Promise<RepositoryResult<Order>>
  create(input: OrderCreateInput, idempotencyKey: string): Promise<RepositoryResult<Order>>
  updateStatus(id: string, status: OrderStatus): Promise<RepositoryResult<Order>>
  cancel(id: string, reason: string): Promise<RepositoryResult<Order>>
}
export interface PaymentRepository {
  list(query: ListQuery): Promise<RepositoryResult<PageResult<Payment>>>
  getById(id: string): Promise<RepositoryResult<Payment>>
  confirm(id: string): Promise<RepositoryResult<Payment>>
  reject(id: string, reason: string): Promise<RepositoryResult<Payment>>
}
export interface CustomerRepository {
  list(query: ListQuery): Promise<RepositoryResult<PageResult<Customer>>>
  getById(id: string): Promise<RepositoryResult<Customer>>
  update(id: string, input: Partial<CustomerInput>): Promise<RepositoryResult<Customer>>
  archive(id: string): Promise<RepositoryResult<Customer>>
}
export interface AudioRepository {
  list(query: ListQuery): Promise<RepositoryResult<PageResult<AudioBook>>>
  getById(id: string): Promise<RepositoryResult<AudioBook>>
  create(input: AudioBookInput): Promise<RepositoryResult<AudioBook>>
  update(id: string, input: Partial<AudioBookInput>): Promise<RepositoryResult<AudioBook>>
  archive(id: string): Promise<RepositoryResult<AudioBook>>
}
export interface InventoryRepository {
  list(query: ListQuery): Promise<RepositoryResult<PageResult<InventoryItem>>>
  getByBookId(bookSlug: string): Promise<RepositoryResult<InventoryItem>>
  setQuantity(bookSlug: string, quantity: number, reason: string): Promise<RepositoryResult<InventoryItem>>
  listMovements(bookSlug: string, query: ListQuery): Promise<RepositoryResult<PageResult<InventoryMovement>>>
}
export interface DeliveryRepository {
  getByOrderId(orderId: string): Promise<RepositoryResult<DeliveryInfo>>
  update(orderId: string, delivery: Partial<DeliveryInfo>): Promise<RepositoryResult<DeliveryInfo>>
}
export interface SettingsRepository {
  get(): Promise<RepositoryResult<StoreSettings>>
  update(settings: StoreSettingsInput): Promise<RepositoryResult<StoreSettings>>
  reset(): Promise<RepositoryResult<StoreSettings>>
}
export interface AuthRepository {
  getSession(): Promise<RepositoryResult<AuthSession>>
  signIn(input: { email: string; password: string }): Promise<RepositoryResult<AuthSession>>
  signOut(): Promise<RepositoryResult<null>>
}
export interface StorageRepository {
  upload(input: FileUploadInput, file: Blob): Promise<RepositoryResult<FileAsset>>
  remove(assetId: string): Promise<RepositoryResult<null>>
}

export type RepositorySet = {
  books: BookRepository
  categories: CategoryRepository
  orders: OrderRepository
  payments: PaymentRepository
  customers: CustomerRepository
  audio: AudioRepository
  inventory: InventoryRepository
  delivery: DeliveryRepository
  settings: SettingsRepository
  auth: AuthRepository
  storage: StorageRepository
}
export type RepositoryMode = 'mock' | 'production'
export function selectRepositories(mode: RepositoryMode, implementations: { mock: RepositorySet; production: RepositorySet }): RepositorySet {
  return implementations[mode]
}

/** Browser demo repository source; production adapters must implement RepositorySet on the server. */
export type MockRepositorySource = { read(): MockData; update(updater: (current: MockData) => MockData): void }

export type { AudioBook, Book, Category, CheckoutDetails, Customer, DeliveryInfo, InventoryItem, InventoryMovement, MockData, Order, Payment, StoreSettings }
