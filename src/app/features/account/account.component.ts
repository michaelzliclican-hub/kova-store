import { DatePipe, TitleCasePipe } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { formatMoney } from '../../core/config/store.config';
import { AuthService } from '../../core/services/auth.service';
import { OrderService } from '../../core/services/order.service';
import { ToastService } from '../../core/services/toast.service';

@Component({
  selector: 'app-account',
  standalone: true,
  imports: [RouterLink, DatePipe, TitleCasePipe],
  template: `
    <div class="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-10">
      <!-- Profile Header -->
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-border">
        <div>
          <p class="text-xs uppercase tracking-[0.2em] text-muted">Customer Account</p>
          <h1 class="font-serif text-3xl text-ink mt-1">
            {{ auth.currentUser()?.fullName }}
          </h1>
          <p class="text-sm text-muted">{{ auth.currentUser()?.email }}</p>
        </div>

        <div class="flex items-center gap-3">
          @if (auth.isAdmin()) {
            <a
              routerLink="/admin"
              class="px-4 py-2 rounded-full bg-stone-900 text-white text-xs font-medium hover:bg-stone-800"
            >
              Open Admin Dashboard
            </a>
          }
          <button
            type="button"
            (click)="signOut()"
            class="px-4 py-2 rounded-full border border-border bg-surface text-xs font-medium text-ink hover:border-stone-900 cursor-pointer"
          >
            Sign Out
          </button>
        </div>
      </div>

      <!-- Order History -->
      <section class="space-y-4">
        <h2 class="text-sm font-semibold uppercase tracking-wider text-ink">
          Order History ({{ userOrders().length }})
        </h2>

        @if (userOrders().length === 0) {
          <div class="bg-surface border border-border rounded-2xl p-10 text-center space-y-3">
            <p class="text-sm font-medium text-ink">No orders yet</p>
            <p class="text-xs text-muted">When you complete a purchase, your receipts and tracking statuses will appear here.</p>
            <a routerLink="/catalog" class="inline-block mt-2 px-5 py-2 rounded-full bg-stone-900 text-white text-xs font-medium">
              Start Shopping
            </a>
          </div>
        } @else {
          <div class="space-y-4">
            @for (order of userOrders(); track order.id) {
              <div class="bg-surface border border-border rounded-2xl p-6 space-y-4">
                <div class="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-border">
                  <div class="flex items-center gap-4">
                    <div>
                      <p class="text-xs text-muted">Order</p>
                      <p class="text-sm font-semibold text-ink">{{ order.orderNumber }}</p>
                    </div>
                    <div>
                      <p class="text-xs text-muted">Date</p>
                      <p class="text-sm text-ink">{{ order.createdAt | date: 'mediumDate' }}</p>
                    </div>
                    <div>
                      <p class="text-xs text-muted">Total</p>
                      <p class="text-sm font-semibold text-ink">{{ formatMoney(order.totalCents) }}</p>
                    </div>
                  </div>

                  <span
                    class="px-3 py-1 rounded-full text-xs font-medium border"
                    [class.bg-emerald-50]="order.status === 'delivered' || order.status === 'paid'"
                    [class.text-emerald-800]="order.status === 'delivered' || order.status === 'paid'"
                    [class.border-emerald-200]="order.status === 'delivered' || order.status === 'paid'"
                    [class.bg-blue-50]="order.status === 'shipped'"
                    [class.text-blue-800]="order.status === 'shipped'"
                    [class.border-blue-200]="order.status === 'shipped'"
                    [class.bg-amber-50]="order.status === 'pending'"
                    [class.text-amber-800]="order.status === 'pending'"
                    [class.border-amber-200]="order.status === 'pending'"
                    [class.bg-red-50]="order.status === 'cancelled'"
                    [class.text-red-700]="order.status === 'cancelled'"
                    [class.border-red-200]="order.status === 'cancelled'"
                  >
                    {{ order.status | titlecase }}
                  </span>
                </div>

                <div class="space-y-2">
                  @for (item of order.items; track item.id) {
                    <div class="flex items-center justify-between text-sm">
                      <span class="text-ink">
                        {{ item.productName }}
                        <span class="text-muted text-xs">({{ item.variantLabel }} × {{ item.quantity }})</span>
                      </span>
                      <span class="text-ink font-medium">{{ formatMoney(item.unitPriceCents * item.quantity) }}</span>
                    </div>
                  }
                </div>
              </div>
            }
          </div>
        }
      </section>
    </div>
  `,
})
export class AccountComponent {
  readonly auth = inject(AuthService);
  private readonly orderService = inject(OrderService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);

  readonly formatMoney = formatMoney;
  readonly userOrders = computed(() => this.orderService.getOrdersForCurrentUser());

  async signOut(): Promise<void> {
    await this.auth.signOut();
    this.toast.show('Signed out', 'info');
    this.router.navigate(['/']);
  }
}
