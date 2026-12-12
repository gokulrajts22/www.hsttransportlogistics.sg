import { Injectable } from '@angular/core';
import {
  createClient,
  SupabaseClient,
  Session,
  AuthChangeEvent,
  Subscription,
} from '@supabase/supabase-js';
import { environment } from '../environments/environment';

export interface UserProfile {
  id: string;
  email: string;
  full_name: string | null;
  role: 'admin' | 'customer' | 'company' | string;
  company_id: string | null;
  active: boolean;
}

@Injectable({ providedIn: 'root' })
export class SupabaseService {
  readonly configured =
    /^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(environment.supabaseUrl.trim()) &&
    !!environment.supabaseAnonKey &&
    !/PASTE_SUPABASE_|YOUR_SUPABASE_|PASTE_YOUR_ANON_PUBLIC_KEY_HERE/i.test(
      environment.supabaseAnonKey
    );

  readonly client: SupabaseClient | null = this.configured
    ? createClient(environment.supabaseUrl.trim(), environment.supabaseAnonKey.trim(), {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: true,
        },
      })
    : null;

  private getResetRedirectUrl(): string {
    const baseUrl = (environment.appUrl || window.location.origin).trim().replace(/\/+$/, '');
    return `${baseUrl}/login?mode=update-password`;
  }

  private withTimeout<T>(
    promise: PromiseLike<T>,
    ms = 12000,
    message = 'Request timed out while contacting Supabase. Please try again.'
  ): Promise<T> {
    return new Promise<T>((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error(message)), ms);
      Promise.resolve(promise)
        .then((value) => {
          clearTimeout(timer);
          resolve(value);
        })
        .catch((err) => {
          clearTimeout(timer);
          reject(err);
        });
    });
  }

  formatError(error: unknown, fallback = 'Something went wrong. Please try again.'): string {
    if (!this.configured || !this.client) {
      return 'Supabase is not configured. Check environment.ts first.';
    }

    const raw =
      typeof error === 'object' && error !== null && 'message' in error
        ? String((error as { message?: unknown }).message ?? '')
        : String(error ?? '');

    if (/invalid login credentials|invalid email or password/i.test(raw)) {
      return 'Invalid email or password.';
    }
    if (/invalid api key|no api key found|api key.*(missing|invalid)|missing.*api key/i.test(raw)) {
      return 'Supabase rejected the API key. In Supabase Dashboard → Project Settings → API, copy the publishable key for this exact project and update src/environments/environment.ts. Do not use a service-role key.';
    }
    if (/rate limit|too many requests|email rate limit exceeded/i.test(raw)) {
      return 'Too many email requests were sent. Please wait a few minutes and check your Spam/Junk folder.';
    }
    if (/timed out/i.test(raw)) {
      return 'Connection timed out while reaching Supabase. Please check your network and try again.';
    }
    if (/fetch|network|failed to fetch|enotfound|econnrefused|err_name_not_resolved/i.test(raw)) {
      return 'Unable to connect to Supabase. Please check your internet connection or Supabase service status.';
    }
    return raw.trim() || fallback;
  }

  private ensureClient(): SupabaseClient {
    if (!this.configured || !this.client) {
      throw new Error('Add your Supabase publishable/anon key to src/environments/environment.ts first.');
    }
    return this.client;
  }

  onAuthStateChange(
    callback: (event: AuthChangeEvent, session: Session | null) => void
  ): Subscription | null {
    if (!this.client) return null;
    const {
      data: { subscription },
    } = this.client.auth.onAuthStateChange(callback);
    return subscription;
  }

  async session(): Promise<Session | null> {
    if (!this.client) return null;
    const { data, error } = await this.withTimeout(this.client.auth.getSession());
    if (error) throw new Error(this.formatError(error));
    return data.session;
  }

  async profile(userId: string): Promise<UserProfile> {
    const client = this.ensureClient();
    const { data, error } = await this.withTimeout(
      client
        .from('profiles')
        .select('id,email,full_name,role,company_id,active')
        .eq('id', userId)
        .single()
    );

    if (error) {
      throw new Error(this.formatError(error, 'Unable to load user profile.'));
    }
    if (!data) {
      throw new Error('User profile not found.');
    }
    if (!data.active) {
      try {
        await this.withTimeout(client.auth.signOut(), 5000);
      } catch {
        // Ignore signOut failure if offline
      }
      throw new Error('This account has been disabled. Contact HST support.');
    }

    return data as UserProfile;
  }

  async signIn(
    email: string,
    password: string
  ): Promise<{ user: NonNullable<Session>['user']; profile: UserProfile }> {
    const client = this.ensureClient();
    const trimmedEmail = email.trim();

    if (!trimmedEmail || !password) {
      throw new Error('Please enter both email and password.');
    }

    const { data, error } = await this.withTimeout(
      client.auth.signInWithPassword({ email: trimmedEmail, password })
    );

    if (error) {
      throw new Error(this.formatError(error));
    }
    if (!data.user) {
      throw new Error('Authentication succeeded without a user record.');
    }

    try {
      const profile = await this.profile(data.user.id);
      return { user: data.user, profile };
    } catch (err) {
      try {
        await this.withTimeout(client.auth.signOut(), 5000);
      } catch {
        // Ignore cleanup failure if connection dropped
      }
      throw err;
    }
  }

  async signOut(): Promise<void> {
    if (!this.client) return;
    const { error } = await this.withTimeout(this.client.auth.signOut(), 8000);
    if (error) throw new Error(this.formatError(error));
  }

  async requestPasswordReset(email: string): Promise<void> {
    const client = this.ensureClient();
    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      throw new Error('Please enter your email address.');
    }

    const { error } = await this.withTimeout(
      client.auth.resetPasswordForEmail(trimmedEmail, {
        redirectTo: this.getResetRedirectUrl(),
      })
    );
    if (error) throw new Error(this.formatError(error));
  }

  async updatePassword(password: string): Promise<void> {
    const client = this.ensureClient();
    if (!password || password.length < 6) {
      throw new Error('Please enter a new password with at least 6 characters.');
    }

    const { error } = await this.withTimeout(client.auth.updateUser({ password }));
    if (error) throw new Error(this.formatError(error));
  }

  async createAccount(
    email: string,
    password: string,
    fullName: string,
    role: 'customer' | 'company',
    companyName = ''
  ) {
    const client = this.ensureClient();
    const {
      data: { session },
    } = await this.withTimeout(client.auth.getSession());
    if (!session?.access_token) {
      throw new Error('Please sign in again.');
    }

    const { data, error } = await this.withTimeout(
      client.functions.invoke('admin-create-user', {
        body: {
          email: email.trim(),
          password,
          full_name: fullName,
          role,
          company_name: companyName,
        },
      })
    );

    if (error) throw new Error(this.formatError(error));
    if (data?.error) throw new Error(String(data.error));
    return data;
  }

  async listProfiles() {
    const client = this.ensureClient();
    const { data, error } = await this.withTimeout(
      client
        .from('profiles')
        .select('id,email,full_name,role,active,company_id,created_at')
        .order('created_at', { ascending: false })
    );
    if (error) throw new Error(this.formatError(error));
    return data || [];
  }

  async setAccountActive(id: string, active: boolean): Promise<void> {
    const client = this.ensureClient();
    const { error } = await this.withTimeout(
      client.from('profiles').update({ active }).eq('id', id)
    );
    if (error) throw new Error(this.formatError(error));
  }

  async listShipments() {
    const client = this.ensureClient();
    const { data, error } = await this.withTimeout(
      client.from('shipments').select('*').order('updated_at', { ascending: false })
    );
    if (error) throw new Error(this.formatError(error));
    return data || [];
  }

  async saveShipment(record: any, id?: string): Promise<void> {
    const client = this.ensureClient();
    const payload = {
      tracking_ref: String(record.tracking_ref).trim().toUpperCase(),
      customer_name: record.customer_name,
      customer_email: record.customer_email,
      cargo_type: record.cargo_type,
      service: record.service,
      origin: record.origin,
      destination: record.destination,
      status: record.status,
      eta: record.eta || null,
      company_id: record.company_id || null,
      notes: record.notes || '',
      public_notes: record.public_notes || '',
      updated_at: new Date().toISOString(),
    };

    if (id) {
      const { error } = await this.withTimeout(
        client.from('shipments').update(payload).eq('id', id)
      );
      if (error) throw new Error(this.formatError(error));
    } else {
      const { error } = await this.withTimeout(client.from('shipments').insert(payload));
      if (error) throw new Error(this.formatError(error));
    }
  }

  async deleteShipment(id: string): Promise<void> {
    const client = this.ensureClient();
    const { error } = await this.withTimeout(
      client.from('shipments').delete().eq('id', id)
    );
    if (error) throw new Error(this.formatError(error));
  }

  async addQuote(quote: any): Promise<void> {
    const client = this.ensureClient();
    const { error } = await this.withTimeout(
      client.from('quote_requests').insert({
        name: quote.name,
        email: quote.email,
        service: quote.service,
        shipment_type: quote.shipment,
        origin: quote.origin,
        destination: quote.destination,
        message: quote.message,
      })
    );
    if (error) throw new Error(this.formatError(error));
  }

  async listQuotes() {
    const client = this.ensureClient();
    const { data, error } = await this.withTimeout(
      client.from('quote_requests').select('*').order('created_at', { ascending: false })
    );
    if (error) throw new Error(this.formatError(error));
    return data || [];
  }

  async subscribeShipments(onChange: () => void) {
    if (!this.client) return null;
    const channel = this.client
      .channel('hst-shipment-changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'shipments' }, onChange)
      .subscribe();
    return channel;
  }

  async removeChannel(channel: any): Promise<void> {
    if (channel && this.client) {
      await this.client.removeChannel(channel);
    }
  }
}