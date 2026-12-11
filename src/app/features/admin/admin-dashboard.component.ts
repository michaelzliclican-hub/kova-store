import { DatePipe, TitleCasePipe } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { formatMoney } from '../../core/config/store.config';
import { OrderService } from '../../core/services/order.service';
import { ProductService } from '../../core/services/product.service';

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [RouterLink, DatePipe, TitleCasePipe],
  template: `
    <div class="space-y-8">
      <div class="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p class="text-xs uppercase tracking-[0.2em] text-muted">Overview</p>
          <h1 class="font-serif text-3xl text-ink mt-1">Store Performance</h1>
        </div>
        <a
          routerLink="/admin/products"
          class="px-4 py-2 rounded-full bg-stone-900 text-white text-xs font-medium hover:bg-stone-800"
        >
          Manage Catalog
        </a>
      </div>

      <!-- KPI Grid -->
      <div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div class="bg-surface border border-border rounded-2xl p-5 space-y-1">
          <p class="text-xs text-muted">Total Revenue</p>
          <p class="text-2xl font-semibold text-ink">
            {{ formatMoney(orderService.totalRevenueCents()) }}
          </p>
        </div>
        <div class="bg-surface border border-border rounded-2xl p-5 space-y-1">
          <p class="text-xs text-muted">Total Orders</p>
          <p class="text-2xl font-semibold text-ink">{{ orderService.orders().length }}</p>
        </div>
        <div class="bg-surface border border-border rounded-2xl p-5 space-y-1">
          <p class="text-xs text-muted">Active Products</p>
          <p class="text-2xl font-semibold text-ink">{{ productService.activeProducts().length }}</p>
        </div>
        <div class="bg-surface border border-border rounded-2xl p-5 space-y-1">
          <p class="text-xs text-muted">Low-Stock Variants (≤ 3)</p>
          <p class="text-2xl font-semibold" [class.text-amber-700]="productService.lowStockVariants().length > 0">
            {{ productService.lowStockVariants().length }}
          </p>
        </div>
      </div>

      <!-- Low Stock Alerts -->
      @if (productService.lowStockVariants().length > 0) {
        <section class="bg-surface border border-border rounded-2xl p-6 space-y-4">
          <div class="flex items-center justify-between">
            <h2 class="text-sm font-semibold text-ink">Low-Stock Inventory Alerts</h2>
            <a routerLink="/admin/products" class="text-xs text-muted underline">Restock</a>
          </div>
          <div class="divide-y divide-border">
            @for (alert of productService.lowStockVariants().slice(0, 6); track alert.variant.id) {
              <div class="py-2.5 flex items-center justify-between text-sm">
                <div>
                  <span class="font-medium text-ink">{{ alert.product.name }}</span>
                  <span class="text-xs text-muted ml-2">
                    {{ alert.variant.colorName }} / {{ alert.variant.size }} ({{ alert.variant.sku }})
                  </span>
                </div>
                <span
                  class="px-2.5 py-0.5 rounded-full text-xs font-medium"
                  [class.bg-red-50]="alert.variant.stockQuantity === 0"
                  [class.text-red-700]="alert.variant.stockQuantity === 0"
                  [class.bg-amber-50]="alert.variant.stockQuantity > 0"
                  [class.text-amber-800]="alert.variant.stockQuantity > 0"
                >
                  {{ alert.variant.stockQuantity === 0 ? 'Out of stock' : alert.variant.stockQuantity + ' left' }}
                </span>
              </div>
            }
          </div>
        </section>
      }

      <!-- Recent Orders -->
      <section class="bg-surface border border-border rounded-2xl p-6 space-y-4">
        <div class="flex items-center justify-between">
          <h2 class="text-sm font-semibold text-ink">Recent Orders</h2>
          <a routerLink="/admin/orders" class="text-xs text-muted underline">View all</a>
        </div>

        <div class="overflow-x-auto">
          <table class="w-full text-left text-sm">
            <thead>
              <tr class="border-b border-border text-xs text-muted">
                <th class="pb-3 font-medium">Order</th>
                <th class="pb-3 font-medium">Customer</th>
                <th class="pb-3 font-medium">Date</th>
                <th class="pb-3 font-medium">Status</th>
                <th class="pb-3 font-medium text-right">Total</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-border">
              @for (order of recentOrders(); track order.id) {
                <tr>
                  <td class="py-3 font-medium text-ink">{{ order.orderNumber }}</td>
                  <td class="py-3 text-muted">{{ order.customerEmail }}</td>
                  <td class="py-3 text-muted">{{ order.createdAt | date: 'shortDate' }}</td>
                  <td class="py-3">
                    <span class="px-2.5 py-0.5 rounded-full text-xs bg-stone-100 text-ink border border-border">
                      {{ order.status | titlecase }}
                    </span>
                  </td>
                  <td class="py-3 text-right font-medium text-ink">{{ formatMoney(order.totalCents) }}</td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      </section>
    </div>
  `,
})
export class AdminDashboardComponent {
  readonly orderService = inject(OrderService);
  readonly productService = inject(ProductService);
  readonly formatMoney = formatMoney;

  readonly recentOrders = computed(() => this.orderService.orders().slice(0, 5));
}
