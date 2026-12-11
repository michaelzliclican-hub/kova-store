import { DatePipe, TitleCasePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { formatMoney } from '../../core/config/store.config';
import { Order, OrderStatus } from '../../core/models/order.model';
import { OrderService } from '../../core/services/order.service';
import { ToastService } from '../../core/services/toast.service';

@Component({
  selector: 'app-admin-orders',
  standalone: true,
  imports: [FormsModule, DatePipe, TitleCasePipe],
  template: `
    <div class="space-y-6">
      <div class="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p class="text-xs uppercase tracking-[0.2em] text-muted">Fulfillment</p>
          <h1 class="font-serif text-3xl text-ink mt-1">Orders</h1>
        </div>

        <select
          [ngModel]="statusFilter()"
          (ngModelChange)="statusFilter.set($event)"
          class="px-4 py-2 text-xs font-medium rounded-full border border-border bg-surface text-ink"
        >
          <option value="all">All Statuses</option>
          @for (s of statuses; track s) {
            <option [value]="s">{{ s | titlecase }}</option>
          }
        </select>
      </div>

      <div class="space-y-4">
        @for (order of filteredOrders(); track order.id) {
          <div class="bg-surface border border-border rounded-2xl p-6 space-y-4">
            <div class="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-border">
              <div class="flex flex-wrap items-center gap-6">
                <div>
                  <p class="text-xs text-muted">Order</p>
                  <p class="text-sm font-semibold text-ink">{{ order.orderNumber }}</p>
                </div>
                <div>
                  <p class="text-xs text-muted">Customer</p>
                  <p class="text-sm text-ink">{{ order.shippingAddress.fullName }} ({{ order.customerEmail }})</p>
                </div>
                <div>
                  <p class="text-xs text-muted">Placed</p>
                  <p class="text-sm text-muted">{{ order.createdAt | date: 'mediumDate' }}</p>
                </div>
                <div>
                  <p class="text-xs text-muted">Total</p>
                  <p class="text-sm font-semibold text-ink">{{ formatMoney(order.totalCents) }}</p>
                </div>
              </div>

              <div class="flex items-center gap-2">
                <label class="text-xs text-muted">Status:</label>
                <select
                  [ngModel]="order.status"
                  (ngModelChange)="changeStatus(order, $event)"
                  class="px-3 py-1.5 rounded-lg border border-border bg-canvas text-xs font-medium text-ink cursor-pointer"
                >
                  @for (s of statuses; track s) {
                    <option [value]="s">{{ s | titlecase }}</option>
                  }
                </select>
              </div>
            </div>

            <div class="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div class="space-y-1.5">
                <p class="font-semibold uppercase tracking-wider text-muted">Line Items</p>
                @for (item of order.items; track item.id) {
                  <div class="flex justify-between text-ink">
                    <span>{{ item.productName }} ({{ item.variantLabel }}) × {{ item.quantity }}</span>
                    <span class="font-medium">{{ formatMoney(item.unitPriceCents * item.quantity) }}</span>
                  </div>
                }
              </div>

              <div class="space-y-1 text-muted">
                <p class="font-semibold uppercase tracking-wider text-muted">Shipping Address</p>
                <p class="text-ink">{{ order.shippingAddress.fullName }}</p>
                <p>{{ order.shippingAddress.line1 }}</p>
                <p>
                  {{ order.shippingAddress.city }}, {{ order.shippingAddress.state }}
                  {{ order.shippingAddress.postalCode }} · {{ order.shippingAddress.country }}
                </p>
              </div>
            </div>
          </div>
        } @empty {
          <div class="bg-surface border border-border rounded-2xl p-10 text-center text-sm text-muted">
            No orders match this status filter.
          </div>
        }
      </div>
    </div>
  `,
})
export class AdminOrdersComponent {
  private readonly orderService = inject(OrderService);
  private readonly toast = inject(ToastService);

  readonly formatMoney = formatMoney;
  readonly statuses: OrderStatus[] = ['pending', 'paid', 'shipped', 'delivered', 'cancelled'];
  readonly statusFilter = signal<string>('all');

  readonly filteredOrders = computed(() => {
    const f = this.statusFilter();
    const list = this.orderService.orders();
    return f === 'all' ? list : list.filter((o) => o.status === f);
  });

  async changeStatus(order: Order, nextStatus: OrderStatus): Promise<void> {
    const res = await this.orderService.updateOrderStatus(order.id, nextStatus);
    if (res.error) {
      this.toast.show(res.error, 'error');
    } else {
      this.toast.show(`Order ${order.orderNumber} marked as ${nextStatus}`, 'success');
    }
  }
}
