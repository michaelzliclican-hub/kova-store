import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { STORE_CONFIG, formatMoney } from '../../core/config/store.config';
import { Product, ProductVariant } from '../../core/models/product.model';
import { ProductService } from '../../core/services/product.service';
import { ToastService } from '../../core/services/toast.service';

@Component({
  selector: 'app-admin-products',
  standalone: true,
  imports: [FormsModule],
  host: {
    '(document:keydown.escape)': 'onEscapeKey()',
  },
  template: `
    <div class="space-y-6">
      <div class="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p class="text-xs uppercase tracking-[0.2em] text-muted">Catalog</p>
          <h1 class="font-serif text-3xl text-ink mt-1">Products & Variants</h1>
        </div>
        <button
          type="button"
          (click)="openNewProduct()"
          class="px-5 py-2.5 rounded-full bg-stone-900 text-white text-xs font-medium hover:bg-stone-800 cursor-pointer"
        >
          + Add Product
        </button>
      </div>

      <!-- Search -->
      <div class="flex items-center gap-3">
        <input
          type="search"
          [ngModel]="search()"
          (ngModelChange)="search.set($event)"
          placeholder="Filter products by name, category, or SKU..."
          class="w-full sm:w-80 px-4 py-2 text-sm rounded-full border border-border bg-surface text-ink focus:outline-none focus:border-stone-900"
        />
      </div>

      <!-- Product Table -->
      <div class="bg-surface border border-border rounded-2xl overflow-hidden">
        <div class="overflow-x-auto">
          <table class="w-full text-left text-sm">
            <thead>
              <tr class="border-b border-border bg-canvas text-xs text-muted">
                <th class="px-5 py-3.5 font-medium">Product</th>
                <th class="px-5 py-3.5 font-medium">Category</th>
                <th class="px-5 py-3.5 font-medium">Price</th>
                <th class="px-5 py-3.5 font-medium">Variants / Stock</th>
                <th class="px-5 py-3.5 font-medium">Status</th>
                <th class="px-5 py-3.5 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-border">
              @for (product of filteredProducts(); track product.id) {
                <tr class="hover:bg-canvas/60">
                  <td class="px-5 py-3.5">
                    <div class="flex items-center gap-3">
                      <img
                        [src]="product.images[0]"
                        [alt]="product.name"
                        class="w-11 h-14 object-cover rounded-lg border border-border bg-stone-100 shrink-0"
                      />
                      <div>
                        <p class="font-medium text-ink">{{ product.name }}</p>
                        <p class="text-xs text-muted">/{{ product.slug }}</p>
                      </div>
                    </div>
                  </td>
                  <td class="px-5 py-3.5 text-muted">{{ product.categoryName }}</td>
                  <td class="px-5 py-3.5 font-medium text-ink">{{ formatMoney(product.basePriceCents) }}</td>
                  <td class="px-5 py-3.5 text-muted">
                    {{ product.variants.length }} variants · {{ getTotalStock(product) }} in stock
                  </td>
                  <td class="px-5 py-3.5">
                    <span
                      class="px-2.5 py-0.5 rounded-full text-xs font-medium border"
                      [class.bg-emerald-50]="product.isActive"
                      [class.text-emerald-800]="product.isActive"
                      [class.border-emerald-200]="product.isActive"
                      [class.bg-stone-100]="!product.isActive"
                      [class.text-muted]="!product.isActive"
                      [class.border-border]="!product.isActive"
                    >
                      {{ product.isActive ? 'Active' : 'Draft' }}
                    </span>
                  </td>
                  <td class="px-5 py-3.5 text-right space-x-3">
                    <button
                      type="button"
                      (click)="editProduct(product)"
                      class="text-xs font-medium text-ink underline underline-offset-4 cursor-pointer"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      (click)="deleteProduct(product)"
                      class="text-xs text-red-600 hover:underline cursor-pointer"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              } @empty {
                <tr>
                  <td colspan="6" class="px-5 py-12 text-center text-sm text-muted">
                    No products match your search.
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      </div>

      <!-- Create/Edit Product Modal -->
      @if (editingProduct(); as draft) {
        <div
          class="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="admin-product-modal-title"
          (keydown.escape)="closeModal()"
        >
          <div class="fixed inset-0 bg-stone-950/50 backdrop-blur-[2px]" (click)="closeModal()"></div>
          <div class="relative z-10 w-full max-w-3xl max-h-[90vh] overflow-y-auto bg-surface border border-border rounded-2xl shadow-2xl p-6 sm:p-8 space-y-6">
            <div class="flex items-center justify-between border-b border-border pb-4">
              <h2 id="admin-product-modal-title" class="font-serif text-2xl text-ink">
                {{ isCreating() ? 'New Product' : 'Edit Product' }}
              </h2>
              <button type="button" (click)="closeModal()" aria-label="Close modal" class="text-muted hover:text-ink cursor-pointer">✕</button>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div class="sm:col-span-2">
                <label class="block text-xs font-medium text-muted mb-1">Product Name</label>
                <input
                  type="text"
                  [(ngModel)]="draft.name"
                  placeholder="Merino Zip Cardigan"
                  class="w-full px-3.5 py-2 rounded-lg border border-border bg-canvas text-sm"
                />
              </div>

              <div>
                <label class="block text-xs font-medium text-muted mb-1">Category</label>
                <select
                  [(ngModel)]="draft.categoryId"
                  class="w-full px-3.5 py-2 rounded-lg border border-border bg-canvas text-sm"
                >
                  @for (cat of productService.categories(); track cat.id) {
                    <option [value]="cat.id">{{ cat.name }}</option>
                  }
                </select>
              </div>

              <div>
                <label class="block text-xs font-medium text-muted mb-1">Base Price ({{ currencyCode }})</label>
                <input
                  type="number"
                  min="1"
                  step="1"
                  [ngModel]="draft.basePriceCents / 100"
                  (ngModelChange)="draft.basePriceCents = Math.round($event * 100)"
                  class="w-full px-3.5 py-2 rounded-lg border border-border bg-canvas text-sm"
                />
              </div>

              <div class="sm:col-span-2">
                <label class="block text-xs font-medium text-muted mb-1">Description</label>
                <textarea
                  rows="3"
                  [(ngModel)]="draft.description"
                  class="w-full px-3.5 py-2 rounded-lg border border-border bg-canvas text-sm"
                ></textarea>
              </div>

              <div class="sm:col-span-2 space-y-2">
                <label class="block text-xs font-medium text-muted">Primary Image URL (or upload)</label>
                <div class="flex flex-col sm:flex-row gap-2">
                  <input
                    type="url"
                    [(ngModel)]="primaryImageUrl"
                    placeholder="https://images.unsplash.com/..."
                    class="flex-1 px-3.5 py-2 rounded-lg border border-border bg-canvas text-sm"
                  />
                  <label class="px-4 py-2 rounded-lg border border-border bg-canvas text-xs font-medium text-ink hover:border-stone-900 cursor-pointer text-center">
                    Upload Image
                    <input type="file" accept="image/*" (change)="onFileSelected($event)" class="hidden" />
                  </label>
                </div>
              </div>

              <div class="flex items-center gap-6 sm:col-span-2 pt-1">
                <label class="inline-flex items-center gap-2 text-sm text-ink cursor-pointer">
                  <input type="checkbox" [(ngModel)]="draft.isActive" class="rounded" />
                  Active (visible in store)
                </label>
                <label class="inline-flex items-center gap-2 text-sm text-ink cursor-pointer">
                  <input type="checkbox" [(ngModel)]="draft.isFeatured" class="rounded" />
                  Featured on Home
                </label>
              </div>
            </div>

            <!-- Variant Builder -->
            <div class="space-y-3 border-t border-border pt-5">
              <div class="flex items-center justify-between">
                <h3 class="text-xs uppercase tracking-wider font-semibold text-ink">
                  Variants (Size, Color, SKU, Stock)
                </h3>
                <button
                  type="button"
                  (click)="addVariantRow()"
                  class="text-xs font-medium text-ink underline cursor-pointer"
                >
                  + Add Variant
                </button>
              </div>

              <div class="space-y-2.5">
                @for (v of draft.variants; track v.id; let idx = $index) {
                  <div class="grid grid-cols-12 gap-2 items-center bg-canvas p-2.5 rounded-xl border border-border">
                    <input
                      type="text"
                      [(ngModel)]="v.sku"
                      placeholder="SKU"
                      class="col-span-3 px-2.5 py-1.5 rounded-md border border-border bg-surface text-xs"
                    />
                    <input
                      type="text"
                      [(ngModel)]="v.size"
                      placeholder="Size"
                      class="col-span-2 px-2.5 py-1.5 rounded-md border border-border bg-surface text-xs"
                    />
                    <input
                      type="text"
                      [(ngModel)]="v.colorName"
                      placeholder="Color"
                      class="col-span-3 px-2.5 py-1.5 rounded-md border border-border bg-surface text-xs"
                    />
                    <input
                      type="color"
                      [(ngModel)]="v.colorHex"
                      class="col-span-1 h-7 w-full rounded cursor-pointer border border-border"
                      title="Color hex"
                    />
                    <input
                      type="number"
                      min="0"
                      [(ngModel)]="v.stockQuantity"
                      placeholder="Stock"
                      class="col-span-2 px-2.5 py-1.5 rounded-md border border-border bg-surface text-xs"
                    />
                    <button
                      type="button"
                      (click)="removeVariantRow(idx)"
                      [disabled]="draft.variants.length <= 1"
                      class="col-span-1 text-center text-xs text-red-600 hover:font-bold cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
                      aria-label="Remove variant"
                    >
                      ✕
                    </button>
                  </div>
                }
              </div>
            </div>

            <div class="flex justify-end gap-3 pt-4 border-t border-border">
              <button
                type="button"
                (click)="closeModal()"
                class="px-5 py-2.5 rounded-full border border-border text-xs font-medium text-ink cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                (click)="saveDraft()"
                class="px-6 py-2.5 rounded-full bg-stone-900 text-white text-xs font-medium hover:bg-stone-800 cursor-pointer"
              >
                Save Product
              </button>
            </div>
          </div>
        </div>
      }
    </div>
  `,
})
export class AdminProductsComponent {
  readonly productService = inject(ProductService);
  private readonly toast = inject(ToastService);

  readonly Math = Math;
  readonly formatMoney = formatMoney;
  readonly currencyCode = STORE_CONFIG.currencyCode;
  readonly search = signal('');
  readonly editingProduct = signal<Product | null>(null);
  readonly isCreating = signal(false);
  primaryImageUrl = '';

  readonly filteredProducts = computed(() =>
    this.productService.filterProducts({ search: this.search() }, true)
  );

  getTotalStock(product: Product): number {
    return product.variants.reduce((sum, v) => sum + v.stockQuantity, 0);
  }

  openNewProduct(): void {
    const id = `prod-${Date.now()}`;
    const firstCat = this.productService.categories()[0];
    this.isCreating.set(true);
    this.primaryImageUrl =
      'https://images.unsplash.com/photo-1578587018452-892bacefd3f2?auto=format&fit=crop&w=900&q=85';

    this.editingProduct.set({
      id,
      categoryId: firstCat?.id ?? 'cat-essentials',
      categoryName: firstCat?.name ?? 'Essentials',
      categorySlug: firstCat?.slug ?? 'essentials',
      name: '',
      slug: '',
      description: '',
      details: ['Crafted from natural fibers', 'Designed in our studio'],
      basePriceCents: 12000,
      images: [this.primaryImageUrl],
      isActive: true,
      isFeatured: false,
      createdAt: new Date().toISOString(),
      variants: [
        {
          id: `var-${Date.now()}-1`,
          productId: id,
          sku: `KOVA-NEW-M`,
          size: 'M',
          colorName: 'Charcoal',
          colorHex: '#2b2b2b',
          priceCents: 12000,
          stockQuantity: 10,
        },
      ],
    });
  }

  editProduct(product: Product): void {
    this.isCreating.set(false);
    const clone = structuredClone(product);
    this.primaryImageUrl = clone.images[0] ?? '';
    this.editingProduct.set(clone);
  }

  addVariantRow(): void {
    const draft = this.editingProduct();
    if (!draft) return;
    const nextVariant: ProductVariant = {
      id: `var-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      productId: draft.id,
      sku: `KOVA-${Math.floor(100 + Math.random() * 900)}`,
      size: 'L',
      colorName: 'Charcoal',
      colorHex: '#2b2b2b',
      priceCents: draft.basePriceCents,
      stockQuantity: 5,
    };
    draft.variants.push(nextVariant);
  }

  removeVariantRow(index: number): void {
    const draft = this.editingProduct();
    if (!draft || draft.variants.length <= 1) return;
    draft.variants.splice(index, 1);
  }

  async onFileSelected(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    const res = await this.productService.uploadProductImage(file);
    if (res.url) {
      this.primaryImageUrl = res.url;
      this.toast.show('Image uploaded', 'success');
    } else if (res.error) {
      this.toast.show(res.error, 'error');
    }
  }

  async saveDraft(): Promise<void> {
    const draft = this.editingProduct();
    if (!draft) return;

    draft.name = draft.name.trim();
    if (!draft.name) {
      this.toast.show('Product name is required', 'error');
      return;
    }

    if (!Number.isFinite(draft.basePriceCents) || draft.basePriceCents <= 0) {
      this.toast.show('Base price must be a valid amount greater than 0', 'error');
      return;
    }

    if (draft.variants.length === 0) {
      this.toast.show('At least one variant is required', 'error');
      return;
    }

    for (let i = 0; i < draft.variants.length; i++) {
      const v = draft.variants[i];
      const sku = (v.sku ?? '').trim();
      const size = (v.size ?? '').trim();
      const colorName = (v.colorName ?? '').trim();
      const rawStock = v.stockQuantity as unknown;
      const stockNum =
        rawStock === null || rawStock === undefined || rawStock === ''
          ? NaN
          : Number(rawStock);

      if (!sku || !size || !colorName) {
        this.toast.show(
          `Variant #${i + 1} requires a non-empty SKU, size, and color`,
          'error'
        );
        return;
      }

      if (!Number.isFinite(stockNum) || !Number.isInteger(stockNum) || stockNum < 0) {
        this.toast.show(
          `Variant #${i + 1} stock must be a whole number of 0 or more`,
          'error'
        );
        return;
      }

      v.sku = sku;
      v.size = size;
      v.colorName = colorName;
      v.stockQuantity = stockNum;
      v.priceCents = draft.basePriceCents;
    }

    if (this.isCreating() || !draft.slug) {
      const baseSlug = this.productService.slugify(draft.name) || draft.id;
      draft.slug = this.generateUniqueSlug(baseSlug, draft.id);
    }

    if (this.primaryImageUrl.trim()) {
      draft.images = [
        this.primaryImageUrl.trim(),
        ...draft.images.slice(1),
      ];
    }

    const res = await this.productService.saveProduct(draft);
    if (res.error) {
      this.toast.show(res.error, 'error');
      return;
    }

    this.toast.show(
      this.isCreating() ? `Created "${draft.name}"` : `Updated "${draft.name}"`,
      'success'
    );
    this.closeModal();
  }

  async deleteProduct(product: Product): Promise<void> {
    const res = await this.productService.deleteProduct(product.id);
    if (res.error) {
      this.toast.show(res.error, 'error');
    } else {
      this.toast.show(`Deleted "${product.name}"`, 'info');
    }
  }

  onEscapeKey(): void {
    if (this.editingProduct()) {
      this.closeModal();
    }
  }

  closeModal(): void {
    this.editingProduct.set(null);
  }

  private generateUniqueSlug(baseSlug: string, excludeProductId: string): string {
    const existingSlugs = new Set(
      this.productService
        .products()
        .filter((p) => p.id !== excludeProductId)
        .map((p) => p.slug)
    );
    if (!existingSlugs.has(baseSlug)) return baseSlug;

    let suffix = 2;
    while (existingSlugs.has(`${baseSlug}-${suffix}`)) {
      suffix++;
    }
    return `${baseSlug}-${suffix}`;
  }
}
