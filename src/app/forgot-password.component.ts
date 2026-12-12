import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from './auth.service';

@Component({
  selector: 'app-forgot-password',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  template: `
    <form [formGroup]="form" (ngSubmit)="onSubmit()">
      <h2>Forgot Password</h2>
      <label for="email">Email</label>
      <input id="email" type="email" formControlName="email" />
      <button type="submit" [disabled]="form.invalid || loading">
        {{ loading ? 'Sending...' : 'Send Reset Link' }}
      </button>
      <p *ngIf="message">{{ message }}</p>
      <p *ngIf="error" style="color: #c62828;">{{ error }}</p>
      <a routerLink="/login">Back to Login</a>
    </form>
  `,
})
export class ForgotPasswordComponent {
  private fb = inject(FormBuilder);
  private auth = inject(AuthService);

  loading = false;
  message = '';
  error = '';

  form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
  });

  async onSubmit() {
    if (this.form.invalid || this.loading) return;

    this.loading = true;
    this.message = '';
    this.error = '';

    const { email } = this.form.getRawValue();
    const { error } = await this.auth.sendPasswordResetEmail(email);

    this.loading = false;
    if (error) {
      this.error = error.message;
      return;
    }

    this.message = 'If an account exists for that email, a reset link has been sent.';
  }
}