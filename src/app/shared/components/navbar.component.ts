import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { STORE_CONFIG } from '../../core/config/store.config';
import { AuthService } from '../../core/services/auth.service';
import { CartService } from '../../core/services/cart.service';
import { SupabaseService } from '../../core/services/supabase.service';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [RouterLink, RouterLinkActive],
  template: `
    @if (supabase.isDemoMode()) {
      <div class="bg-stone-900 text-stone-200 text-xs py-1.5 px-4 text-center tracking-wide">
        <span class="font-medium text-white">Demo Mode</span>
        — Running with local seeded data & simulated Stripe Checkout.
        <a routerLink="/login" class="underline underline-offset-2 ml-1.5 hover:text-white">
          Switch Customer / Admin
        </a>
      </div>
    }

    <header class="sticky top-0 z-40 bg-canvas/90 backdrop-blur-md border-b border-border">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        <!-- Brand -->
        <div class="flex items-center gap-8">
          <a
            routerLink="/"
            class="text-lg font-semibold tracking-[0.22em] uppercase text-ink hover:opacity-80 transition-opacity"
          >
            {{ config.shortName }}
          </a>

          <!-- Desktop Nav -->
          <nav class="hidden md:flex items-center gap-6 text-sm text-muted">
            <a
              routerLink="/catalog"
              routerLinkActive="text-ink font-medium"
              [routerLinkActiveOptions]="{ exact: true }"
              class="hover:text-ink transition-colors"
            >
              Shop All
            </a>
            <a
              [routerLink]="['/catalog']"
              [queryParams]="{ category: 'outerwear' }"
              class="hover:text-ink transition-colors"
            >
              Outerwear
            </a>
            <a
              [routerLink]="['/catalog']"
              [queryParams]="{ category: 'essentials' }"
              class="hover:text-ink transition-colors"
            >
              Essentials
            </a>
            <a
              [routerLink]="['/catalog']"
              [queryParams]="{ category: 'bottoms' }"
              class="hover:text-ink transition-colors"
            >
              Bottoms
            </a>
            <a
              [routerLink]="['/catalog']"
              [queryParams]="{ category: 'accessories' }"
              class="hover:text-ink transition-colors"
            >
              Accessories
            </a>
          </nav>
        </div>

        <!-- Right Actions -->
        <div class="flex items-center gap-2 sm:gap-4">
          @if (auth.isAdmin()) {
            <a
              routerLink="/admin"
              routerLinkActive="bg-stone-900 text-white"
              class="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border border-border text-ink hover:bg-stone-900 hover:text-white transition-colors"
            >
              Admin
            </a>
          }

          @if (auth.isAuthenticated()) {
            <a
              routerLink="/account"
              routerLinkActive="text-ink font-medium"
              class="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-sm text-muted hover:text-ink transition-colors"
              title="Account"
            >
              <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.75">
                <path stroke-linecap="round" stroke-linejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" />
              </svg>
              <span class="hidden sm:inline max-w-[120px] truncate">{{ auth.currentUser()?.fullName }}</span>
            </a>
          } @else {
            <a
              routerLink="/login"
              class="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-sm text-muted hover:text-ink transition-colors"
            >
              Sign in
            </a>
          }

          <!-- Cart Trigger -->
          <button
            type="button"
            (click)="cart.openDrawer()"
            class="relative inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-border bg-surface hover:border-stone-400 transition-colors text-sm font-medium cursor-pointer"
            aria-label="Open shopping bag"
          >
            <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.75">
              <path stroke-linecap="round" stroke-linejoin="round" d="M15.75 10.5V6a3.75 3.75 0 10-7.5 0v4.5m11.356-1.993l1.263 12c.07.665-.45 1.243-1.119 1.243H4.25a1.125 1.125 0 01-1.12-1.243l1.264-12A1.125 1.125 0 015.513 7.5h12.974c.576 0 1.059.435 1.119 1.007z" />
            </svg>
            <span>Bag</span>
            @if (cart.itemCount() > 0) {
              <span class="inline-flex items-center justify-center min-w-5 h-5 px-1.5 text-[11px] font-semibold rounded-full bg-stone-900 text-white">
                {{ cart.itemCount() }}
              </span>
            }
          </button>

          <!-- Mobile menu button -->
          <button
            type="button"
            (click)="mobileOpen.set(!mobileOpen())"
            class="md:hidden p-2 text-ink hover:bg-stone-100 rounded-md cursor-pointer"
            aria-label="Toggle navigation menu"
          >
            <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.75">
              @if (mobileOpen()) {
                <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
              } @else {
                <path stroke-linecap="round" stroke-linejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5" />
              }
            </svg>
          </button>
        </div>
      </div>

      <!-- Mobile Nav -->
      @if (mobileOpen()) {
        <div class="md:hidden border-t border-border bg-surface px-4 py-4 space-y-2 text-sm">
          <a (click)="closeMobile()" routerLink="/catalog" class="block py-1.5 text-ink font-medium">Shop All</a>
          <a (click)="closeMobile()" [routerLink]="['/catalog']" [queryParams]="{ category: 'outerwear' }" class="block py-1.5 text-muted">Outerwear</a>
          <a (click)="closeMobile()" [routerLink]="['/catalog']" [queryParams]="{ category: 'essentials' }" class="block py-1.5 text-muted">Essentials</a>
          <a (click)="closeMobile()" [routerLink]="['/catalog']" [queryParams]="{ category: 'bottoms' }" class="block py-1.5 text-muted">Bottoms</a>
          <a (click)="closeMobile()" [routerLink]="['/catalog']" [queryParams]="{ category: 'accessories' }" class="block py-1.5 text-muted">Accessories</a>
          @if (auth.isAdmin()) {
            <a (click)="closeMobile()" routerLink="/admin" class="block py-1.5 text-ink font-medium border-t border-border pt-2">Admin Dashboard</a>
          }
        </div>
      }
    </header>
  `,
})
export class NavbarComponent {
  readonly config = STORE_CONFIG;
  readonly auth = inject(AuthService);
  readonly cart = inject(CartService);
  readonly supabase = inject(SupabaseService);
  private readonly router = inject(Router);

  readonly mobileOpen = signal(false);

  closeMobile(): void {
    this.mobileOpen.set(false);
  }
}
