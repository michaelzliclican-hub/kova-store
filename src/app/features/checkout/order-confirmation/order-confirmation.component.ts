import { DatePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { formatMoney } from '../../../core/config/store.config';
import { OrderService } from '../../../core/services/order.service';

@Component({
  selector: 'app-order-confirmation',
  standalone: true,
  imports: [RouterLink, DatePipe],
  template: `
    <div class="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
      @if (!order()) {
        <div class="bg-surface border border-border rounded-2xl p-10 text-center space-y-4">
          <h1 class="font-serif text-3xl text-ink">Order Not Found</h1>
          <p class="text-sm text-muted">We couldn't locate that order receipt.</p>
          <a routerLink="/catalog" class="inline-block px-6 py-2.5 rounded-full bg-stone-900 text-white text-sm font-medium">
            Continue Shopping
          </a>
        </div>
      } @else {
        <div class="bg-surface border border-border rounded-2xl p-8 sm:p-10 space-y-8">
          <div class="space-y-2 border-b border-border pb-6">
            <div class="inline-flex items-center gap-2 text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-full">
              <span>✓ Payment Confirmed</span>
            </div>
            <h1 class="font-serif text-3xl sm:text-4xl text-ink pt-1">
              Thank you for your order
            </h1>
            <p class="text-sm text-muted">
              Order <span class="font-semibold text-ink">{{ order()!.orderNumber }}</span> · Placed on
              {{ order()!.createdAt | date: 'mediumDate' }}. A receipt has been sent to
              <span class="text-ink">{{ order()!.customerEmail }}</span>.
            </p>
          </div>

          <!-- Items -->
          <div class="space-y-4">
            <h2 class="text-xs uppercase tracking-wider font-semibold text-muted">Items Ordered</h2>
            @for (item of order()!.items; track item.id) {
              <div class="flex items-center justify-between gap-4 py-2 border-b border-border/70 last:border-b-0">
                <div>
                  <p class="text-sm font-medium text-ink">{{ item.productName }}</p>
                  <p class="text-xs text-muted">{{ item.variantLabel }} · Qty {{ item.quantity }}</p>
                </div>
                <span class="text-sm font-medium text-ink">
                  {{ formatMoney(item.unitPriceCents * item.quantity) }}
                </span>
              </div>
            }
          </div>

          <!-- Totals & Shipping -->
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-2 border-t border-border">
            <div class="space-y-1 text-sm">
              <h3 class="text-xs uppercase tracking-wider font-semibold text-muted mb-2">Shipping To</h3>
              <p class="font-medium text-ink">{{ order()!.shippingAddress.fullName }}</p>
              <p class="text-muted">{{ order()!.shippingAddress.line1 }}</p>
              <p class="text-muted">
                {{ order()!.shippingAddress.city }}, {{ order()!.shippingAddress.state }}
                {{ order()!.shippingAddress.postalCode }}
              </p>
              <p class="text-muted">{{ order()!.shippingAddress.country }}</p>
            </div>

            <div class="space-y-1.5 text-sm">
              <h3 class="text-xs uppercase tracking-wider font-semibold text-muted mb-2">Summary</h3>
              <div class="flex justify-between text-muted">
                <span>Subtotal</span>
                <span>{{ formatMoney(order()!.subtotalCents) }}</span>
              </div>
              <div class="flex justify-between text-muted">
                <span>Shipping</span>
                <span>{{ order()!.shippingCents === 0 ? 'Complimentary' : formatMoney(order()!.shippingCents) }}</span>
              </div>
              <div class="flex justify-between font-semibold text-ink pt-2 border-t border-border">
                <span>Total Paid</span>
                <span>{{ formatMoney(order()!.totalCents) }}</span>
              </div>
            </div>
          </div>

          <div class="flex flex-wrap gap-3 pt-4">
            <a
              routerLink="/account"
              class="px-6 py-2.5 rounded-full bg-stone-900 text-white text-sm font-medium hover:bg-stone-800 transition-colors"
            >
              View Order History
            </a>
            <a
              routerLink="/catalog"
              class="px-6 py-2.5 rounded-full border border-border text-ink text-sm font-medium hover:border-stone-900 transition-colors"
            >
              Continue Shopping
            </a>
          </div>
        </div>
      }
    </div>
  `,
})
export class OrderConfirmationComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly orderService = inject(OrderService);

  readonly formatMoney = formatMoney;
  private readonly orderId = signal<string>('');
  readonly order = computed(() => this.orderService.getOrderById(this.orderId()));

  constructor() {
    this.route.paramMap.subscribe((params) => {
      this.orderId.set(params.get('id') ?? '');
    });
  }
}
