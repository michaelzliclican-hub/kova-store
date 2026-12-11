import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { SupabaseService } from '../../../core/services/supabase.service';
import { ToastService } from '../../../core/services/toast.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [ReactiveFormsModule],
  template: `
    <div class="max-w-md mx-auto px-4 py-14 sm:py-20">
      <div class="bg-surface border border-border rounded-2xl p-8 space-y-6">
        <div class="space-y-1 text-center">
          <h1 class="font-serif text-3xl text-ink">
            {{ isRegisterMode() ? 'Create Account' : 'Welcome Back' }}
          </h1>
          <p class="text-sm text-muted">
            {{
              isRegisterMode()
                ? 'Join KOVA Studio to track orders and save shipping details.'
                : 'Sign in to view your orders or manage the storefront.'
            }}
          </p>
        </div>

        @if (adminRequired()) {
          <div class="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
            Admin access required. Sign in with an admin account to open the dashboard.
          </div>
        }

        @if (supabase.isDemoMode()) {
          <div class="p-4 rounded-xl bg-canvas border border-border space-y-3">
            <p class="text-xs font-semibold uppercase tracking-wider text-muted">
              Instant Demo Access
            </p>
            <div class="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                (click)="demoSignIn('customer')"
                class="py-2.5 px-3 rounded-lg border border-border bg-surface text-xs font-medium text-ink hover:border-stone-900 transition-colors cursor-pointer"
              >
                Demo Customer
              </button>
              <button
                type="button"
                (click)="demoSignIn('admin')"
                class="py-2.5 px-3 rounded-lg bg-stone-900 text-white text-xs font-medium hover:bg-stone-800 transition-colors cursor-pointer"
              >
                Demo Admin
              </button>
            </div>
          </div>

          <div class="relative flex items-center">
            <div class="flex-1 border-t border-border"></div>
            <span class="px-3 text-xs text-muted">or with email</span>
            <div class="flex-1 border-t border-border"></div>
          </div>
        }

        <form [formGroup]="form" (ngSubmit)="onSubmit()" class="space-y-4">
          @if (isRegisterMode()) {
            <div>
              <label class="block text-xs font-medium text-muted mb-1.5">Full Name</label>
              <input
                type="text"
                formControlName="fullName"
                placeholder="Alex Rivera"
                class="w-full px-3.5 py-2.5 rounded-lg border border-border bg-canvas text-sm text-ink focus:outline-none focus:border-stone-900"
              />
            </div>
          }

          <div>
            <label class="block text-xs font-medium text-muted mb-1.5">Email</label>
            <input
              type="email"
              formControlName="email"
              placeholder="alex@example.com"
              class="w-full px-3.5 py-2.5 rounded-lg border border-border bg-canvas text-sm text-ink focus:outline-none focus:border-stone-900"
            />
          </div>

          <div>
            <label class="block text-xs font-medium text-muted mb-1.5">Password</label>
            <input
              type="password"
              formControlName="password"
              placeholder="••••••••"
              class="w-full px-3.5 py-2.5 rounded-lg border border-border bg-canvas text-sm text-ink focus:outline-none focus:border-stone-900"
            />
          </div>

          @if (errorMessage()) {
            <p class="text-xs text-red-600">{{ errorMessage() }}</p>
          }

          <button
            type="submit"
            [disabled]="form.invalid || auth.loading()"
            class="w-full py-3 rounded-full bg-stone-900 text-white text-sm font-medium hover:bg-stone-800 disabled:opacity-45 transition-colors cursor-pointer"
          >
            {{ isRegisterMode() ? 'Create Account' : 'Sign In' }}
          </button>
        </form>

        <div class="text-center text-xs text-muted">
          @if (isRegisterMode()) {
            Already have an account?
            <button type="button" (click)="isRegisterMode.set(false)" class="text-ink font-medium underline ml-1 cursor-pointer">
              Sign in
            </button>
          } @else {
            New to KOVA Studio?
            <button type="button" (click)="isRegisterMode.set(true)" class="text-ink font-medium underline ml-1 cursor-pointer">
              Create an account
            </button>
          }
        </div>
      </div>
    </div>
  `,
})
export class LoginComponent {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  readonly auth = inject(AuthService);
  readonly supabase = inject(SupabaseService);
  private readonly toast = inject(ToastService);

  readonly isRegisterMode = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly adminRequired = signal(false);
  private returnUrl = '/account';

  readonly form = this.fb.nonNullable.group({
    fullName: [''],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(6)]],
  });

  constructor() {
    this.route.queryParamMap.subscribe((params) => {
      this.returnUrl = params.get('returnUrl') ?? '/account';
      this.adminRequired.set(params.get('adminRequired') === 'true');
    });
  }

  demoSignIn(role: 'customer' | 'admin'): void {
    this.auth.signInAsDemo(role);
    this.toast.show(
      role === 'admin' ? 'Signed in as Demo Admin' : 'Signed in as Demo Customer',
      'success'
    );
    const target = role === 'admin' && this.returnUrl === '/account' ? '/admin' : this.returnUrl;
    this.router.navigateByUrl(target);
  }

  async onSubmit(): Promise<void> {
    if (this.form.invalid) return;
    this.errorMessage.set(null);

    const { fullName, email, password } = this.form.getRawValue();
    const res = this.isRegisterMode()
      ? await this.auth.signUp(fullName, email, password)
      : await this.auth.signIn(email, password);

    if (res.error) {
      this.errorMessage.set(res.error);
      return;
    }

    this.toast.show('Signed in successfully', 'success');
    this.router.navigateByUrl(this.returnUrl);
  }
}
