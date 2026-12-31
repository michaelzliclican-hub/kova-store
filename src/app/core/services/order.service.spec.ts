import { TestBed } from '@angular/core/testing';
import { OrderService } from './order.service';
import { ProductService } from './product.service';
import { SEED_PRODUCTS } from '../data/seed-products';
import { CartItem } from '../models/cart.model';
import { ShippingAddress } from '../models/order.model';

const TEST_ADDRESS: ShippingAddress = {
  fullName: 'QA Tester',
  line1: '123 Test Ave',
  city: 'Austin',
  state: 'TX',
  postalCode: '78701',
  country: 'United States',
};

describe('OrderService', () => {
  let orderService: OrderService;
  let productService: ProductService;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({});
    productService = TestBed.inject(ProductService);
    orderService = TestBed.inject(OrderService);
  });

  it('rejects checkout creation when items array is empty', async () => {
    const initialCount = orderService.orders().length;
    const res = await orderService.createCheckoutOrder({
      customerEmail: 'qa@example.com',
      shippingAddress: TEST_ADDRESS,
      items: [],
    });

    expect(res.error).toBe('Your shopping bag is empty.');
    expect(res.order).toBeUndefined();
    expect(orderService.orders().length).toBe(initialCount);
  });

  it('creates a Demo order with flat shipping below $150, persists to localStorage, and decrements stock', async () => {
    const tee = SEED_PRODUCTS.find((p) => p.slug === 'heavyweight-boxy-studio-tee')!;
    const variant = tee.variants[0]; // $65.00
    const initialStock = productService
      .getBySlug(tee.slug)!
      .variants.find((v) => v.id === variant.id)!.stockQuantity;

    const item: CartItem = {
      variantId: variant.id,
      productId: tee.id,
      productName: tee.name,
      productSlug: tee.slug,
      imageUrl: tee.images[0],
      sku: variant.sku,
      size: variant.size,
      colorName: variant.colorName,
      colorHex: variant.colorHex,
      unitPriceCents: variant.priceCents,
      quantity: 1,
      maxStock: variant.stockQuantity,
    };

    const res = await orderService.createCheckoutOrder({
      customerEmail: 'QA@Example.com',
      shippingAddress: TEST_ADDRESS,
      items: [item],
    });

    expect(res.error).toBeUndefined();
    expect(res.order).toBeDefined();
    expect(res.order!.customerEmail).toBe('qa@example.com');
    expect(res.order!.status).toBe('paid');
    expect(res.order!.subtotalCents).toBe(6500);
    expect(res.order!.shippingCents).toBe(1200);
    expect(res.order!.totalCents).toBe(7700);

    // Persisted to localStorage
    const raw = localStorage.getItem('kova_demo_orders_v1');
    expect(raw).toBeTruthy();
    const persisted = JSON.parse(raw!);
    expect(persisted[0].id).toBe(res.order!.id);

    // Variant stock decremented
    const updatedStock = productService
      .getBySlug(tee.slug)!
      .variants.find((v) => v.id === variant.id)!.stockQuantity;
    expect(updatedStock).toBe(initialStock - 1);
  });

  it('applies free shipping at or above $150 in Demo Mode', async () => {
    const coat = SEED_PRODUCTS.find((p) => p.slug === 'double-faced-merino-overcoat')!;
    const variant = coat.variants[0]; // $380.00

    const item: CartItem = {
      variantId: variant.id,
      productId: coat.id,
      productName: coat.name,
      productSlug: coat.slug,
      imageUrl: coat.images[0],
      sku: variant.sku,
      size: variant.size,
      colorName: variant.colorName,
      colorHex: variant.colorHex,
      unitPriceCents: variant.priceCents,
      quantity: 1,
      maxStock: variant.stockQuantity,
    };

    const res = await orderService.createCheckoutOrder({
      customerEmail: 'vip@example.com',
      shippingAddress: TEST_ADDRESS,
      items: [item],
    });

    expect(res.order!.subtotalCents).toBe(38000);
    expect(res.order!.shippingCents).toBe(0);
    expect(res.order!.totalCents).toBe(38000);
  });

  it('updates order status and excludes cancelled orders from totalRevenueCents', async () => {
    const initialRevenue = orderService.totalRevenueCents();
    const target = orderService.orders().find((o) => o.id === 'ord-demo-1002')!;
    expect(target.status).toBe('paid');

    const shipRes = await orderService.updateOrderStatus(target.id, 'shipped');
    expect(shipRes.error).toBeUndefined();
    expect(orderService.getOrderById(target.id)!.status).toBe('shipped');
    expect(orderService.totalRevenueCents()).toBe(initialRevenue);

    const cancelRes = await orderService.updateOrderStatus(target.id, 'cancelled');
    expect(cancelRes.error).toBeUndefined();
    expect(orderService.getOrderById(target.id)!.status).toBe('cancelled');
    expect(orderService.totalRevenueCents()).toBe(initialRevenue - target.totalCents);

    // Persisted across reload
    await orderService.loadOrders();
    expect(orderService.getOrderById(target.id)!.status).toBe('cancelled');
  });
});
