export interface CartItem {
  variantId: string;
  productId: string;
  productSlug: string;
  productName: string;
  imageUrl: string;
  sku: string;
  size: string;
  colorName: string;
  colorHex: string;
  unitPriceCents: number;
  quantity: number;
  maxStock: number;
}
