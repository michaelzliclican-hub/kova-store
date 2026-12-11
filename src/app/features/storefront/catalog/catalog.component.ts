import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { ProductSort } from '../../../core/models/product.model';
import { ProductService } from '../../../core/services/product.service';
import { ProductCardComponent } from '../../../shared/components/product-card.component';

@Component({
  selector: 'app-catalog',
  standalone: true,
  imports: [FormsModule, ProductCardComponent],
  template: `
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
      <!-- Header -->
      <div class="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-border">
        <div>
          <p class="text-xs uppercase tracking-[0.2em] text-muted">Collection</p>
          <h1 class="font-serif text-3xl sm:text-4xl text-ink mt-1">
            {{ activeCategoryName() }}
          </h1>
        </div>

        <!-- Search & Sort -->
        <div class="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div class="relative">
            <input
              type="search"
              [ngModel]="search()"
              (ngModelChange)="search.set($event)"
              placeholder="Search products, colors, SKU..."
              class="w-full sm:w-72 pl-9 pr-3 py-2 text-sm rounded-full border border-border bg-surface text-ink placeholder:text-muted focus:outline-none focus:border-stone-900"
            />
            <svg
              class="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              stroke-width="1.75"
            >
              <path stroke-linecap="round" stroke-linejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
            </svg>
          </div>

          <select
            [ngModel]="sort()"
            (ngModelChange)="sort.set($event)"
            aria-label="Sort products"
            class="px-4 py-2 text-sm rounded-full border border-border bg-surface text-ink focus:outline-none focus:border-stone-900 cursor-pointer"
          >
            <option value="featured">Sort: Featured</option>
            <option value="newest">Sort: Newest</option>
            <option value="price-asc">Price: Low to High</option>
            <option value="price-desc">Price: High to Low</option>
          </select>
        </div>
      </div>

      <!-- Filter Pills -->
      <div class="flex flex-wrap items-center justify-between gap-4 py-5">
        <div class="flex flex-wrap items-center gap-2">
          <button
            type="button"
            (click)="selectCategory('all')"
            class="px-4 py-1.5 rounded-full text-xs font-medium border transition-colors cursor-pointer"
            [class.bg-stone-900]="categorySlug() === 'all'"
            [class.text-white]="categorySlug() === 'all'"
            [class.border-stone-900]="categorySlug() === 'all'"
            [class.bg-surface]="categorySlug() !== 'all'"
            [class.text-muted]="categorySlug() !== 'all'"
            [class.border-border]="categorySlug() !== 'all'"
          >
            All
          </button>

          @for (cat of productService.categories(); track cat.id) {
            <button
              type="button"
              (click)="selectCategory(cat.slug)"
              class="px-4 py-1.5 rounded-full text-xs font-medium border transition-colors cursor-pointer"
              [class.bg-stone-900]="categorySlug() === cat.slug"
              [class.text-white]="categorySlug() === cat.slug"
              [class.border-stone-900]="categorySlug() === cat.slug"
              [class.bg-surface]="categorySlug() !== cat.slug"
              [class.text-muted]="categorySlug() !== cat.slug"
              [class.border-border]="categorySlug() !== cat.slug"
            >
              {{ cat.name }}
            </button>
          }
        </div>

        <!-- Size filter -->
        <div class="flex items-center gap-2 text-xs">
          <span class="text-muted">Size:</span>
          @for (sz of sizes; track sz) {
            <button
              type="button"
              (click)="selectedSize.set(selectedSize() === sz ? 'all' : sz)"
              class="px-2.5 py-1 rounded-md border transition-colors cursor-pointer"
              [class.bg-stone-900]="selectedSize() === sz"
              [class.text-white]="selectedSize() === sz"
              [class.border-stone-900]="selectedSize() === sz"
              [class.bg-surface]="selectedSize() !== sz"
              [class.text-ink]="selectedSize() !== sz"
              [class.border-border]="selectedSize() !== sz"
            >
              {{ sz }}
            </button>
          }
        </div>
      </div>

      <!-- Result count -->
      <div class="text-xs text-muted mb-6">
        Showing {{ filteredProducts().length }}
        {{ filteredProducts().length === 1 ? 'item' : 'items' }}
      </div>

      <!-- Product Grid -->
      @if (filteredProducts().length === 0) {
        <div class="py-20 text-center space-y-3 border border-dashed border-border rounded-2xl bg-surface">
          <p class="text-base font-medium text-ink">No products match your filters</p>
          <p class="text-sm text-muted">Try clearing your search or selecting another category.</p>
          <button
            type="button"
            (click)="resetFilters()"
            class="mt-2 px-5 py-2 rounded-full bg-stone-900 text-white text-xs font-medium hover:bg-stone-800 cursor-pointer"
          >
            Clear Filters
          </button>
        </div>
      } @else {
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-10">
          @for (product of filteredProducts(); track product.id) {
            <app-product-card [product]="product" />
          }
        </div>
      }
    </div>
  `,
})
export class CatalogComponent {
  readonly productService = inject(ProductService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  readonly categorySlug = signal<string>('all');
  readonly search = signal<string>('');
  readonly selectedSize = signal<string>('all');
  readonly sort = signal<ProductSort>('featured');
  readonly sizes = ['S', 'M', 'L', 'XL', 'One Size'];

  readonly activeCategoryName = computed(() => {
    const slug = this.categorySlug();
    if (slug === 'all') return 'All Pieces';
    return (
      this.productService.categories().find((c) => c.slug === slug)?.name ??
      'Collection'
    );
  });

  readonly filteredProducts = computed(() =>
    this.productService.filterProducts({
      categorySlug: this.categorySlug(),
      search: this.search(),
      size: this.selectedSize(),
      sort: this.sort(),
    })
  );

  constructor() {
    this.route.queryParamMap.subscribe((params) => {
      this.categorySlug.set(params.get('category') ?? 'all');
    });
  }

  selectCategory(slug: string): void {
    this.categorySlug.set(slug);
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: slug === 'all' ? { category: null } : { category: slug },
      queryParamsHandling: 'merge',
    });
  }

  resetFilters(): void {
    this.search.set('');
    this.selectedSize.set('all');
    this.sort.set('featured');
    this.selectCategory('all');
  }
}
