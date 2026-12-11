export interface Category {
  id: string;
  name: string;
  slug: string;
  description?: string;
}

export interface ProductVariant {
  id: string;
  productId: string;
  sku: string;
  size: string;
  colorName: string;
  colorHex: string;
  priceCents: number;
  stockQuantity: number;
}

export interface Product {
  id: string;
  categoryId: string;
  categoryName?: string;
  categorySlug?: string;
  name: string;
  slug: string;
  description: string;
  details: string[];
  basePriceCents: number;
  images: string[];
  isActive: boolean;
  isFeatured: boolean;
  variants: ProductVariant[];
  createdAt: string;
}

export type ProductSort = 'featured' | 'price-asc' | 'price-desc' | 'newest';

export interface ProductFilter {
  categorySlug?: string;
  search?: string;
  size?: string;
  color?: string;
  sort?: ProductSort;
}
