import { Injectable, computed, inject, signal } from '@angular/core';
import { SupabaseService } from './supabase.service';
import { AuthService, DEMO_CUSTOMER } from './auth.service';
import { ProductService } from './product.service';
import { CartItem } from '../models/cart.model';
import { Order, OrderStatus, ShippingAddress } from '../models/order.model';
import { STORE_CONFIG } from '../config/store.config';

const DEMO_ORDERS_KEY = 'kova_demo_orders_v1';

const SEED_DEMO_ORDERS: Order[] = [
  {
    id: 'ord-demo-1001',
    orderNumber: 'KOVA-1042',
    userId: DEMO_CUSTOMER.id,
    customerEmail: DEMO_CUSTOMER.email,
    status: 'delivered',
    subtotalCents: 26000,
    shippingCents: 0,
    totalCents: 26000,
    shippingAddress: {
      fullName: 'Alex Rivera',
      line1: '420 Mercer Street, Apt 4B',
      city: 'New York',
      state: 'NY',
      postalCode: '10013',
      country: 'United States',
    },
    stripeSessionId: 'cs_test_demo_1042',
    createdAt: '2026-11-18T14:22:00Z',
    items: [
      {
        id: 'oi-1001-1',
        orderId: 'ord-demo-1001',
        variantId: 'var-pt-slt-m',
        productName: 'Relaxed Double-Pleat Trouser',
        variantLabel: 'Slate / M',
        imageUrl: 'https://images.unsplash.com/photo-1594938298603-c8148c4dae35?auto=format&fit=crop&w=900&q=85',
        unitPriceCents: 19500,
        quantity: 1,
      },
      {
        id: 'oi-1001-2',
        orderId: 'ord-demo-1001',
        variantId: 'var-ht-chk-m',
        productName: 'Heavyweight Boxy Studio Tee',
        variantLabel: 'Chalk / M',
        imageUrl: 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=900&q=85',
        unitPriceCents: 6500,
        quantity: 1,
      },
    ],
  },
  {
    id: 'ord-demo-1002',
    orderNumber: 'KOVA-1043',
    userId: null,
    customerEmail: 'jordan.lee@studio.io',
    status: 'paid',
    subtotalCents: 38000,
    shippingCents: 0,
    totalCents: 38000,
    shippingAddress: {
      fullName: 'Jordan Lee',
      line1: '880 Valencia St',
      city: 'San Francisco',
      state: 'CA',
      postalCode: '94110',
      country: 'United States',
    },
    stripeSessionId: 'cs_test_demo_1043',
    createdAt: '2026-12-09T09:15:00Z',
    items: [
      {
        id: 'oi-1002-1',
        orderId: 'ord-demo-1002',
        variantId: 'var-mc-cha-l',
        productName: 'Double-Faced Merino Overcoat',
        variantLabel: 'Charcoal / L',
        imageUrl: 'https://images.unsplash.com/photo-1539533018447-63fcce2678e3?auto=format&fit=crop&w=900&q=85',
        unitPriceCents: 38000,
        quantity: 1,
      },
    ],
  },
];

@Injectable({
  providedIn: 'root',
})
export class OrderService {
  private readonly supabase = inject(SupabaseService);
  private readonly auth = inject(AuthService);
  private readonly products = inject(ProductService);

  private readonly _orders = signal<Order[]>([]);
  private readonly _loading = signal<boolean>(false);

  readonly orders = this._orders.asReadonly();
  readonly loading = this._loading.asReadonly();

  readonly totalRevenueCents = computed(() =>
    this._orders()
      .filter((o) => o.status !== 'cancelled')
      .reduce((sum, o) => sum + o.totalCents, 0)
  );

  constructor() {
    this.loadOrders();
  }

  async loadOrders(): Promise<void> {
    this._loading.set(true);
    try {
      if (this.supabase.isDemoMode()) {
        const stored = this.readDemoOrders();
        if (stored && stored.length > 0) {
          this._orders.set(stored);
        } else {
          const initial = structuredClone(SEED_DEMO_ORDERS);
          this._orders.set(initial);
          this.writeDemoOrders(initial);
        }
        return;
      }

      const client = this.supabase.client!;
      const { data } = await client
        .from('orders')
        .select('*, order_items(*)')
        .order('created_at', { ascending: false });

      if (data) {
        this._orders.set(
          data.map((row: any) => ({
            id: row.id,
            orderNumber: row.order_number ?? `KOVA-${String(row.id).slice(0, 6).toUpperCase()}`,
            userId: row.user_id,
            customerEmail: row.customer_email,
            status: row.status as OrderStatus,
            subtotalCents: row.subtotal_cents ?? row.total_cents,
            shippingCents: row.shipping_cents ?? 0,
            totalCents: row.total_cents,
            shippingAddress: row.shipping_address,
            stripeSessionId: row.stripe_session_id,
            createdAt: row.created_at,
            items: (row.order_items ?? []).map((item: any) => ({
              id: item.id,
              orderId: item.order_id,
              variantId: item.variant_id,
              productName: item.product_name,
              variantLabel: item.variant_label,
              unitPriceCents: item.unit_price_cents,
              quantity: item.quantity,
            })),
          }))
        );
      }
    } finally {
      this._loading.set(false);
    }
  }

  getOrdersForCurrentUser(): Order[] {
    const user = this.auth.currentUser();
    if (!user) return [];
    return this._orders().filter(
      (o) =>
        o.userId === user.id ||
        o.customerEmail.toLowerCase() === user.email.toLowerCase()
    );
  }

  getOrderById(id: string): Order | undefined {
    return this._orders().find((o) => o.id === id);
  }

  async createCheckoutOrder(params: {
    customerEmail: string;
    shippingAddress: ShippingAddress;
    items: CartItem[];
  }): Promise<{ order?: Order; stripeCheckoutUrl?: string; error?: string }> {
    if (params.items.length === 0) {
      return { error: 'Your shopping bag is empty.' };
    }

    const subtotalCents = params.items.reduce(
      (sum, item) => sum + item.unitPriceCents * item.quantity,
      0
    );
    const shippingCents =
      subtotalCents >= STORE_CONFIG.freeShippingThresholdCents
        ? 0
        : STORE_CONFIG.flatShippingCents;
    const totalCents = subtotalCents + shippingCents;

    if (!this.supabase.isDemoMode() && this.supabase.client) {
      const { data, error } = await this.supabase.client.functions.invoke(
        'create-checkout-session',
        {
          body: {
            customerEmail: params.customerEmail,
            shippingAddress: params.shippingAddress,
            items: params.items.map((i) => ({
              variantId: i.variantId,
              quantity: i.quantity,
            })),
            successUrl: `${window.location.origin}/order-confirmation/{ORDER_ID}`,
            cancelUrl: `${window.location.origin}/checkout`,
          },
        }
      );

      if (error) return { error: error.message };
      if (data?.checkoutUrl) {
        return { stripeCheckoutUrl: data.checkoutUrl };
      }
      return { error: 'Unable to initialize Stripe Checkout session.' };
    }

    // Demo Mode: simulate Stripe Checkout success, persist order, and decrement variant stock
    const orderId = `ord-${Date.now()}`;
    const orderNumber = `KOVA-${Math.floor(1050 + Math.random() * 8900)}`;
    const user = this.auth.currentUser();

    const newOrder: Order = {
      id: orderId,
      orderNumber,
      userId: user?.id ?? null,
      customerEmail: params.customerEmail.trim().toLowerCase(),
      status: 'paid',
      subtotalCents,
      shippingCents,
      totalCents,
      shippingAddress: params.shippingAddress,
      stripeSessionId: `cs_test_demo_${Date.now()}`,
      createdAt: new Date().toISOString(),
      items: params.items.map((item, idx) => ({
        id: `oi-${orderId}-${idx}`,
        orderId,
        variantId: item.variantId,
        productName: item.productName,
        variantLabel: `${item.colorName} / ${item.size}`,
        imageUrl: item.imageUrl,
        unitPriceCents: item.unitPriceCents,
        quantity: item.quantity,
      })),
    };

    this._orders.update((list) => {
      const next = [newOrder, ...list];
      this.writeDemoOrders(next);
      return next;
    });

    this.products.decrementDemoStock(
      params.items.map((i) => ({ variantId: i.variantId, quantity: i.quantity }))
    );

    return { order: newOrder };
  }

  async updateOrderStatus(orderId: string, status: OrderStatus): Promise<{ error?: string }> {
    if (this.supabase.isDemoMode()) {
      this._orders.update((list) => {
        const next = list.map((o) => (o.id === orderId ? { ...o, status } : o));
        this.writeDemoOrders(next);
        return next;
      });
      return {};
    }

    const { error } = await this.supabase.client!
      .from('orders')
      .update({ status })
      .eq('id', orderId);
    if (error) return { error: error.message };

    this._orders.update((list) =>
      list.map((o) => (o.id === orderId ? { ...o, status } : o))
    );
    return {};
  }

  private readDemoOrders(): Order[] | null {
    try {
      const raw = localStorage.getItem(DEMO_ORDERS_KEY);
      return raw ? (JSON.parse(raw) as Order[]) : null;
    } catch {
      return null;
    }
  }

  private writeDemoOrders(orders: Order[]): void {
    try {
      localStorage.setItem(DEMO_ORDERS_KEY, JSON.stringify(orders));
    } catch {
      // ignore storage errors
    }
  }
}
