import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { formatMoney } from '../../core/config/store.config';
import { Product } from '../../core/models/product.model';

@Component({
  selector: 'app-product-card',
  standalone: true,
  imports: [RouterLink],
  template: `
    <a
      [routerLink]="['/product', product().slug]"
      class="group block space-y-3"
    >
      <div class="relative aspect-[3/4] overflow-hidden rounded-xl bg-stone-200/60 border border-border/70">
        <img
          [src]="product().images[0]"
          [alt]="product().name"
          loading="lazy"
          class="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
        />
        @if (product().images[1]) {
          <img
            [src]="product().images[1]"
            [alt]="product().name + ' alternate view'"
            loading="lazy"
            class="absolute inset-0 w-full h-full object-cover opacity-0 transition-opacity duration-500 group-hover:opacity-100"
          />
        }

        @if (totalStock() === 0) {
          <span class="absolute top-3 left-3 px-2.5 py-1 rounded-full text-[11px] font-medium bg-stone-900/90 text-white">
            Sold Out
          </span>
        } @else if (totalStock() <= 5) {
          <span class="absolute top-3 left-3 px-2.5 py-1 rounded-full text-[11px] font-medium bg-amber-100 text-amber-900 border border-amber-200">
            Low Stock
          </span>
        }
      </div>

      <div class="space-y-1.5">
        <div class="flex items-start justify-between gap-2">
          <div>
            <p class="text-[11px] uppercase tracking-wider text-muted">{{ product().categoryName }}</p>
            <h3 class="text-sm font-medium text-ink group-hover:underline underline-offset-4">
              {{ product().name }}
            </h3>
          </div>
          <span class="text-sm font-medium text-ink shrink-0">
            {{ formatMoney(product().basePriceCents) }}
          </span>
        </div>

        <!-- Unique Color Swatches -->
        <div class="flex items-center gap-1.5 pt-0.5">
          @for (color of uniqueColors(); track color.name) {
            <span
              class="w-3.5 h-3.5 rounded-full border border-stone-300 shadow-2xs"
              [style.background-color]="color.hex"
              [title]="color.name"
            ></span>
          }
          <span class="text-[11px] text-muted ml-1">
            {{ uniqueColors().length }} {{ uniqueColors().length === 1 ? 'color' : 'colors' }}
          </span>
        </div>
      </div>
    </a>
  `,
})
export class ProductCardComponent {
  readonly product = input.required<Product>();
  readonly formatMoney = formatMoney;

  readonly totalStock = computed(() =>
    this.product().variants.reduce((sum, v) => sum + v.stockQuantity, 0)
  );

  readonly uniqueColors = computed(() => {
    const map = new Map<string, string>();
    for (const v of this.product().variants) {
      if (!map.has(v.colorName)) {
        map.set(v.colorName, v.colorHex);
      }
    }
    return Array.from(map.entries()).map(([name, hex]) => ({ name, hex }));
  });
}
