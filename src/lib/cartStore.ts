export interface CartCustomization {
  recipientName?: string;
  cardMessage?: string;
  ribbonColor?: string;
  presentationType?: string;
  deliveryDate?: string;
  extraNotes?: string;
}

export interface CartItem {
  key: string;
  productId: number;
  slug: string;
  name: string;
  imageUrl: string;
  unitPrice: number;
  unitPriceModifier: number;
  variantName?: string;
  quantity: number;
  customization?: CartCustomization;
}

const STORAGE_KEY = 'kokoro_love_cart_v1';
const CART_EVENT = 'kokoro-cart-updated';
const DRAWER_EVENT = 'kokoro-cart-drawer';

export function readCart(): CartItem[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function writeCart(items: CartItem[]) {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  window.dispatchEvent(new CustomEvent(CART_EVENT, { detail: items }));
}

export function addToCart(item: Omit<CartItem, 'key'>) {
  const items = readCart();
  const key = [
    item.productId,
    item.variantName || '',
    item.customization?.recipientName || '',
    item.customization?.ribbonColor || '',
    item.customization?.presentationType || '',
    item.customization?.cardMessage || '',
  ].join('::');

  const existing = items.find((i) => i.key === key);
  if (existing) {
    existing.quantity = Math.min(99, existing.quantity + item.quantity);
  } else {
    items.push({ ...item, key });
  }
  writeCart(items);
  openCartDrawer();
}

export function updateCartQuantity(key: string, quantity: number) {
  const items = readCart();
  if (quantity <= 0) {
    writeCart(items.filter((i) => i.key !== key));
    return;
  }
  writeCart(items.map((i) => (i.key === key ? { ...i, quantity: Math.min(99, quantity) } : i)));
}

export function removeFromCart(key: string) {
  writeCart(readCart().filter((i) => i.key !== key));
}

export function clearCart() {
  writeCart([]);
}

export function getCartCount(items: CartItem[]): number {
  return items.reduce((sum, i) => sum + i.quantity, 0);
}

export function getCartSubtotal(items: CartItem[]): number {
  return Number(items.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0).toFixed(2));
}

export function subscribeCart(listener: (items: CartItem[]) => void): () => void {
  if (typeof window === 'undefined') return () => {};
  const handler = () => listener(readCart());
  window.addEventListener(CART_EVENT, handler);
  window.addEventListener('storage', handler);
  return () => {
    window.removeEventListener(CART_EVENT, handler);
    window.removeEventListener('storage', handler);
  };
}

export function openCartDrawer() {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(DRAWER_EVENT, { detail: { open: true } }));
}

export function closeCartDrawer() {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(DRAWER_EVENT, { detail: { open: false } }));
}

export function subscribeCartDrawer(listener: (open: boolean) => void): () => void {
  if (typeof window === 'undefined') return () => {};
  const handler = (e: Event) => {
    const custom = e as CustomEvent<{ open: boolean }>;
    listener(Boolean(custom.detail?.open));
  };
  window.addEventListener(DRAWER_EVENT, handler);
  return () => window.removeEventListener(DRAWER_EVENT, handler);
}
