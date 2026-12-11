import { Injectable, computed, effect, signal } from '@angular/core';
import { STORE_CONFIG } from '../config/store.config';
import { CartItem } from '../models/cart.model';
import { Product, ProductVariant } from '../models/product.model';

const CART_STORAGE_KEY = 'kova_cart_items_v1';

@Injectable({
  providedIn: 'root',
})
export class CartService {
  private readonly _items = signal<CartItem[]>(this.readStorage());
  private readonly _isDrawerOpen = signal<boolean>(false);

  readonly items = this._items.asReadonly();
  readonly isDrawerOpen = this._isDrawerOpen.asReadonly();

  readonly itemCount = computed(() =>
    this._items().reduce((sum, item) => sum + item.quantity, 0)
  );

  readonly subtotalCents = computed(() =>
    this._items().reduce((sum, item) => sum + item.unitPriceCents * item.quantity, 0)
  );

  readonly shippingCents = computed(() => {
    const subtotal = this.subtotalCents();
    if (subtotal === 0) return 0;
    return subtotal >= STORE_CONFIG.freeShippingThresholdCents
      ? 0
      : STORE_CONFIG.flatShippingCents;
  });

  readonly totalCents = computed(() => this.subtotalCents() + this.shippingCents());

  readonly remainingForFreeShippingCents = computed(() =>
    Math.max(0, STORE_CONFIG.freeShippingThresholdCents - this.subtotalCents())
  );

  readonly freeShippingProgressPercent = computed(() =>
    Math.min(
      100,
      Math.round((this.subtotalCents() / STORE_CONFIG.freeShippingThresholdCents) * 100)
    )
  );

  constructor() {
    effect(() => {
      this.writeStorage(this._items());
    });
  }

  openDrawer(): void {
    this._isDrawerOpen.set(true);
  }

  closeDrawer(): void {
    this._isDrawerOpen.set(false);
  }

  toggleDrawer(): void {
    this._isDrawerOpen.update((v) => !v);
  }

  addItem(product: Product, variant: ProductVariant, quantity = 1): { added: boolean; message?: string } {
    if (variant.stockQuantity <= 0) {
      return { added: false, message: 'This variant is currently out of stock.' };
    }

    const existing = this._items().find((item) => item.variantId === variant.id);
    if (existing) {
      const nextQty = Math.min(variant.stockQuantity, existing.quantity + quantity);
      if (nextQty === existing.quantity) {
        return {
          added: false,
          message: `Maximum available stock (${variant.stockQuantity}) already in bag.`,
        };
      }
      this._items.update((list) =>
        list.map((item) =>
          item.variantId === variant.id
            ? { ...item, quantity: nextQty, maxStock: variant.stockQuantity }
            : item
        )
      );
      return { added: true };
    }

    const clampedQty = Math.min(variant.stockQuantity, Math.max(1, quantity));
    const newItem: CartItem = {
      variantId: variant.id,
      productId: product.id,
      productSlug: product.slug,
      productName: product.name,
      imageUrl: product.images[0] ?? '',
      sku: variant.sku,
      size: variant.size,
      colorName: variant.colorName,
      colorHex: variant.colorHex,
      unitPriceCents: variant.priceCents,
      quantity: clampedQty,
      maxStock: variant.stockQuantity,
    };

    this._items.update((list) => [...list, newItem]);
    return { added: true };
  }

  updateQuantity(variantId: string, quantity: number): void {
    if (quantity <= 0) {
      this.removeItem(variantId);
      return;
    }

    this._items.update((list) =>
      list.map((item) =>
        item.variantId === variantId
          ? { ...item, quantity: Math.min(item.maxStock, quantity) }
          : item
      )
    );
  }

  removeItem(variantId: string): void {
    this._items.update((list) => list.filter((item) => item.variantId !== variantId));
  }

  clear(): void {
    this._items.set([]);
  }

  private readStorage(): CartItem[] {
    try {
      const raw = localStorage.getItem(CART_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as CartItem[]) : [];
    } catch {
      return [];
    }
  }

  private writeStorage(items: CartItem[]): void {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
    } catch {
      // ignore storage errors
    }
  }
}
