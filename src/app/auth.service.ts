import { Injectable, inject } from '@angular/core';
import {
  AuthChangeEvent,
  Session,
  SupabaseClient,
  createClient,
} from '@supabase/supabase-js';
import { environment } from '../environments/environment';
import { SupabaseService } from './supabase.service';

export type AuthStateChangeCallback = (
  event: AuthChangeEvent,
  session: Session | null
) => void | Promise<void>;

export interface AdminSignInResult {
  ok: boolean;
  error?: string;
  session?: Session | null;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly supabaseService = inject(SupabaseService);
  private readonly supabase: SupabaseClient;

  constructor() {
    this.supabase =
      (this.supabaseService as unknown as { client?: SupabaseClient }).client ??
      createClient(environment.supabaseUrl, environment.supabaseAnonKey);
  }

  private withTimeout<T>(promise: Promise<T>, ms = 12000, message = 'Request timed out. Please try again.'): Promise<T> {
    return new Promise<T>((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error(message)), ms);
      promise
        .then((val) => {
          clearTimeout(timer);
          resolve(val);
        })
        .catch((err) => {
          clearTimeout(timer);
          reject(err);
        });
    });
  }

  private formatAuthError(error: unknown): string {
    const raw =
      typeof error === 'object' && error !== null && 'message' in error
        ? String((error as { message?: unknown }).message ?? '')
        : String(error ?? '');

    if (/invalid login credentials|invalid email or password/i.test(raw)) {
      return 'Invalid email or password.';
    }
    if (/timed out/i.test(raw)) {
      return 'Connection timed out while contacting Supabase. Please check your network and try again.';
    }
    if (/fetch|network|failed to fetch|enotfound|refused/i.test(raw)) {
      return 'Unable to connect to Supabase. Please check your internet connection or service status.';
    }
    return raw || 'Sign-in failed. Please try again.';
  }

  sendPasswordResetEmail(email: string) {
    const baseUrl = environment.appUrl || window.location.origin;
    return this.supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${baseUrl}/reset-password`,
    });
  }

  async signInAdmin(email: string, password: string): Promise<AdminSignInResult> {
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      return { ok: false, error: 'Email and password are required.' };
    }

    try {
      const { data, error } = await this.withTimeout(
        this.supabase.auth.signInWithPassword({
          email: trimmedEmail,
          password,
        })
      );

      if (error) {
        return { ok: false, error: this.formatAuthError(error) };
      }

      const user = data.user;
      if (!user) {
        return { ok: false, error: 'Unable to retrieve user account details.' };
      }

      const profile = await this.withTimeout(this.supabaseService.profile(user.id));
      if (!profile || profile.role !== 'admin') {
        await this.supabase.auth.signOut();
        return {
          ok: false,
          error: 'Access denied: this account does not have Administrator privileges.',
        };
      }

      return { ok: true, session: data.session };
    } catch (err) {
      try {
        await this.supabase.auth.signOut();
      } catch {
        // Ignore cleanup errors if Supabase is unreachable
      }
      return { ok: false, error: this.formatAuthError(err) };
    }
  }

  updatePassword(newPassword: string) {
    return this.supabase.auth.updateUser({ password: newPassword });
  }

  getSession() {
    return this.supabase.auth.getSession();
  }

  onAuthStateChange(callback: AuthStateChangeCallback) {
    return this.supabase.auth.onAuthStateChange(async (event, session) => {
      await callback(event, session);
    });
  }
}