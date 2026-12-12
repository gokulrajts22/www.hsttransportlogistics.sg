import { Component, OnDestroy, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Subscription } from 'rxjs';
import { SupabaseService } from './supabase.service';

@Component({
  selector: 'app-reset-password',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  template: `
    <p *ngIf="checkingSession">Verifying reset link...</p>

    <form *ngIf="!checkingSession" [formGroup]="form" (ngSubmit)="onSubmit()">
      <h2>Reset Password</h2>

      <label for="password">New Password</label>
      <input id="password" type="password" formControlName="password" autocomplete="new-password" />

      <label for="confirmPassword">Confirm New Password</label>
      <input
        id="confirmPassword"
        type="password"
        formControlName="confirmPassword"
        autocomplete="new-password"
      />

      <p *ngIf="passwordMismatch" style="color: #c62828;">Passwords do not match.</p>

      <button type="submit" [disabled]="form.invalid || passwordMismatch || loading || !hasSession">
        {{ loading ? 'Updating...' : 'Set New Password' }}
      </button>

      <p *ngIf="message">{{ message }}</p>
      <p *ngIf="error" style="color: #c62828;">{{ error }}</p>
      <a routerLink="/login">Back to Login</a>
    </form>
  `,
})
export class ResetPasswordComponent implements OnInit, OnDestroy {
  private fb = inject(FormBuilder);
  private supabase = inject(SupabaseService);
  private router = inject(Router);

  checkingSession = true;
  hasSession = false;
  loading = false;
  message = '';
  error = '';

  private authSub: ReturnType<SupabaseService['onAuthStateChange']> = null;
  private formSub?: Subscription;
  private checkTimer?: ReturnType<typeof setTimeout>;
  private redirectTimer?: ReturnType<typeof setTimeout>;

  form = this.fb.nonNullable.group({
    password: ['', [Validators.required, Validators.minLength(8)]],
    confirmPassword: ['', [Validators.required]],
  });

  get passwordMismatch(): boolean {
    const { password, confirmPassword } = this.form.getRawValue();
    return !!confirmPassword && password !== confirmPassword;
  }

  private activateSession() {
    clearTimeout(this.checkTimer);
    this.hasSession = true;
    this.error = '';
    this.checkingSession = false;
  }

  private async verifySession(): Promise<boolean> {
    try {
      const currentSession = await this.supabase.session();
      if (currentSession) {
        this.activateSession();
        return true;
      }
      return false;
    } catch (err) {
      this.error = this.supabase.formatError(err, 'Unable to verify reset session.');
      return false;
    }
  }

  async ngOnInit() {
    this.formSub = this.form.valueChanges.subscribe(() => {
      if (this.error && !this.loading) {
        this.error = '';
      }
    });

    this.authSub = this.supabase.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY' || session) {
        this.activateSession();
      }
    });

    if (await this.verifySession()) {
      return;
    }

    // Give PKCE / URL token exchange time to complete before marking link invalid/expired
    this.checkTimer = setTimeout(async () => {
      const hasValidSession = await this.verifySession();
      if (!hasValidSession) {
        this.checkingSession = false;
        if (!this.error) {
          this.error = 'Reset link is invalid or expired. Request a new reset email.';
        }
      }
    }, 2500);
  }

  ngOnDestroy() {
    this.authSub?.unsubscribe();
    this.formSub?.unsubscribe();
    clearTimeout(this.checkTimer);
    clearTimeout(this.redirectTimer);
  }

  async onSubmit() {
    if (this.form.invalid || this.passwordMismatch || this.loading || !this.hasSession) return;

    const { password } = this.form.getRawValue();
    this.loading = true;
    this.error = '';
    this.message = '';

    try {
      await this.supabase.updatePassword(password);
      this.message = 'Password updated. Redirecting to login...';
      this.redirectTimer = setTimeout(() => {
        void this.router.navigate(['/login']);
      }, 1200);
    } catch (err) {
      this.error = this.supabase.formatError(err, 'Could not update password.');
    } finally {
      this.loading = false;
    }
  }
}