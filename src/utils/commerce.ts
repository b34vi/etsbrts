import { getItemById } from '../data/items';

export interface CartEntry {
  id: string;
  quantity: number;
}

export interface OrderItem {
  id: string;
  name: string;
  unitPrice: string;
  quantity: number;
  lineTotal: number;
}

export interface OrderRecord {
  id: string;
  name: string;
  phone: string;
  address: string;
  items: OrderItem[];
  total: number;
  placedAt: string;
}

export const CART_STORAGE_KEY = 'ets-brts-cart';
export const ORDER_STORAGE_KEY = 'ets-brts-order';
export const MIN_ITEM_QTY = 1;
export const MAX_ITEM_QTY = 9;

export function parsePhpPrice(price: string): number {
  const num = Number(price.replace(/[^0-9.]/g, ''));
  return Number.isFinite(num) ? num : 0;
}

export function formatPhp(amount: number): string {
  return `₱${amount.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function clampQuantity(qty: number): number {
  return Math.max(MIN_ITEM_QTY, Math.min(MAX_ITEM_QTY, Math.round(qty)));
}

export function loadStoredCart(): CartEntry[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (entry): entry is CartEntry =>
          Boolean(entry) &&
          typeof entry.id === 'string' &&
          typeof entry.quantity === 'number' &&
          Number.isFinite(entry.quantity) &&
          entry.quantity >= 1 &&
          Boolean(getItemById(entry.id))
      )
      .map((entry) => ({
        id: entry.id,
        quantity: clampQuantity(entry.quantity),
      }));
  } catch {
    return [];
  }
}

export function saveStoredCart(cart: CartEntry[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
  } catch {
    // Ignore storage quota or privacy mode errors
  }
}

export function generateOrderId(): string {
  const digits = Math.floor(Math.random() * 10000)
    .toString()
    .padStart(4, '0');
  return `ETS-${digits}`;
}

export function loadStoredOrder(): OrderRecord | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(ORDER_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (
      !parsed ||
      typeof parsed.id !== 'string' ||
      typeof parsed.name !== 'string' ||
      typeof parsed.phone !== 'string' ||
      typeof parsed.address !== 'string' ||
      !Array.isArray(parsed.items) ||
      typeof parsed.total !== 'number' ||
      typeof parsed.placedAt !== 'string'
    ) {
      return null;
    }
    return parsed as OrderRecord;
  } catch {
    return null;
  }
}

export function saveStoredOrder(order: OrderRecord): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(ORDER_STORAGE_KEY, JSON.stringify(order));
  } catch {
    // Ignore storage quota or privacy mode errors
  }
}
