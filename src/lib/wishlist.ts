export const WISHLIST_STORAGE_KEY = 'hf_wishlist_v1';
export const WISHLIST_UPDATED_EVENT = 'wishlist:updated';

export interface WishlistItem {
  slug: string;
  title: string;
  sku: string;
  category: string;
  moq: string;
  image?: string;
  quantity: number;
  addedAt: string;
}

export type WishlistNewItem = Omit<WishlistItem, 'quantity' | 'addedAt'> & {
  quantity?: number;
};

function isBrowser(): boolean {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}

function isValidWishlistItem(raw: unknown): raw is WishlistItem {
  if (!raw || typeof raw !== 'object') return false;
  const item = raw as Record<string, unknown>;
  return (
    typeof item.slug === 'string' &&
    item.slug.trim().length > 0 &&
    typeof item.title === 'string' &&
    item.title.trim().length > 0 &&
    typeof item.sku === 'string' &&
    item.sku.trim().length > 0 &&
    typeof item.category === 'string' &&
    typeof item.moq === 'string' &&
    typeof item.quantity === 'number' &&
    Number.isInteger(item.quantity) &&
    item.quantity > 0 &&
    typeof item.addedAt === 'string' &&
    (item.image === undefined || typeof item.image === 'string')
  );
}

function dispatchWishlistUpdated(items: WishlistItem[]): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(
    new CustomEvent<{ items: WishlistItem[] }>(WISHLIST_UPDATED_EVENT, {
      detail: { items },
    }),
  );
}

export function getWishlist(): WishlistItem[] {
  if (!isBrowser()) return [];
  try {
    const raw = window.localStorage.getItem(WISHLIST_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isValidWishlistItem);
  } catch {
    return [];
  }
}

export function saveWishlist(items: WishlistItem[]): void {
  if (!isBrowser()) return;
  const validItems = items.filter(isValidWishlistItem);
  try {
    window.localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(validItems));
  } catch {
    // Ignore storage quota or private-mode exceptions gracefully
  }
  dispatchWishlistUpdated(validItems);
}

export function getWishlistCount(): number {
  return getWishlist().length;
}

export function hasInWishlist(slug: string): boolean {
  return getWishlist().some((item) => item.slug === slug);
}

export function addToWishlist(input: WishlistNewItem): WishlistItem[] {
  const items = getWishlist();
  const quantity =
    typeof input.quantity === 'number' && Number.isInteger(input.quantity) && input.quantity > 0
      ? input.quantity
      : 100;

  const existingIndex = items.findIndex((item) => item.slug === input.slug);
  if (existingIndex >= 0) {
    const updated = [...items];
    updated[existingIndex] = {
      ...updated[existingIndex],
      quantity: updated[existingIndex].quantity + quantity,
    };
    saveWishlist(updated);
    return updated;
  }

  const nextItem: WishlistItem = {
    slug: input.slug,
    title: input.title,
    sku: input.sku,
    category: input.category,
    moq: input.moq,
    ...(input.image ? { image: input.image } : {}),
    quantity,
    addedAt: new Date().toISOString(),
  };

  const nextItems = [...items, nextItem];
  saveWishlist(nextItems);
  return nextItems;
}

export function toggleWishlistItem(input: WishlistNewItem): { added: boolean; items: WishlistItem[] } {
  if (hasInWishlist(input.slug)) {
    const items = removeFromWishlist(input.slug);
    return { added: false, items };
  }
  const items = addToWishlist(input);
  return { added: true, items };
}

export function updateWishlistQuantity(slug: string, quantity: number): WishlistItem[] {
  const safeQty = Number.isFinite(quantity) ? Math.max(1, Math.round(quantity)) : 1;
  const items = getWishlist().map((item) =>
    item.slug === slug ? { ...item, quantity: safeQty } : item,
  );
  saveWishlist(items);
  return items;
}

export function removeFromWishlist(slug: string): WishlistItem[] {
  const items = getWishlist().filter((item) => item.slug !== slug);
  saveWishlist(items);
  return items;
}

export function clearWishlist(): void {
  saveWishlist([]);
}

export function subscribeWishlist(callback: (items: WishlistItem[]) => void): () => void {
  if (typeof window === 'undefined') return () => {};

  const handleCustomUpdate = (event: Event) => {
    const customEvent = event as CustomEvent<{ items?: WishlistItem[] }>;
    const items = Array.isArray(customEvent.detail?.items)
      ? customEvent.detail.items
      : getWishlist();
    callback(items);
  };

  const handleStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === WISHLIST_STORAGE_KEY) {
      callback(getWishlist());
    }
  };

  window.addEventListener(WISHLIST_UPDATED_EVENT, handleCustomUpdate);
  window.addEventListener('storage', handleStorage);

  return () => {
    window.removeEventListener(WISHLIST_UPDATED_EVENT, handleCustomUpdate);
    window.removeEventListener('storage', handleStorage);
  };
}
