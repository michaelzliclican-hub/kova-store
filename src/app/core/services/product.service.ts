import { Injectable, computed, inject, signal } from '@angular/core';
import { SupabaseService } from './supabase.service';
import { SEED_CATEGORIES, SEED_PRODUCTS } from '../data/seed-products';
import {
  Category,
  Product,
  ProductFilter,
  ProductVariant,
} from '../models/product.model';

const DEMO_PRODUCTS_KEY = 'kova_demo_products_v1';

@Injectable({
  providedIn: 'root',
})
export class ProductService {
  private readonly supabase = inject(SupabaseService);

  private readonly _categories = signal<Category[]>(SEED_CATEGORIES);
  private readonly _products = signal<Product[]>([]);
  private readonly _loading = signal<boolean>(false);

  readonly categories = this._categories.asReadonly();
  readonly products = this._products.asReadonly();
  readonly loading = this._loading.asReadonly();

  readonly activeProducts = computed(() => this._products().filter((p) => p.isActive));
  readonly featuredProducts = computed(() =>
    this.activeProducts().filter((p) => p.isFeatured).slice(0, 4)
  );
  readonly lowStockVariants = computed(() => {
    const alerts: Array<{ product: Product; variant: ProductVariant }> = [];
    for (const product of this._products()) {
      for (const variant of product.variants) {
        if (variant.stockQuantity <= 3) {
          alerts.push({ product, variant });
        }
      }
    }
    return alerts;
  });

  constructor() {
    this.loadCatalog();
  }

  async loadCatalog(): Promise<void> {
    this._loading.set(true);
    try {
      if (this.supabase.isDemoMode()) {
        const stored = this.readDemoProducts();
        if (stored && stored.length > 0) {
          this._products.set(stored);
        } else {
          const initial = structuredClone(SEED_PRODUCTS);
          this._products.set(initial);
          this.writeDemoProducts(initial);
        }
        return;
      }

      const client = this.supabase.client!;
      const [catRes, prodRes] = await Promise.all([
        client.from('categories').select('*').order('name'),
        client
          .from('products')
          .select('*, categories(name, slug), product_variants(*)')
          .order('created_at', { ascending: false }),
      ]);

      if (catRes.data) {
        this._categories.set(
          catRes.data.map((c) => ({
            id: c.id,
            name: c.name,
            slug: c.slug,
            description: c.description ?? undefined,
          }))
        );
      }

      if (prodRes.data) {
        const mapped: Product[] = prodRes.data.map((row: any) => ({
          id: row.id,
          categoryId: row.category_id,
          categoryName: row.categories?.name ?? '',
          categorySlug: row.categories?.slug ?? '',
          name: row.name,
          slug: row.slug,
          description: row.description ?? '',
          details: Array.isArray(row.details) ? row.details : [],
          basePriceCents: row.base_price_cents,
          images: Array.isArray(row.images) ? row.images : [],
          isActive: row.is_active,
          isFeatured: row.is_featured,
          createdAt: row.created_at,
          variants: (row.product_variants ?? []).map((v: any) => ({
            id: v.id,
            productId: v.product_id,
            sku: v.sku,
            size: v.size,
            colorName: v.color_name,
            colorHex: v.color_hex,
            priceCents: v.price_cents,
            stockQuantity: v.stock_quantity,
          })),
        }));
        this._products.set(mapped);
      }
    } finally {
      this._loading.set(false);
    }
  }

  filterProducts(filter: ProductFilter, includeInactive = false): Product[] {
    let list = includeInactive ? [...this._products()] : [...this.activeProducts()];

    if (filter.categorySlug && filter.categorySlug !== 'all') {
      list = list.filter((p) => p.categorySlug === filter.categorySlug);
    }

    if (filter.search?.trim()) {
      const q = filter.search.trim().toLowerCase();
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          (p.categoryName ?? '').toLowerCase().includes(q) ||
          p.variants.some((v) => v.colorName.toLowerCase().includes(q) || v.sku.toLowerCase().includes(q))
      );
    }

    if (filter.size && filter.size !== 'all') {
      list = list.filter((p) =>
        p.variants.some((v) => v.size === filter.size && v.stockQuantity > 0)
      );
    }

    if (filter.color && filter.color !== 'all') {
      list = list.filter((p) =>
        p.variants.some((v) => v.colorName === filter.color && v.stockQuantity > 0)
      );
    }

    switch (filter.sort) {
      case 'price-asc':
        list.sort((a, b) => a.basePriceCents - b.basePriceCents);
        break;
      case 'price-desc':
        list.sort((a, b) => b.basePriceCents - a.basePriceCents);
        break;
      case 'newest':
        list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
        break;
      case 'featured':
      default:
        list.sort((a, b) => Number(b.isFeatured) - Number(a.isFeatured));
        break;
    }

    return list;
  }

  getBySlug(slug: string): Product | undefined {
    return this._products().find((p) => p.slug === slug);
  }

  getById(id: string): Product | undefined {
    return this._products().find((p) => p.id === id);
  }

  async saveProduct(product: Product): Promise<{ error?: string }> {
    const category = this._categories().find((c) => c.id === product.categoryId);
    const enriched: Product = {
      ...product,
      categoryName: category?.name ?? product.categoryName ?? 'Essentials',
      categorySlug: category?.slug ?? product.categorySlug ?? 'essentials',
      slug: product.slug || this.slugify(product.name),
    };

    if (this.supabase.isDemoMode()) {
      this._products.update((list) => {
        const exists = list.some((p) => p.id === enriched.id);
        const next = exists
          ? list.map((p) => (p.id === enriched.id ? enriched : p))
          : [enriched, ...list];
        this.writeDemoProducts(next);
        return next;
      });
      return {};
    }

    const client = this.supabase.client!;
    const { data: savedProd, error: prodError } = await client
      .from('products')
      .upsert({
        id: enriched.id,
        category_id: enriched.categoryId,
        name: enriched.name,
        slug: enriched.slug,
        description: enriched.description,
        details: enriched.details,
        base_price_cents: enriched.basePriceCents,
        images: enriched.images,
        is_active: enriched.isActive,
        is_featured: enriched.isFeatured,
      })
      .select()
      .single();

    if (prodError) return { error: prodError.message };

    const productId = savedProd.id;
    const { error: delVarErr } = await client
      .from('product_variants')
      .delete()
      .eq('product_id', productId);
    if (delVarErr) return { error: delVarErr.message };

    if (enriched.variants.length > 0) {
      const { error: varErr } = await client.from('product_variants').insert(
        enriched.variants.map((v) => ({
          product_id: productId,
          sku: v.sku,
          size: v.size,
          color_name: v.colorName,
          color_hex: v.colorHex,
          price_cents: v.priceCents,
          stock_quantity: v.stockQuantity,
        }))
      );
      if (varErr) return { error: varErr.message };
    }

    await this.loadCatalog();
    return {};
  }

  async deleteProduct(productId: string): Promise<{ error?: string }> {
    if (this.supabase.isDemoMode()) {
      this._products.update((list) => {
        const next = list.filter((p) => p.id !== productId);
        this.writeDemoProducts(next);
        return next;
      });
      return {};
    }

    const { error } = await this.supabase.client!
      .from('products')
      .delete()
      .eq('id', productId);
    if (error) return { error: error.message };
    await this.loadCatalog();
    return {};
  }

  decrementDemoStock(items: Array<{ variantId: string; quantity: number }>): void {
    if (!this.supabase.isDemoMode()) return;
    this._products.update((list) => {
      const next = list.map((p) => ({
        ...p,
        variants: p.variants.map((v) => {
          const match = items.find((i) => i.variantId === v.id);
          if (!match) return v;
          return {
            ...v,
            stockQuantity: Math.max(0, v.stockQuantity - match.quantity),
          };
        }),
      }));
      this.writeDemoProducts(next);
      return next;
    });
  }

  async uploadProductImage(file: File): Promise<{ url?: string; error?: string }> {
    if (this.supabase.isDemoMode()) {
      return new Promise((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve({ url: String(reader.result) });
        reader.onerror = () => resolve({ error: 'Failed to read image file' });
        reader.readAsDataURL(file);
      });
    }

    const path = `products/${Date.now()}-${file.name.replace(/\s+/g, '-')}`;
    const { error } = await this.supabase.client!.storage
      .from('product-images')
      .upload(path, file, { upsert: true });

    if (error) return { error: error.message };

    const { data } = this.supabase.client!.storage
      .from('product-images')
      .getPublicUrl(path);
    return { url: data.publicUrl };
  }

  slugify(text: string): string {
    return text
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
  }

  private readDemoProducts(): Product[] | null {
    try {
      const raw = localStorage.getItem(DEMO_PRODUCTS_KEY);
      return raw ? (JSON.parse(raw) as Product[]) : null;
    } catch {
      return null;
    }
  }

  private writeDemoProducts(products: Product[]): void {
    try {
      localStorage.setItem(DEMO_PRODUCTS_KEY, JSON.stringify(products));
    } catch {
      // ignore storage quota errors
    }
  }
}
