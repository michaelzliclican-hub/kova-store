import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { STORE_CONFIG, formatMoney } from '../../core/config/store.config';

@Component({
  selector: 'app-footer',
  standalone: true,
  imports: [RouterLink],
  template: `
    <footer class="border-t border-border bg-surface mt-20">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 grid grid-cols-1 md:grid-cols-4 gap-10">
        <div class="md:col-span-2 space-y-3">
          <div class="text-base font-semibold tracking-[0.22em] uppercase text-ink">
            {{ config.brandName }}
          </div>
          <p class="text-sm text-muted max-w-sm leading-relaxed">
            {{ config.tagline }} Built with modern Angular Signals, Tailwind CSS, Supabase, and Stripe Checkout.
          </p>
        </div>

        <div class="space-y-2.5 text-sm">
          <div class="font-medium text-ink">Shop</div>
          <ul class="space-y-2 text-muted">
            <li><a routerLink="/catalog" class="hover:text-ink transition-colors">All Products</a></li>
            <li><a [routerLink]="['/catalog']" [queryParams]="{ category: 'outerwear' }" class="hover:text-ink transition-colors">Outerwear</a></li>
            <li><a [routerLink]="['/catalog']" [queryParams]="{ category: 'essentials' }" class="hover:text-ink transition-colors">Essentials</a></li>
            <li><a [routerLink]="['/catalog']" [queryParams]="{ category: 'accessories' }" class="hover:text-ink transition-colors">Accessories</a></li>
          </ul>
        </div>

        <div class="space-y-2.5 text-sm">
          <div class="font-medium text-ink">Account & Admin</div>
          <ul class="space-y-2 text-muted">
            <li><a routerLink="/account" class="hover:text-ink transition-colors">Order History</a></li>
            <li><a routerLink="/login" class="hover:text-ink transition-colors">Sign In / Demo Switch</a></li>
            <li><a routerLink="/admin" class="hover:text-ink transition-colors">Admin Dashboard</a></li>
            <li class="text-xs pt-1">{{ config.supportEmail }}</li>
          </ul>
        </div>
      </div>

      <div class="border-t border-border py-5 px-4 sm:px-6 lg:px-8">
        <div class="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-muted">
          <span>© 2026 {{ config.brandName }}. All rights reserved.</span>
          <span>Free shipping on orders over {{ formatMoney(config.freeShippingThresholdCents) }} · 30-day returns</span>
        </div>
      </div>
    </footer>
  `,
})
export class FooterComponent {
  readonly config = STORE_CONFIG;
  readonly formatMoney = formatMoney;
}
