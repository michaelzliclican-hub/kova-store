import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { STORE_CONFIG, formatMoney } from '../../../core/config/store.config';
import { ProductService } from '../../../core/services/product.service';
import { ProductCardComponent } from '../../../shared/components/product-card.component';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [RouterLink, ProductCardComponent],
  template: `
    <!-- Hero -->
    <section class="relative overflow-hidden border-b border-border bg-stone-900 text-white">
      <img
        src="https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=1800&q=85"
        alt="KOVA Studio seasonal lookbook"
        class="absolute inset-0 w-full h-full object-cover opacity-45"
      />
      <div class="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24 sm:py-36">
        <div class="max-w-xl space-y-6">
          <p class="text-xs uppercase tracking-[0.25em] text-stone-300">
            Autumn / Winter 2026 Collection
          </p>
          <h1 class="font-serif text-4xl sm:text-6xl font-normal tracking-tight leading-[1.08]">
            Architectural essentials built to outlast seasons.
          </h1>
          <p class="text-stone-200 text-base sm:text-lg leading-relaxed max-w-md">
            Italian double-faced merino, Japanese selvedge denim, and heavyweight organic jersey—cut with quiet precision.
          </p>
          <div class="flex flex-wrap items-center gap-3 pt-2">
            <a
              routerLink="/catalog"
              class="px-6 py-3 rounded-full bg-white text-stone-900 text-sm font-medium hover:bg-stone-100 transition-colors"
            >
              Shop Collection
            </a>
            <a
              [routerLink]="['/catalog']"
              [queryParams]="{ category: 'outerwear' }"
              class="px-6 py-3 rounded-full border border-white/40 text-white text-sm font-medium hover:bg-white/10 transition-colors"
            >
              Explore Outerwear
            </a>
          </div>
        </div>
      </div>
    </section>

    <!-- Featured Products -->
    <section class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
      <div class="flex items-end justify-between gap-4 mb-10">
        <div>
          <p class="text-xs uppercase tracking-[0.2em] text-muted">Curated Selection</p>
          <h2 class="font-serif text-3xl text-ink mt-1">Featured Pieces</h2>
        </div>
        <a
          routerLink="/catalog"
          class="text-sm font-medium text-ink underline underline-offset-4 hover:opacity-75"
        >
          View all ({{ productService.activeProducts().length }})
        </a>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-10">
        @for (product of productService.featuredProducts(); track product.id) {
          <app-product-card [product]="product" />
        }
      </div>
    </section>

    <!-- Categories -->
    <section class="border-y border-border bg-surface py-16">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div class="mb-8">
          <p class="text-xs uppercase tracking-[0.2em] text-muted">Browse by Department</p>
          <h2 class="font-serif text-3xl text-ink mt-1">Shop Categories</h2>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          @for (cat of productService.categories(); track cat.id) {
            <a
              [routerLink]="['/catalog']"
              [queryParams]="{ category: cat.slug }"
              class="group p-6 rounded-xl border border-border bg-canvas hover:border-stone-900 transition-colors flex flex-col justify-between min-h-36"
            >
              <div>
                <h3 class="text-base font-semibold text-ink group-hover:translate-x-0.5 transition-transform">
                  {{ cat.name }}
                </h3>
                <p class="text-xs text-muted mt-1.5 leading-relaxed">
                  {{ cat.description }}
                </p>
              </div>
              <span class="text-xs font-medium text-ink mt-4 inline-flex items-center gap-1">
                Explore <span class="group-hover:translate-x-1 transition-transform">→</span>
              </span>
            </a>
          }
        </div>
      </div>
    </section>

    <!-- Value Props -->
    <section class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16">
      <div class="grid grid-cols-1 md:grid-cols-3 gap-8 text-center md:text-left">
        <div class="space-y-1.5">
          <h3 class="text-sm font-semibold text-ink">Complimentary Shipping</h3>
          <p class="text-sm text-muted leading-relaxed">
            Free tracked express delivery on all orders over {{ freeShippingThreshold }}, dispatched within 24 hours.
          </p>
        </div>
        <div class="space-y-1.5">
          <h3 class="text-sm font-semibold text-ink">Traceable Natural Fibers</h3>
          <p class="text-sm text-muted leading-relaxed">
            RWS-certified merino, GOTS organic cotton, and Okayama selvedge milled by family workshops.
          </p>
        </div>
        <div class="space-y-1.5">
          <h3 class="text-sm font-semibold text-ink">30-Day Easy Returns</h3>
          <p class="text-sm text-muted leading-relaxed">
            Try at home with confidence. Hassle-free size exchanges and full refunds within 30 days.
          </p>
        </div>
      </div>
    </section>
  `,
})
export class HomeComponent {
  readonly productService = inject(ProductService);
  readonly freeShippingThreshold = formatMoney(STORE_CONFIG.freeShippingThresholdCents);
}
