import { z } from 'zod'

export const BookInputSchema = z.object({
  slug: z.string().trim().min(1).max(120),
  title: z.string().trim().min(1).max(160),
  author: z.string().trim().min(1).max(120),
  authorIds: z.array(z.string().trim().min(1)).min(1),
  price: z.number().finite().nonnegative(),
  currency: z.literal('MNT').default('MNT'),
  category: z.string().trim().min(1).max(80),
  categoryIds: z.array(z.string().trim().min(1)).min(1),
  cover: z.string().trim().min(1),
  description: z.string().max(2000),
  status: z.enum(['active', 'archived']),
})

export const CheckoutInputSchema = z.object({
  name: z.string().trim().min(2, 'Овог нэрээ оруулна уу.').max(100),
  phone: z.string().trim().min(8, 'Утасны дугаар буруу байна.').max(20).refine(value => value.replace(/\D/g, '').length >= 8, 'Утасны дугаар дор хаяж 8 оронтой байна.'),
  email: z.string().trim().email('Имэйл хаягаа зөв оруулна уу.').max(160),
  city: z.string().trim().max(100).optional().default(''),
  district: z.string().trim().max(100).optional().default(''),
  address: z.string().trim().max(300).optional().default(''),
  note: z.string().trim().max(500),
  receiptReference: z.string().trim().max(120).optional().default(''),
})

export const PaymentReportSchema = z.object({
  orderId: z.string().trim().min(1).max(60),
  receiptReference: z.string().trim().max(120).optional().default(''),
})

export const QpayRequestSchema = z.object({ orderId: z.string().trim().max(60).regex(/^#?NOM-[\w-]+$/) })

export const CustomerInputSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(160),
  phone: z.string().trim().min(8).max(20),
})

export const AudioBookInputSchema = z.object({
  id: z.string().trim().min(1),
  bookSlug: z.string().nullable(),
  title: z.string().trim().min(1).max(160),
  author: z.string().trim().min(1).max(120),
  authorIds: z.array(z.string().trim().min(1)).min(1),
  category: z.string().trim().min(1).max(80),
  categoryIds: z.array(z.string().trim().min(1)).min(1),
  durationMinutes: z.number().int().positive().max(10000),
  price: z.number().finite().nonnegative(),
  currency: z.literal('MNT'),
  cover: z.string().trim().min(1),
  status: z.enum(['draft', 'published']),
  file: z.object({ name: z.string(), size: z.number().nonnegative(), type: z.string() }).nullable(),
})

export const StoreSettingsInputSchema = z.object({
  storeName: z.string().trim().min(1).max(120),
  contactEmail: z.string().trim().email().max(160),
  phone: z.string().trim().min(8).max(20),
  address: z.string().trim().min(1).max(200),
  deliveryFee: z.number().finite().nonnegative(),
  freeDeliveryThreshold: z.number().finite().nonnegative(),
  currency: z.literal('MNT'),
  paymentInstructions: z.string().trim().max(1000),
  bankName: z.string().trim().max(100),
  bankAccountName: z.string().trim().max(120),
  bankAccountNumber: z.string().trim().max(50),
  paymentQrImage: z.string().trim().max(500),
  notifyNewOrders: z.boolean(),
  notifyPayments: z.boolean(),
})

export type CheckoutInput = z.infer<typeof CheckoutInputSchema>
export type BookInput = z.infer<typeof BookInputSchema>
export type CustomerInput = z.infer<typeof CustomerInputSchema>
export type AudioBookInput = z.infer<typeof AudioBookInputSchema>
export type StoreSettingsInput = z.infer<typeof StoreSettingsInputSchema>
