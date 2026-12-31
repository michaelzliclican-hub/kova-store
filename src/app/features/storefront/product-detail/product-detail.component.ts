import { Component, computed, effect, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { STORE_CONFIG, formatMoney } from '../../../core/config/store.config';
import { CartService } from '../../../core/services/cart.service';
import { ProductService } from '../../../core/services/product.service';
import { ToastService } from '../../../core/services/toast.service';
import { ProductCardComponent } from '../../../shared/components/product-card.component';

@Component({
  selector: 'app-product-detail',
  standalone: true,
  imports: [RouterLink, ProductCardComponent],
  template: `
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      @if (!product()) {
        <div class="py-24 text-center space-y-4">
          <h1 class="font-serif text-3xl text-ink">Product not found</h1>
          <p class="text-sm text-muted">This item may have been archived or removed.</p>
          <a
            routerLink="/catalog"
            class="inline-block px-6 py-2.5 rounded-full bg-stone-900 text-white text-sm font-medium"
          >
            Back to Catalog
          </a>
        </div>
      } @else {
        <!-- Breadcrumb -->
        <nav class="text-xs text-muted mb-8 flex items-center gap-2">
          <a routerLink="/" class="hover:text-ink">Home</a>
          <span>/</span>
          <a
            [routerLink]="['/catalog']"
            [queryParams]="{ category: product()!.categorySlug }"
            class="hover:text-ink"
          >
            {{ product()!.categoryName }}
          </a>
          <span>/</span>
          <span class="text-ink">{{ product()!.name }}</span>
        </nav>

        <div class="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14">
          <!-- Gallery -->
          <div class="lg:col-span-7 space-y-4">
            <div class="aspect-[4/5] rounded-2xl overflow-hidden bg-stone-200/60 border border-border">
              <img
                [src]="activeImage()"
                [alt]="product()!.name"
                class="w-full h-full object-cover"
              />
            </div>

            @if (product()!.images.length > 1) {
              <div class="flex gap-3">
                @for (img of product()!.images; track img; let i = $index) {
                  <button
                    type="button"
                    (click)="activeImageIndex.set(i)"
                    class="w-20 h-24 rounded-lg overflow-hidden border-2 transition-all cursor-pointer"
                    [class.border-stone-900]="activeImageIndex() === i"
                    [class.border-transparent]="activeImageIndex() !== i"
                    [class.opacity-70]="activeImageIndex() !== i"
                  >
                    <img [src]="img" [alt]="product()!.name + ' thumbnail'" class="w-full h-full object-cover" />
                  </button>
                }
              </div>
            }
          </div>

          <!-- Purchase Panel -->
          <div class="lg:col-span-5 space-y-6">
            <div class="space-y-2 border-b border-border pb-6">
              <p class="text-xs uppercase tracking-[0.2em] text-muted">
                {{ product()!.categoryName }}
              </p>
              <h1 class="font-serif text-3xl sm:text-4xl text-ink leading-tight">
                {{ product()!.name }}
              </h1>
              <div class="text-xl font-medium text-ink pt-1">
                {{ formatMoney(selectedVariant()?.priceCents ?? product()!.basePriceCents) }}
              </div>
            </div>

            <p class="text-sm text-muted leading-relaxed">
              {{ product()!.description }}
            </p>

            <!-- Color Selector -->
            <div class="space-y-2.5">
              <div class="flex items-center justify-between text-xs">
                <span class="uppercase tracking-wider font-medium text-ink">Color</span>
                <span class="text-muted">{{ selectedColor() }}</span>
              </div>
              <div class="flex flex-wrap gap-2.5">
                @for (color of availableColors(); track color.name) {
                  <button
                    type="button"
                    (click)="selectColor(color.name)"
                    class="flex items-center gap-2 px-3 py-1.5 rounded-full border text-xs transition-all cursor-pointer"
                    [class.border-stone-900]="selectedColor() === color.name"
                    [class.bg-stone-900]="selectedColor() === color.name"
                    [class.text-white]="selectedColor() === color.name"
                    [class.border-border]="selectedColor() !== color.name"
                    [class.bg-surface]="selectedColor() !== color.name"
                    [class.text-ink]="selectedColor() !== color.name"
                  >
                    <span
                      class="w-3.5 h-3.5 rounded-full border border-stone-300"
                      [style.background-color]="color.hex"
                    ></span>
                    <span>{{ color.name }}</span>
                  </button>
                }
              </div>
            </div>

            <!-- Size Selector -->
            <div class="space-y-2.5">
              <div class="flex items-center justify-between text-xs">
                <span class="uppercase tracking-wider font-medium text-ink">Size</span>
                @if (selectedVariant()) {
                  @if (selectedVariant()!.stockQuantity === 0) {
                    <span class="text-red-600 font-medium">Out of stock</span>
                  } @else if (selectedVariant()!.stockQuantity <= 4) {
                    <span class="text-amber-700 font-medium">
                      Only {{ selectedVariant()!.stockQuantity }} left
                    </span>
                  } @else {
                    <span class="text-emerald-700 font-medium">
                      In stock ({{ selectedVariant()!.stockQuantity }} available)
                    </span>
                  }
                }
              </div>

              <div class="grid grid-cols-4 gap-2">
                @for (variant of variantsForSelectedColor(); track variant.id) {
                  <button
                    type="button"
                    (click)="selectedSize.set(variant.size)"
                    [disabled]="variant.stockQuantity === 0"
                    class="py-2.5 px-3 rounded-lg border text-sm font-medium transition-all cursor-pointer disabled:opacity-40 disabled:line-through disabled:cursor-not-allowed"
                    [class.border-stone-900]="selectedSize() === variant.size && variant.stockQuantity > 0"
                    [class.bg-stone-900]="selectedSize() === variant.size && variant.stockQuantity > 0"
                    [class.text-white]="selectedSize() === variant.size && variant.stockQuantity > 0"
                    [class.border-border]="selectedSize() !== variant.size || variant.stockQuantity === 0"
                    [class.bg-surface]="selectedSize() !== variant.size || variant.stockQuantity === 0"
                    [class.text-ink]="selectedSize() !== variant.size || variant.stockQuantity === 0"
                  >
                    {{ variant.size }}
                  </button>
                }
              </div>
            </div>

            <!-- Add to Bag CTA -->
            <div class="pt-2 space-y-3">
              <button
                type="button"
                (click)="addToBag()"
                [disabled]="!selectedVariant() || selectedVariant()!.stockQuantity === 0"
                class="w-full py-3.5 px-6 rounded-full bg-stone-900 text-white text-sm font-medium hover:bg-stone-800 disabled:bg-stone-300 disabled:text-stone-500 transition-colors cursor-pointer disabled:cursor-not-allowed"
              >
                @if (!selectedVariant() || selectedVariant()!.stockQuantity === 0) {
                  Sold Out
                } @else {
                  Add to Bag — {{ formatMoney(selectedVariant()!.priceCents) }}
                }
              </button>

              @if (selectedVariant()) {
                <p class="text-[11px] text-center text-muted">
                  SKU: {{ selectedVariant()!.sku }} · Free shipping on orders over {{ freeShippingThreshold }}
                </p>
              }
            </div>

            <!-- Product Details -->
            @if (product()!.details.length > 0) {
              <div class="border-t border-border pt-6 space-y-3">
                <h2 class="text-xs uppercase tracking-wider font-semibold text-ink">
                  Materials & Care
                </h2>
                <ul class="space-y-2 text-sm text-muted">
                  @for (detail of product()!.details; track detail) {
                    <li class="flex items-start gap-2.5">
                      <span class="mt-2 w-1 h-1 rounded-full bg-stone-400 shrink-0"></span>
                      <span>{{ detail }}</span>
                    </li>
                  }
                </ul>
              </div>
            }
          </div>
        </div>

        <!-- Related Products -->
        @if (relatedProducts().length > 0) {
          <section class="mt-20 pt-14 border-t border-border">
            <h2 class="font-serif text-2xl text-ink mb-8">You May Also Like</h2>
            <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              @for (item of relatedProducts(); track item.id) {
                <app-product-card [product]="item" />
              }
            </div>
          </section>
        }
      }
    </div>
  `,
})
export class ProductDetailComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly productService = inject(ProductService);
  private readonly cart = inject(CartService);
  private readonly toast = inject(ToastService);

  readonly formatMoney = formatMoney;
  readonly freeShippingThreshold = formatMoney(STORE_CONFIG.freeShippingThresholdCents);
  readonly slug = signal<string>('');
  readonly activeImageIndex = signal<number>(0);
  readonly selectedColor = signal<string>('');
  readonly selectedSize = signal<string>('');

  readonly product = computed(() => {
    const p = this.productService.getBySlug(this.slug());
    return p?.isActive ? p : undefined;
  });

  readonly activeImage = computed(() => {
    const p = this.product();
    if (!p || p.images.length === 0) return '';
    return p.images[this.activeImageIndex()] ?? p.images[0];
  });

  readonly availableColors = computed(() => {
    const p = this.product();
    if (!p) return [];
    const map = new Map<string, string>();
    for (const v of p.variants) {
      if (!map.has(v.colorName)) {
        map.set(v.colorName, v.colorHex);
      }
    }
    return Array.from(map.entries()).map(([name, hex]) => ({ name, hex }));
  });

  readonly variantsForSelectedColor = computed(() => {
    const p = this.product();
    const color = this.selectedColor();
    if (!p) return [];
    return p.variants.filter((v) => v.colorName === color);
  });

  readonly selectedVariant = computed(() => {
    const variants = this.variantsForSelectedColor();
    return variants.find((v) => v.size === this.selectedSize()) ?? variants[0];
  });

  readonly relatedProducts = computed(() => {
    const p = this.product();
    if (!p) return [];
    return this.productService
      .activeProducts()
      .filter((item) => item.id !== p.id)
      .slice(0, 4);
  });

  constructor() {
    this.route.paramMap.subscribe((params) => {
      this.slug.set(params.get('slug') ?? '');
      this.activeImageIndex.set(0);
      this.selectedColor.set('');
      this.selectedSize.set('');
    });

    effect(() => {
      const p = this.product();
      if (!p || p.variants.length === 0) return;
      const firstInStock = p.variants.find((v) => v.stockQuantity > 0) ?? p.variants[0];
      if (!this.availableColors().some((c) => c.name === this.selectedColor())) {
        this.selectedColor.set(firstInStock.colorName);
      }
      const matchingVariants = p.variants.filter(
        (v) => v.colorName === this.selectedColor()
      );
      if (
        !matchingVariants.some(
          (v) => v.size === this.selectedSize() && v.stockQuantity > 0
        )
      ) {
        const pick =
          matchingVariants.find((v) => v.stockQuantity > 0) ?? matchingVariants[0];
        if (pick) this.selectedSize.set(pick.size);
      }
    });
  }

  selectColor(colorName: string): void {
    this.selectedColor.set(colorName);
    const p = this.product();
    if (!p) return;
    const matching = p.variants.filter((v) => v.colorName === colorName);
    const currentStillValid = matching.find(
      (v) => v.size === this.selectedSize() && v.stockQuantity > 0
    );
    if (!currentStillValid) {
      const fallback = matching.find((v) => v.stockQuantity > 0) ?? matching[0];
      if (fallback) this.selectedSize.set(fallback.size);
    }
  }

  addToBag(): void {
    const p = this.product();
    const v = this.selectedVariant();
    if (!p || !v) return;

    const result = this.cart.addItem(p, v, 1);
    if (result.added) {
      this.toast.show(`Added ${p.name} (${v.colorName} / ${v.size}) to bag`, 'success');
      this.cart.openDrawer();
    } else if (result.message) {
      this.toast.show(result.message, 'error');
    }
  }
}
