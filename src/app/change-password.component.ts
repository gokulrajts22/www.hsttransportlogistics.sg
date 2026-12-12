import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { AuthService } from './auth.service';

@Component({
  selector: 'app-change-password',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <form [formGroup]="form" (ngSubmit)="onSubmit()">
      <h3>Change Password</h3>

      <label for="newPassword">New Password</label>
      <input id="newPassword" type="password" formControlName="newPassword" />

      <label for="confirmPassword">Confirm New Password</label>
      <input id="confirmPassword" type="password" formControlName="confirmPassword" />

      <button type="submit" [disabled]="form.invalid || loading">
        {{ loading ? 'Saving...' : 'Update Password' }}
      </button>

      <p *ngIf="message">{{ message }}</p>
      <p *ngIf="error" style="color: #c62828;">{{ error }}</p>
    </form>
  `,
})
export class ChangePasswordComponent {
  private fb = inject(FormBuilder);
  private auth = inject(AuthService);

  loading = false;
  message = '';
  error = '';

  form = this.fb.nonNullable.group({
    newPassword: ['', [Validators.required, Validators.minLength(8)]],
    confirmPassword: ['', [Validators.required]],
  });

  async onSubmit() {
    if (this.form.invalid || this.loading) return;

    const { newPassword, confirmPassword } = this.form.getRawValue();
    if (newPassword !== confirmPassword) {
      this.error = 'New passwords do not match.';
      return;
    }

    this.loading = true;
    this.error = '';
    this.message = '';

    const { error } = await this.auth.updatePassword(newPassword);
    this.loading = false;

    if (error) {
      this.error = error.message;
      return;
    }

    this.message = 'Password changed successfully.';
    this.form.reset();
  }
}