import type { CartItem } from '@/lib/mock-data'

export function parseCart(value: unknown): CartItem[] {
  const values = Array.isArray(value)
    ? value
    : value && typeof value === 'object'
      ? Object.values(value)
      : []
  return values.filter((item): item is CartItem => Boolean(
    item
    && typeof item === 'object'
    && 'bookSlug' in item
    && typeof item.bookSlug === 'string'
    && 'quantity' in item
    && typeof item.quantity === 'number'
    && Number.isInteger(item.quantity)
    && item.quantity > 0,
  ))
}
