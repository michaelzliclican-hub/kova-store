import { A11yModule } from '@angular/cdk/a11y';
import { Component, HostListener, inject } from '@angular/core';
import { Router } from '@angular/router';
import { formatMoney } from '../../core/config/store.config';
import { CartService } from '../../core/services/cart.service';

@Component({
  selector: 'app-cart-drawer',
  standalone: true,
  imports: [A11yModule],
  template: `
    @if (cart.isDrawerOpen()) {
      <div class="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label="Shopping bag">
        <!-- Backdrop -->
        <div
          class="fixed inset-0 bg-stone-950/45 backdrop-blur-[2px] transition-opacity"
          (click)="cart.closeDrawer()"
        ></div>

        <!-- Drawer Panel -->
        <aside
          cdkTrapFocus
          [cdkTrapFocusAutoCapture]="true"
          class="relative z-10 w-full max-w-md bg-surface h-full shadow-2xl flex flex-col border-l border-border"
        >
          <!-- Header -->
          <div class="px-6 py-5 border-b border-border flex items-center justify-between">
            <div>
              <h2 class="text-base font-semibold tracking-tight text-ink">
                Shopping Bag ({{ cart.itemCount() }})
              </h2>
            </div>
            <button
              type="button"
              (click)="cart.closeDrawer()"
              class="p-1.5 rounded-md text-muted hover:text-ink hover:bg-stone-100 transition-colors cursor-pointer"
              aria-label="Close bag"
            >
              <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.75">
                <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          <!-- Free shipping meter -->
          @if (cart.items().length > 0) {
            <div class="px-6 py-3 bg-canvas border-b border-border">
              <div class="text-xs text-muted mb-1.5">
                @if (cart.remainingForFreeShippingCents() > 0) {
                  Add <span class="font-semibold text-ink">{{ formatMoney(cart.remainingForFreeShippingCents()) }}</span> more for complimentary shipping
                } @else {
                  <span class="font-medium text-emerald-700">You've unlocked complimentary shipping.</span>
                }
              </div>
              <div class="h-1.5 w-full rounded-full bg-stone-200 overflow-hidden">
                <div
                  class="h-full bg-stone-900 transition-all duration-300"
                  [style.width.%]="cart.freeShippingProgressPercent()"
                ></div>
              </div>
            </div>
          }

          <!-- Items -->
          <div class="flex-1 overflow-y-auto px-6 py-5 space-y-5">
            @if (cart.items().length === 0) {
              <div class="h-full flex flex-col items-center justify-center text-center py-12 space-y-4">
                <div class="w-12 h-12 rounded-full bg-canvas border border-border flex items-center justify-center text-muted">
                  <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.5">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M15.75 10.5V6a3.75 3.75 0 10-7.5 0v4.5m11.356-1.993l1.263 12c.07.665-.45 1.243-1.119 1.243H4.25a1.125 1.125 0 01-1.12-1.243l1.264-12A1.125 1.125 0 015.513 7.5h12.974c.576 0 1.059.435 1.119 1.007z" />
                  </svg>
                </div>
                <div>
                  <p class="text-sm font-medium text-ink">Your bag is empty</p>
                  <p class="text-xs text-muted mt-1">Explore our seasonal outerwear, knitwear, and everyday essentials.</p>
                </div>
                <button
                  type="button"
                  (click)="browseCatalog()"
                  class="px-5 py-2.5 text-xs font-medium uppercase tracking-wider bg-stone-900 text-white rounded-full hover:bg-stone-800 transition-colors cursor-pointer"
                >
                  Browse Collection
                </button>
              </div>
            } @else {
              @for (item of cart.items(); track item.variantId) {
                <div class="flex gap-4 pb-5 border-b border-border last:border-b-0">
                  <img
                    [src]="item.imageUrl"
                    [alt]="item.productName"
                    class="w-20 h-24 object-cover rounded-lg bg-stone-100 border border-border shrink-0"
                  />
                  <div class="flex-1 min-w-0 flex flex-col justify-between">
                    <div>
                      <div class="flex items-start justify-between gap-2">
                        <h3 class="text-sm font-medium text-ink leading-snug truncate">
                          {{ item.productName }}
                        </h3>
                        <button
                          type="button"
                          (click)="cart.removeItem(item.variantId)"
                          class="text-xs text-muted hover:text-red-600 transition-colors cursor-pointer shrink-0"
                        >
                          Remove
                        </button>
                      </div>
                      <div class="mt-1 flex items-center gap-2 text-xs text-muted">
                        <span
                          class="w-3 h-3 rounded-full border border-stone-300 inline-block"
                          [style.background-color]="item.colorHex"
                        ></span>
                        <span>{{ item.colorName }}</span>
                        <span>·</span>
                        <span>Size {{ item.size }}</span>
                      </div>
                    </div>

                    <div class="flex items-center justify-between mt-3">
                      <div class="inline-flex items-center border border-border rounded-full bg-canvas">
                        <button
                          type="button"
                          (click)="cart.updateQuantity(item.variantId, item.quantity - 1)"
                          class="w-7 h-7 flex items-center justify-center text-ink hover:bg-stone-200/60 rounded-l-full cursor-pointer"
                          aria-label="Decrease quantity"
                        >
                          −
                        </button>
                        <span class="w-7 text-center text-xs font-medium">{{ item.quantity }}</span>
                        <button
                          type="button"
                          (click)="cart.updateQuantity(item.variantId, item.quantity + 1)"
                          [disabled]="item.quantity >= item.maxStock"
                          class="w-7 h-7 flex items-center justify-center text-ink hover:bg-stone-200/60 rounded-r-full disabled:opacity-35 cursor-pointer"
                          aria-label="Increase quantity"
                        >
                          +
                        </button>
                      </div>

                      <div class="text-sm font-medium text-ink">
                        {{ formatMoney(item.unitPriceCents * item.quantity) }}
                      </div>
                    </div>
                  </div>
                </div>
              }
            }
          </div>

          <!-- Footer Summary -->
          @if (cart.items().length > 0) {
            <div class="border-t border-border px-6 py-5 bg-canvas space-y-3">
              <div class="space-y-1.5 text-sm">
                <div class="flex justify-between text-muted">
                  <span>Subtotal</span>
                  <span>{{ formatMoney(cart.subtotalCents()) }}</span>
                </div>
                <div class="flex justify-between text-muted">
                  <span>Shipping</span>
                  <span>{{ cart.shippingCents() === 0 ? 'Complimentary' : formatMoney(cart.shippingCents()) }}</span>
                </div>
                <div class="flex justify-between font-semibold text-ink pt-2 border-t border-border">
                  <span>Estimated Total</span>
                  <span>{{ formatMoney(cart.totalCents()) }}</span>
                </div>
              </div>

              <button
                type="button"
                (click)="goToCheckout()"
                class="w-full py-3 px-4 rounded-full bg-stone-900 text-white text-sm font-medium hover:bg-stone-800 transition-colors cursor-pointer"
              >
                Proceed to Checkout
              </button>
            </div>
          }
        </aside>
      </div>
    }
  `,
})
export class CartDrawerComponent {
  readonly cart = inject(CartService);
  private readonly router = inject(Router);
  readonly formatMoney = formatMoney;

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.cart.isDrawerOpen()) {
      this.cart.closeDrawer();
    }
  }

  browseCatalog(): void {
    this.cart.closeDrawer();
    this.router.navigate(['/catalog']);
  }

  goToCheckout(): void {
    this.cart.closeDrawer();
    this.router.navigate(['/checkout']);
  }
}
