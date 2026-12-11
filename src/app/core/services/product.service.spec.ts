import { TestBed } from '@angular/core/testing';
import { ProductService } from './product.service';

describe('ProductService', () => {
  let service: ProductService;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({});
    service = TestBed.inject(ProductService);
  });

  it('loads seeded products in Demo Mode and filters by category and search', () => {
    expect(service.activeProducts().length).toBeGreaterThanOrEqual(8);

    const outerwear = service.filterProducts({ categorySlug: 'outerwear' });
    expect(outerwear.length).toBe(2);

    const search = service.filterProducts({ search: 'selvedge' });
    expect(search.length).toBe(1);
    expect(search[0].slug).toBe('japanese-selvedge-straight-jean');
  });

  it('decrements variant stock safely in Demo Mode', () => {
    const tee = service.getBySlug('heavyweight-boxy-studio-tee')!;
    const variant = tee.variants[0];
    const initialStock = variant.stockQuantity;

    service.decrementDemoStock([{ variantId: variant.id, quantity: 2 }]);
    const updated = service.getBySlug('heavyweight-boxy-studio-tee')!.variants[0];
    expect(updated.stockQuantity).toBe(initialStock - 2);
  });
});
