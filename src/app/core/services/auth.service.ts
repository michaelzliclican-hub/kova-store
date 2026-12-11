import { Injectable, computed, inject, signal } from '@angular/core';
import { SupabaseService } from './supabase.service';
import { UserProfile, UserRole } from '../models/user.model';

const DEMO_USER_STORAGE_KEY = 'kova_demo_user';

export const DEMO_CUSTOMER: UserProfile = {
  id: 'demo-customer-001',
  email: 'alex@example.com',
  fullName: 'Alex Rivera',
  role: 'customer',
  createdAt: '2026-09-15T08:00:00Z',
};

export const DEMO_ADMIN: UserProfile = {
  id: 'demo-admin-001',
  email: 'admin@kovastudio.co',
  fullName: 'Maya Chen (Admin)',
  role: 'admin',
  createdAt: '2026-08-01T08:00:00Z',
};

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private readonly supabase = inject(SupabaseService);

  private readonly _currentUser = signal<UserProfile | null>(null);
  private readonly _loading = signal<boolean>(false);

  readonly currentUser = this._currentUser.asReadonly();
  readonly loading = this._loading.asReadonly();
  readonly isAuthenticated = computed(() => this._currentUser() !== null);
  readonly isAdmin = computed(() => this._currentUser()?.role === 'admin');

  constructor() {
    this.restoreSession();
  }

  private async restoreSession(): Promise<void> {
    if (this.supabase.isDemoMode()) {
      const saved = this.readStorage();
      if (saved) {
        this._currentUser.set(saved);
      }
      return;
    }

    const client = this.supabase.client!;
    const { data } = await client.auth.getSession();
    if (data.session?.user) {
      await this.loadSupabaseProfile(data.session.user.id, data.session.user.email ?? '');
    }

    client.auth.onAuthStateChange(async (_event, session) => {
      if (session?.user) {
        await this.loadSupabaseProfile(session.user.id, session.user.email ?? '');
      } else {
        this._currentUser.set(null);
      }
    });
  }

  private async loadSupabaseProfile(userId: string, email: string): Promise<void> {
    const client = this.supabase.client!;
    const { data } = await client
      .from('profiles')
      .select('id, email, full_name, role, created_at')
      .eq('id', userId)
      .maybeSingle();

    if (data) {
      this._currentUser.set({
        id: data.id,
        email: data.email ?? email,
        fullName: data.full_name ?? email.split('@')[0],
        role: (data.role as UserRole) ?? 'customer',
        createdAt: data.created_at ?? new Date().toISOString(),
      });
    } else {
      this._currentUser.set({
        id: userId,
        email,
        fullName: email.split('@')[0],
        role: 'customer',
        createdAt: new Date().toISOString(),
      });
    }
  }

  async signIn(email: string, password: string): Promise<{ error?: string }> {
    this._loading.set(true);
    try {
      if (this.supabase.isDemoMode()) {
        const normalized = email.trim().toLowerCase();
        const isAdminEmail = normalized.includes('admin');
        const user: UserProfile = isAdminEmail
          ? { ...DEMO_ADMIN, email: normalized }
          : { ...DEMO_CUSTOMER, email: normalized, fullName: normalized.split('@')[0] };
        this._currentUser.set(user);
        this.writeStorage(user);
        return {};
      }

      const { data, error } = await this.supabase.client!.auth.signInWithPassword({
        email,
        password,
      });
      if (error) return { error: error.message };
      if (data.user) {
        await this.loadSupabaseProfile(data.user.id, data.user.email ?? email);
      }
      return {};
    } finally {
      this._loading.set(false);
    }
  }

  async signUp(fullName: string, email: string, password: string): Promise<{ error?: string }> {
    this._loading.set(true);
    try {
      if (this.supabase.isDemoMode()) {
        const user: UserProfile = {
          id: `demo-user-${Date.now()}`,
          email: email.trim().toLowerCase(),
          fullName: fullName.trim() || 'New Customer',
          role: 'customer',
          createdAt: new Date().toISOString(),
        };
        this._currentUser.set(user);
        this.writeStorage(user);
        return {};
      }

      const { data, error } = await this.supabase.client!.auth.signUp({
        email,
        password,
        options: {
          data: { full_name: fullName },
        },
      });
      if (error) return { error: error.message };
      if (data.user) {
        await this.loadSupabaseProfile(data.user.id, data.user.email ?? email);
      }
      return {};
    } finally {
      this._loading.set(false);
    }
  }

  signInAsDemo(role: UserRole): void {
    const user = role === 'admin' ? DEMO_ADMIN : DEMO_CUSTOMER;
    this._currentUser.set(user);
    this.writeStorage(user);
  }

  async signOut(): Promise<void> {
    if (!this.supabase.isDemoMode() && this.supabase.client) {
      await this.supabase.client.auth.signOut();
    }
    this._currentUser.set(null);
    this.clearStorage();
  }

  private readStorage(): UserProfile | null {
    try {
      const raw = localStorage.getItem(DEMO_USER_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as UserProfile) : null;
    } catch {
      return null;
    }
  }

  private writeStorage(user: UserProfile): void {
    try {
      localStorage.setItem(DEMO_USER_STORAGE_KEY, JSON.stringify(user));
    } catch {
      // ignore storage errors
    }
  }

  private clearStorage(): void {
    try {
      localStorage.removeItem(DEMO_USER_STORAGE_KEY);
    } catch {
      // ignore storage errors
    }
  }
}
