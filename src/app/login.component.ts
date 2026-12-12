import { Component, OnDestroy, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { SupabaseService } from './supabase.service';
import { Subscription } from '@supabase/supabase-js';

const ADMIN_EMAIL = 'gokulrajts22@gmail.com';

@Component({
  selector: 'hst-login',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
  <main class="auth-shell"><section class="auth-card">
    <a class="brand" routerLink="/"><img src="assets/hst-logo-new.webp" alt="HST logo"><span><b>HST</b><small>TRANSPORT & LOGISTICS</small></span></a>
    <div class="eyebrow"><span></span> SECURE PORTAL ACCESS</div>
    @if(mode==='login'){
      <h1>Welcome to <em>HST.</em></h1><p>Select your workspace, then sign in with the account created for you.</p>
      <div class="workspace-list" aria-label="Choose workspace">
        <button type="button" [class.chosen]="selectedRole==='admin'" (click)="selectRole('admin')"><span class="workspace-icon">▦</span><span><b>Administrator</b><small>Manage users, shipments and quote enquiries</small></span><span class="arrow">↗</span></button>
        <button type="button" [class.chosen]="selectedRole==='customer'" (click)="selectRole('customer')"><span class="workspace-icon">♙</span><span><b>Customer access</b><small>View shipments, tracking and quote requests</small></span><span class="arrow">↗</span></button>
        <button type="button" [class.chosen]="selectedRole==='company'" (click)="selectRole('company')"><span class="workspace-icon">▣</span><span><b>Company access</b><small>Manage company shipments and service requests</small></span><span class="arrow">↗</span></button>
      </div>
      @if(selectedRole){
        <div class="selected-workspace"><b>{{selectedRole==='admin'?'Administrator':selectedRole==='customer'?'Customer':'Company'}} sign in</b><button type="button" (click)="selectedRole=null">Change workspace</button></div>
        <form (ngSubmit)="signIn()">
          <label>Email address<input type="email" name="email" [(ngModel)]="email" autocomplete="username" required></label>
          <label>Password
            <div class="inline-field">
              <input [type]="showPassword ? 'text' : 'password'" name="password" [(ngModel)]="password" autocomplete="current-password" required>
              <button
                type="button"
                class="icon-btn"
                (click)="showPassword = !showPassword"
                [attr.aria-label]="showPassword ? 'Hide password' : 'Show password'"
                [title]="showPassword ? 'Hide password' : 'Show password'">
                @if(showPassword){
                  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/><line x1="1" y1="1" x2="23" y2="23"/></svg>
                } @else {
                  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                }
              </button>
            </div>
          </label>
          <button class="auth-button" [disabled]="busy">{{busy?'Signing in…':'Sign in securely'}}</button>
        </form>
        <button class="link-button" type="button" (click)="openForgot()">Forgot password?</button>
      }
    } @else if(mode==='forgot'){
      <h1>Reset your <em>password.</em></h1><p>We'll send a secure recovery link to the email address on your account.</p>
      <form (ngSubmit)="sendReset()">
        <label>Account email<input type="email" name="resetEmail" [(ngModel)]="email" required></label>
        <button class="auth-button" [disabled]="busy">{{busy?'Sending…':'Send recovery link'}}</button>
      </form>
      <button class="link-button" type="button" (click)="mode='login'">Back to sign in</button>
    } @else {
      <h1>Choose a new <em>password.</em></h1><p>Use at least 10 characters. Avoid reusing a previous password.</p>
      <form (ngSubmit)="updatePassword()">
        <label>New password
          <div class="inline-field">
            <input [type]="showNewPassword ? 'text' : 'password'" name="newPassword" [(ngModel)]="newPassword" minlength="10" autocomplete="new-password" required>
            <button
              type="button"
              class="icon-btn"
              (click)="showNewPassword = !showNewPassword"
              [attr.aria-label]="showNewPassword ? 'Hide password' : 'Show password'"
              [title]="showNewPassword ? 'Hide password' : 'Show password'">
              @if(showNewPassword){
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/><line x1="1" y1="1" x2="23" y2="23"/></svg>
              } @else {
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
              }
            </button>
          </div>
        </label>
        <label>Confirm password
          <div class="inline-field">
            <input [type]="showConfirmPassword ? 'text' : 'password'" name="confirmPassword" [(ngModel)]="confirmPassword" minlength="10" autocomplete="new-password" required>
            <button
              type="button"
              class="icon-btn"
              (click)="showConfirmPassword = !showConfirmPassword"
              [attr.aria-label]="showConfirmPassword ? 'Hide password' : 'Show password'"
              [title]="showConfirmPassword ? 'Hide password' : 'Show password'">
              @if(showConfirmPassword){
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/><line x1="1" y1="1" x2="23" y2="23"/></svg>
              } @else {
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
              }
            </button>
          </div>
        </label>
        <button class="auth-button" [disabled]="busy">{{busy?'Updating…':'Update password'}}</button>
      </form>
    }
    @if(message){<p class="message" [class.error]="isError" aria-live="polite">{{message}}</p>}
    @if(!configured){<div class="setup-warning"><b>Setup required</b><br>Add the Supabase publishable/anon key in <code>src/environments/environment.ts</code>, then run the database migration in <code>supabase/migrations</code>.</div>}
    <a class="back-link" routerLink="/">← Back to HST website</a>
  </section></main>`,
  styles: [`
  .auth-shell{min-height:100vh;display:grid;place-items:center;padding:28px;background:radial-gradient(ellipse at 20% 0%,#193b60,#07162c 68%);font-family:inherit}
  .auth-card{width:min(470px,100%);background:#fff;border-radius:22px;padding:38px;box-shadow:0 24px 80px #0005}
  .brand{display:flex;align-items:center;gap:10px;text-decoration:none;color:#10233e;margin-bottom:34px}.brand img{width:48px;height:48px;object-fit:contain}.brand b{display:block;font-size:23px}.brand small{display:block;font-size:9px;letter-spacing:1.5px}
  .eyebrow{font-size:10px;letter-spacing:1.8px;color:#8b96a6}.eyebrow span{display:inline-block;width:7px;height:7px;border-radius:50%;background:#f28b32;margin-right:8px}
  h1{font-size:34px;margin:15px 0 8px;color:#10233e}h1 em{color:#f28b32}p{color:#69778b;line-height:1.6;font-size:13px}
  form{display:grid;gap:15px;margin-top:22px}label{display:grid;gap:7px;font-size:12px;font-weight:700;color:#42516a}
  input{width:100%;box-sizing:border-box;padding:13px;border:1px solid #dce3ec;border-radius:9px;font:inherit;color:#1b2b42}
  input:focus{outline:2px solid #f7c18f;border-color:#ed8b3c}.inline-field{display:flex;gap:8px;align-items:center}.inline-field input{flex:1}
  .icon-btn{display:inline-flex;align-items:center;justify-content:center;width:42px;height:42px;border:1px solid #dce3ec;border-radius:9px;background:#fff;color:#42516a;cursor:pointer;flex-shrink:0}.icon-btn:hover{background:#f8fafc;color:#10233e}
  .auth-button{padding:14px;border:0;border-radius:9px;background:#f28b32;color:white;font-weight:800;cursor:pointer}.auth-button:disabled{opacity:.6;cursor:wait}
  .link-button{border:0;background:none;color:#245b83;margin-top:17px;padding:0;cursor:pointer;font-size:12px}.back-link{display:block;margin-top:24px;text-decoration:none;color:#245b83;font-size:12px}
  .workspace-list{display:grid;gap:9px;margin:20px 0}.workspace-list>button{display:grid;grid-template-columns:34px 1fr 18px;align-items:center;gap:12px;text-align:left;padding:13px;border:1px solid #dce3ec;border-radius:11px;background:#fff;color:#10233e;cursor:pointer}.workspace-list>button:hover,.workspace-list>button.chosen{border-color:#f28b32;background:#fffaf5;box-shadow:0 0 0 2px #f28b3220}.workspace-icon{color:#f28b32;font-size:22px;text-align:center}.workspace-list b,.workspace-list small{display:block}.workspace-list b{font-size:13px}.workspace-list small{font-size:11px;color:#718096;margin-top:4px;line-height:1.4}.workspace-list .arrow{color:#245b83}.selected-workspace{display:flex;align-items:center;justify-content:space-between;font-size:12px;color:#42516a;margin:16px 0 0}.selected-workspace button{border:0;background:none;color:#245b83;font-size:11px;cursor:pointer;padding:4px}.message{padding:11px;border-radius:8px;background:#eaf6ef;color:#237348}.message.error{background:#fff0ef;color:#b42318}
  .setup-warning{margin-top:20px;padding:13px;background:#fff5e9;color:#87500e;border-radius:9px;font-size:11px;line-height:1.6}.setup-warning code{font-size:10px}
  @media(max-width:520px){.auth-card{padding:25px}}
  `]
})
export class LoginComponent implements OnInit, OnDestroy {
  private supabase = inject(SupabaseService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);

  mode: 'login'|'forgot'|'update' = 'login';
  selectedRole: 'admin'|'customer'|'company'|null = null;
  email = '';
  password = '';
  newPassword = '';
  confirmPassword = '';
  showPassword = false;
  showNewPassword = false;
  showConfirmPassword = false;
  busy = false;
  message = '';
  isError = false;
  configured = this.supabase.configured;
  private recoverySubscription: Subscription | null = null;

  ngOnInit() {
    // Supabase redirects recovery links back to this route with mode=update-password.
    // Also listen for PASSWORD_RECOVERY because the PKCE code exchange can finish
    // after Angular has initialized this component.
    if (this.route.snapshot.queryParamMap.get('mode') === 'update-password') {
      this.mode = 'update';
    }
    this.recoverySubscription = this.supabase.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY') {
        this.mode = 'update';
        this.message = '';
        this.isError = false;
      }
    });
    const recoveryError = this.route.snapshot.queryParamMap.get('error_description');
    if (recoveryError) {
      this.isError = true;
      this.message = decodeURIComponent(recoveryError.replace(/\+/g, ' '));
    }
    const role = this.route.snapshot.queryParamMap.get('role');
    if (role === 'admin' || role === 'customer' || role === 'company') {
      this.selectedRole = role;
    }
  }

  ngOnDestroy() {
    this.recoverySubscription?.unsubscribe();
  }

  selectRole(role: 'admin'|'customer'|'company') {
    this.selectedRole = role;
    if (role === 'admin' && !this.email.trim()) {
      this.email = ADMIN_EMAIL;
    }
    this.message = '';
    this.isError = false;
  }

  openForgot() {
    this.mode = 'forgot';
    if (this.selectedRole === 'admin' && !this.email.trim()) {
      this.email = ADMIN_EMAIL;
    }
    this.message = '';
    this.isError = false;
  }

  private report(error: any) {
    this.isError = true;
    const status = error?.status;
    if (status === 429) {
      this.message = 'Too many recovery requests. Please wait a minute and try again.';
      return;
    }
    this.message = error?.message || 'Something went wrong. Please try again.';
  }

  async signIn() {
    if (this.busy) return;
    this.busy = true;
    this.message = '';
    this.isError = false;
    try {
      if (!this.selectedRole) {
        throw new Error('Please select a workspace before signing in.');
      }
      const normalizedEmail = this.email.trim().toLowerCase();
      const res: any = await this.supabase.signIn(normalizedEmail, this.password);
      // Authorization must come from the active database profile, never from
      // a client-side email allow-list or user-editable metadata.
      const role = String(res?.profile?.role ?? '').trim().toLowerCase();

      if (role !== this.selectedRole) {
        throw new Error('This account is not authorized for the selected workspace. Please choose the correct access type.');
      }
      const targetRoute = role === 'admin' ? '/admin' : role === 'company' ? '/company' : role === 'customer' ? '/customer' : null;
      if (!targetRoute) {
        throw new Error('Unrecognized account role.');
      }
      this.busy = false;
      await this.router.navigate([targetRoute]);
    } catch (e: any) {
      this.report(e);
    } finally {
      this.busy = false;
    }
  }

  async sendReset() {
    if (this.busy) return;
    this.busy = true;
    this.message = '';
    this.isError = false;
    try {
      const targetEmail = (this.email || (this.selectedRole === 'admin' ? ADMIN_EMAIL : '')).trim().toLowerCase();
      await this.supabase.requestPasswordReset(targetEmail);
      this.message = `If an account exists for ${targetEmail}, a recovery link has been sent.`;
    } catch (e: any) {
      this.report(e);
    } finally {
      this.busy = false;
    }
  }

  async updatePassword() {
    if (this.newPassword.length < 10) {
      this.isError = true;
      this.message = 'Use at least 10 characters.';
      return;
    }
    if (this.newPassword !== this.confirmPassword) {
      this.isError = true;
      this.message = 'The passwords do not match.';
      return;
    }
    if (this.busy) return;
    this.busy = true;
    this.message = '';
    this.isError = false;
    try {
      await this.supabase.updatePassword(this.newPassword);
      this.message = 'Password updated. You can now sign in.';
      this.mode = 'login';
      this.password = '';
      this.newPassword = '';
      this.confirmPassword = '';
    } catch (e: any) {
      this.report(e);
    } finally {
      this.busy = false;
    }
  }
}