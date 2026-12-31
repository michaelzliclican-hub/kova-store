import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-admin-layout',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, RouterOutlet],
  template: `
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div class="flex flex-col lg:flex-row gap-8">
        <!-- Sidebar -->
        <aside class="lg:w-56 shrink-0">
          <div class="sticky top-24 bg-surface border border-border rounded-2xl p-4 space-y-1.5">
            <div class="px-3 py-2 text-[11px] font-semibold uppercase tracking-widest text-muted">
              Admin Studio
            </div>

            <a
              routerLink="/admin"
              routerLinkActive="bg-stone-900 !text-white hover:!bg-stone-800"
              [routerLinkActiveOptions]="{ exact: true }"
              class="block px-3 py-2 rounded-lg text-sm font-medium text-ink hover:bg-stone-100 transition-colors"
            >
              Overview
            </a>
            <a
              routerLink="/admin/products"
              routerLinkActive="bg-stone-900 !text-white hover:!bg-stone-800"
              class="block px-3 py-2 rounded-lg text-sm font-medium text-ink hover:bg-stone-100 transition-colors"
            >
              Products & Variants
            </a>
            <a
              routerLink="/admin/orders"
              routerLinkActive="bg-stone-900 !text-white hover:!bg-stone-800"
              class="block px-3 py-2 rounded-lg text-sm font-medium text-ink hover:bg-stone-100 transition-colors"
            >
              Orders
            </a>

            <div class="pt-3 mt-3 border-t border-border">
              <a
                routerLink="/"
                class="block px-3 py-2 rounded-lg text-xs text-muted hover:text-ink transition-colors"
              >
                ← Back to Storefront
              </a>
            </div>
          </div>
        </aside>

        <!-- Main Content -->
        <main class="flex-1 min-w-0">
          <router-outlet />
        </main>
      </div>
    </div>
  `,
})
export class AdminLayoutComponent {}
