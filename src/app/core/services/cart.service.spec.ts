import { TestBed } from '@angular/core/testing';
import { CartService } from './cart.service';
import { SEED_PRODUCTS } from '../data/seed-products';

describe('CartService', () => {
  let service: CartService;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({});
    service = TestBed.inject(CartService);
  });

  it('adds items, calculates subtotal, and applies flat shipping below $150', () => {
    const tee = SEED_PRODUCTS.find((p) => p.slug === 'heavyweight-boxy-studio-tee')!;
    const variant = tee.variants[0]; // $65.00

    const res = service.addItem(tee, variant, 1);
    expect(res.added).toBe(true);
    expect(service.itemCount()).toBe(1);
    expect(service.subtotalCents()).toBe(6500);
    expect(service.shippingCents()).toBe(1200);
    expect(service.totalCents()).toBe(7700);
  });

  it('unlocks complimentary shipping at or above $150', () => {
    const coat = SEED_PRODUCTS.find((p) => p.slug === 'double-faced-merino-overcoat')!;
    const variant = coat.variants[0]; // $380.00

    service.addItem(coat, variant, 1);
    expect(service.shippingCents()).toBe(0);
    expect(service.remainingForFreeShippingCents()).toBe(0);
    expect(service.totalCents()).toBe(38000);
  });

  it('enforces variant stock limits and rejects out-of-stock variants', () => {
    const coat = SEED_PRODUCTS.find((p) => p.slug === 'double-faced-merino-overcoat')!;
    const outOfStock = coat.variants.find((v) => v.stockQuantity === 0)!;
    const limited = coat.variants.find((v) => v.stockQuantity === 3)!;

    expect(service.addItem(coat, outOfStock, 1).added).toBe(false);

    service.addItem(coat, limited, 10);
    expect(service.items()[0].quantity).toBe(3);

    const overflow = service.addItem(coat, limited, 1);
    expect(overflow.added).toBe(false);
  });
});
