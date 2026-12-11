import { Injectable, signal } from '@angular/core';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { environment } from '../../../environments/environment';

@Injectable({
  providedIn: 'root',
})
export class SupabaseService {
  readonly client: SupabaseClient | null;
  readonly isDemoMode = signal<boolean>(true);

  constructor() {
    const hasConfig =
      Boolean(environment.supabaseUrl?.trim()) &&
      Boolean(environment.supabaseAnonKey?.trim());

    if (hasConfig) {
      this.client = createClient(environment.supabaseUrl, environment.supabaseAnonKey);
      this.isDemoMode.set(false);
    } else {
      this.client = null;
      this.isDemoMode.set(true);
    }
  }
}
