import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { formatMoney } from '../../core/config/store.config';
import { AuthService } from '../../core/services/auth.service';
import { CartService } from '../../core/services/cart.service';
import { OrderService } from '../../core/services/order.service';
import { SupabaseService } from '../../core/services/supabase.service';
import { ToastService } from '../../core/services/toast.service';

@Component({
  selector: 'app-checkout',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <div class="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
      <div class="mb-8">
        <a routerLink="/catalog" class="text-xs text-muted hover:text-ink">← Continue Shopping</a>
        <h1 class="font-serif text-3xl sm:text-4xl text-ink mt-2">Checkout</h1>
      </div>

      @if (cart.items().length === 0) {
        <div class="py-20 text-center space-y-4 bg-surface border border-border rounded-2xl">
          <p class="text-base font-medium text-ink">Your shopping bag is empty</p>
          <a
            routerLink="/catalog"
            class="inline-block px-6 py-2.5 rounded-full bg-stone-900 text-white text-sm font-medium"
          >
            Browse Catalog
          </a>
        </div>
      } @else {
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-10">
          <!-- Form -->
          <form
            [formGroup]="form"
            (ngSubmit)="submitOrder()"
            class="lg:col-span-7 space-y-8"
          >
            <!-- Contact -->
            <section class="bg-surface border border-border rounded-2xl p-6 space-y-4">
              <div class="flex items-center justify-between">
                <h2 class="text-sm font-semibold uppercase tracking-wider text-ink">
                  1. Contact Information
                </h2>
                @if (!auth.isAuthenticated()) {
                  <a routerLink="/login" [queryParams]="{ returnUrl: '/checkout' }" class="text-xs text-muted underline">
                    Have an account? Sign in
                  </a>
                }
              </div>

              <div>
                <label class="block text-xs font-medium text-muted mb-1.5">Email Address</label>
                <input
                  type="email"
                  formControlName="email"
                  placeholder="you@example.com"
                  class="w-full px-3.5 py-2.5 rounded-lg border border-border bg-canvas text-sm text-ink focus:outline-none focus:border-stone-900"
                />
                @if (form.controls.email.invalid && form.controls.email.touched) {
                  <p class="mt-1 text-xs text-red-600">Please enter a valid email address.</p>
                }
              </div>
            </section>

            <!-- Shipping Address -->
            <section class="bg-surface border border-border rounded-2xl p-6 space-y-4">
              <h2 class="text-sm font-semibold uppercase tracking-wider text-ink">
                2. Shipping Address
              </h2>

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div class="sm:col-span-2">
                  <label class="block text-xs font-medium text-muted mb-1.5">Full Name</label>
                  <input
                    type="text"
                    formControlName="fullName"
                    placeholder="Alex Rivera"
                    class="w-full px-3.5 py-2.5 rounded-lg border border-border bg-canvas text-sm text-ink focus:outline-none focus:border-stone-900"
                  />
                  @if (form.controls.fullName.invalid && form.controls.fullName.touched) {
                    <p class="mt-1 text-xs text-red-600">Full name is required.</p>
                  }
                </div>

                <div class="sm:col-span-2">
                  <label class="block text-xs font-medium text-muted mb-1.5">Street Address</label>
                  <input
                    type="text"
                    formControlName="line1"
                    placeholder="420 Mercer Street, Apt 4B"
                    class="w-full px-3.5 py-2.5 rounded-lg border border-border bg-canvas text-sm text-ink focus:outline-none focus:border-stone-900"
                  />
                  @if (form.controls.line1.invalid && form.controls.line1.touched) {
                    <p class="mt-1 text-xs text-red-600">Street address is required.</p>
                  }
                </div>

                <div>
                  <label class="block text-xs font-medium text-muted mb-1.5">City</label>
                  <input
                    type="text"
                    formControlName="city"
                    placeholder="New York"
                    class="w-full px-3.5 py-2.5 rounded-lg border border-border bg-canvas text-sm text-ink focus:outline-none focus:border-stone-900"
                  />
                  @if (form.controls.city.invalid && form.controls.city.touched) {
                    <p class="mt-1 text-xs text-red-600">City is required.</p>
                  }
                </div>

                <div>
                  <label class="block text-xs font-medium text-muted mb-1.5">State / Region</label>
                  <input
                    type="text"
                    formControlName="state"
                    placeholder="NY"
                    class="w-full px-3.5 py-2.5 rounded-lg border border-border bg-canvas text-sm text-ink focus:outline-none focus:border-stone-900"
                  />
                  @if (form.controls.state.invalid && form.controls.state.touched) {
                    <p class="mt-1 text-xs text-red-600">State or region is required.</p>
                  }
                </div>

                <div>
                  <label class="block text-xs font-medium text-muted mb-1.5">Postal Code</label>
                  <input
                    type="text"
                    formControlName="postalCode"
                    placeholder="10013"
                    class="w-full px-3.5 py-2.5 rounded-lg border border-border bg-canvas text-sm text-ink focus:outline-none focus:border-stone-900"
                  />
                  @if (form.controls.postalCode.invalid && form.controls.postalCode.touched) {
                    <p class="mt-1 text-xs text-red-600">Postal code is required.</p>
                  }
                </div>

                <div>
                  <label class="block text-xs font-medium text-muted mb-1.5">Country</label>
                  <input
                    type="text"
                    formControlName="country"
                    placeholder="United States"
                    class="w-full px-3.5 py-2.5 rounded-lg border border-border bg-canvas text-sm text-ink focus:outline-none focus:border-stone-900"
                  />
                  @if (form.controls.country.invalid && form.controls.country.touched) {
                    <p class="mt-1 text-xs text-red-600">Country is required.</p>
                  }
                </div>
              </div>
            </section>

            <!-- Payment -->
            <section class="bg-surface border border-border rounded-2xl p-6 space-y-4">
              <div class="flex items-center justify-between">
                <h2 class="text-sm font-semibold uppercase tracking-wider text-ink">
                  3. Payment via Stripe Checkout
                </h2>
                <span class="text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-stone-100 text-muted border border-border">
                  {{ supabase.isDemoMode() ? 'Simulated Test Mode' : 'Stripe Hosted' }}
                </span>
              </div>

              @if (supabase.isDemoMode()) {
                <div class="p-4 rounded-xl bg-canvas border border-border text-xs text-muted space-y-1.5">
                  <p class="font-medium text-ink">Demo Stripe Checkout Active</p>
                  <p>
                    No real card will be charged. Submitting simulates a verified Stripe payment, creates your order, and decrements variant inventory.
                  </p>
                </div>
              } @else {
                <p class="text-xs text-muted leading-relaxed">
                  You will be redirected to Stripe's secure hosted checkout to complete payment with card, Apple Pay, or Google Pay.
                </p>
              }

              @if (errorMessage()) {
                <div class="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
                  {{ errorMessage() }}
                </div>
              }

              <button
                type="submit"
                [disabled]="form.invalid || submitting()"
                class="w-full py-3.5 px-6 rounded-full bg-stone-900 text-white text-sm font-medium hover:bg-stone-800 disabled:opacity-45 transition-colors cursor-pointer"
              >
                @if (submitting()) {
                  Processing Order...
                } @else if (supabase.isDemoMode()) {
                  Place Simulated Order ({{ formatMoney(cart.totalCents()) }} — Demo, No Charge)
                } @else {
                  Pay {{ formatMoney(cart.totalCents()) }}
                }
              </button>
            </section>
          </form>

          <!-- Order Summary -->
          <aside class="lg:col-span-5">
            <div class="sticky top-24 bg-surface border border-border rounded-2xl p-6 space-y-5">
              <h2 class="text-sm font-semibold uppercase tracking-wider text-ink">
                Order Summary ({{ cart.itemCount() }})
              </h2>

              <div class="space-y-4 max-h-80 overflow-y-auto pr-1">
                @for (item of cart.items(); track item.variantId) {
                  <div class="flex gap-3.5">
                    <img
                      [src]="item.imageUrl"
                      [alt]="item.productName"
                      class="w-16 h-20 object-cover rounded-lg border border-border bg-stone-100 shrink-0"
                    />
                    <div class="flex-1 min-w-0">
                      <p class="text-sm font-medium text-ink truncate">{{ item.productName }}</p>
                      <p class="text-xs text-muted mt-0.5">
                        {{ item.colorName }} / {{ item.size }} · Qty {{ item.quantity }}
                      </p>
                      <p class="text-xs font-medium text-ink mt-1.5">
                        {{ formatMoney(item.unitPriceCents * item.quantity) }}
                      </p>
                    </div>
                  </div>
                }
              </div>

              <div class="border-t border-border pt-4 space-y-2 text-sm">
                <div class="flex justify-between text-muted">
                  <span>Subtotal</span>
                  <span>{{ formatMoney(cart.subtotalCents()) }}</span>
                </div>
                <div class="flex justify-between text-muted">
                  <span>Shipping</span>
                  <span>{{ cart.shippingCents() === 0 ? 'Complimentary' : formatMoney(cart.shippingCents()) }}</span>
                </div>
                <div class="flex justify-between font-semibold text-ink text-base pt-2 border-t border-border">
                  <span>Total</span>
                  <span>{{ formatMoney(cart.totalCents()) }}</span>
                </div>
              </div>
            </div>
          </aside>
        </div>
      }
    </div>
  `,
})
export class CheckoutComponent {
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);
  readonly cart = inject(CartService);
  readonly auth = inject(AuthService);
  readonly supabase = inject(SupabaseService);
  private readonly orders = inject(OrderService);
  private readonly toast = inject(ToastService);

  readonly formatMoney = formatMoney;
  readonly submitting = signal(false);
  readonly errorMessage = signal<string | null>(null);

  private readonly nonWhitespace = Validators.pattern(/\S/);

  readonly form = this.fb.nonNullable.group({
    email: [this.auth.currentUser()?.email ?? '', [Validators.required, Validators.email]],
    fullName: [this.auth.currentUser()?.fullName ?? '', [Validators.required, this.nonWhitespace]],
    line1: ['', [Validators.required, this.nonWhitespace]],
    city: ['', [Validators.required, this.nonWhitespace]],
    state: ['', [Validators.required, this.nonWhitespace]],
    postalCode: ['', [Validators.required, this.nonWhitespace]],
    country: ['United States', [Validators.required, this.nonWhitespace]],
  });

  async submitOrder(): Promise<void> {
    if (this.form.invalid || this.submitting()) {
      this.form.markAllAsTouched();
      return;
    }
    this.submitting.set(true);
    this.errorMessage.set(null);

    try {
      const value = this.form.getRawValue();
      const result = await this.orders.createCheckoutOrder({
        customerEmail: value.email.trim(),
        shippingAddress: {
          fullName: value.fullName.trim(),
          line1: value.line1.trim(),
          city: value.city.trim(),
          state: value.state.trim(),
          postalCode: value.postalCode.trim(),
          country: value.country.trim(),
        },
        items: this.cart.items(),
      });

      if (result.error) {
        this.errorMessage.set(result.error);
        return;
      }

      if (result.stripeCheckoutUrl) {
        window.location.href = result.stripeCheckoutUrl;
        return;
      }

      if (result.order) {
        this.cart.clear();
        this.toast.show(`Order ${result.order.orderNumber} confirmed!`, 'success');
        await this.router.navigate(['/order-confirmation', result.order.id]);
      }
    } catch (err) {
      this.errorMessage.set(
        err instanceof Error
          ? err.message
          : 'Unable to complete checkout right now. Please try again.'
      );
    } finally {
      this.submitting.set(false);
    }
  }
}
