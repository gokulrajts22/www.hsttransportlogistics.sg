import { Component, OnDestroy } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ChangePasswordComponent } from './change-password.component';
interface Shipment {
  ref: string;
  customer: string;
  email: string;
  cargoType: 'Import' | 'Export';
  service: string;
  origin: string;
  destination: string;
  status: string;
  eta: string;
  updatedAt: string;
  notes: string;
}

interface Quote {
  id: string;
  name: string;
  email: string;
  service: string;
  shipment: string;
  origin: string;
  destination: string;
  message: string;
  createdAt: string;
}

interface ManagedAccount {
  id: string;
  accountType: 'customer' | 'company';
  username: string;
  gmail: string;
  password: string;
  companyName: string;
  companyCode: string;
  companyAddress: string;
  enabled: boolean;
  createdAt: string;
}

interface AdminAuthState {
  email: string;
  password: string;
  supabaseEnabled: boolean;
  supabaseUrl: string;
  supabaseAnonKey: string;
}

const SHIP_KEY = 'hst_shipments_v1';
const QUOTE_KEY = 'hst_quotes_v1';
const SUPPORT_KEY = 'hst_support_v1';
const ACCOUNTS_KEY = 'hst_managed_accounts_v1';
const ADMIN_AUTH_KEY = 'hst_admin_auth_v1';
const DEFAULT_ADMIN_PASSWORD = 'Admin@1234'; // 10 characters

const seed: Shipment[] = [
  {
    ref: 'HST-24081',
    customer: 'Northstar Trading',
    email: 'ops@northstar.example',
    cargoType: 'Import',
    service: 'Ocean Freight',
    origin: 'Singapore',
    destination: 'Chennai',
    status: 'In transit',
    eta: '2026-12-14',
    updatedAt: new Date().toISOString(),
    notes: 'Container departed origin port.'
  },
  {
    ref: 'HST-24076',
    customer: 'Pacific Components',
    email: 'logistics@pacific.example',
    cargoType: 'Export',
    service: 'Air Freight',
    origin: 'Shanghai',
    destination: 'Singapore',
    status: 'Customs clearance',
    eta: '2026-12-12',
    updatedAt: new Date().toISOString(),
    notes: 'Documents under customs review.'
  },
  {
    ref: 'HST-24052',
    customer: 'Northstar Trading',
    email: 'ops@northstar.example',
    cargoType: 'Import',
    service: 'Road Transport',
    origin: 'Mumbai',
    destination: 'Singapore',
    status: 'Delivered',
    eta: '2026-11-28',
    updatedAt: new Date().toISOString(),
    notes: 'Shipment delivered successfully.'
  }
];

const accountSeed: ManagedAccount[] = [
  {
    id: 'acc-1',
    accountType: 'company',
    username: 'northstar_co',
    gmail: 'ops@northstar.example',
    password: 'Company@12',
    companyName: 'Northstar Trading',
    companyCode: 'GST-29ABCDE1234F1Z5',
    companyAddress: 'Chennai Port Logistics Park',
    enabled: true,
    createdAt: new Date().toISOString()
  },
  {
    id: 'acc-2',
    accountType: 'customer',
    username: 'cust_demo',
    gmail: 'customer@example.com',
    password: 'Custom@123',
    companyName: 'Northstar Trading',
    companyCode: '',
    companyAddress: '',
    enabled: true,
    createdAt: new Date().toISOString()
  }
];

const ADMIN_RECOVERY_EMAIL = 'gokulrajts22@gmail.com';

const defaultAdminAuth: AdminAuthState = {
  email: ADMIN_RECOVERY_EMAIL,
  password: DEFAULT_ADMIN_PASSWORD,
  supabaseEnabled: false,
  supabaseUrl: '',
  supabaseAnonKey: ''
};

@Component({
  selector: 'hst-portal',
  standalone: true,
  imports: [CommonModule, RouterLink, FormsModule],
  template: `
    <div class="portal-layout">
      <aside class="sidebar">
        <a class="brand inverse" routerLink="/">
          <img src="assets/hst-logo-new.webp" alt="HST">
          <span><b>HST</b><small>TRANSPORT & LOGISTICS</small></span>
        </a>
        <div class="side-caption">{{ roleLabel }} WORKSPACE</div>
        <a class="side-link" [class.active]="tab==='overview'" (click)="tab='overview'">▦ Overview</a>
        <a class="side-link" [class.active]="tab==='shipments'" (click)="tab='shipments'">⌖ Shipments</a>
        @if (role==='admin') {
          <a class="side-link" [class.active]="tab==='accounts'" (click)="tab='accounts'">⚿ Accounts & Admin</a>
        }
        <a class="side-link" [class.active]="tab==='quotes'" (click)="tab='quotes'">▤ Quotes & requests</a>
        <a class="side-link" [class.active]="tab==='support'" (click)="tab='support'">♙ Customer support</a>
        @if (canManageData) {
          <a class="side-link" [class.active]="tab==='data'" (click)="tab='data'">⇅ Import / Export data</a>
        }
        <a class="side-link" routerLink="/">↩ Public website</a>
        <div class="side-bottom">
          {{ adminAuth.supabaseEnabled ? 'SUPABASE SYNC ENABLED' : 'LOCAL PREVIEW · DATA SAVED IN THIS BROWSER' }}
        </div>
      </aside>

      <main class="portal-main">
        <header class="portal-top">
          <div>
            <small>HST TRANSPORT & LOGISTICS / PORTAL</small>
            <h1>{{ roleLabel }} dashboard</h1>
          </div>
          <a class="btn btn-outline" routerLink="/login">Switch access</a>
        </header>

        <div class="demo-alert">
          <b>Development preview</b> — Records persist in this browser using local storage (with optional Supabase REST sync toggle). Real multi-user auth, server sync and carrier GPS feeds require a secure backend.
        </div>

        @if (tab==='overview') {
          <section class="welcome-row">
            <div>
              <h2>{{ welcome }}</h2>
              <p>{{ role === 'company' ? 'Company freight overview, active shipments, import/export data and enquiries.' : 'Import, export, customer requests and shipment activity.' }}</p>
            </div>
            <span class="date-chip">{{ today }}</span>
          </section>

          <section class="metric-grid">
            <article class="metric">
              <small>{{ role === 'company' ? 'Company shipments' : 'Total shipments' }}</small>
              <b>{{ visibleShipments.length }}</b>
              <span>{{ role === 'company' ? 'Assigned company records' : 'Saved shipment records' }}</span>
            </article>
            <article class="metric">
              <small>In transit</small>
              <b>{{ inTransit }}</b>
              <span>Moving through the network</span>
            </article>
            <article class="metric">
              <small>Delivered</small>
              <b>{{ delivered }}</b>
              <span>Completed shipments</span>
            </article>
            <article class="metric">
              <small>{{ role === 'admin' ? 'Active accounts' : 'Open quote requests' }}</small>
              <b>{{ role === 'admin' ? enabledAccountsCount : quotes.length }}</b>
              <span>{{ role === 'admin' ? accounts.length + ' total customer & company logins' : 'Customer enquiries' }}</span>
            </article>
          </section>

          <section class="panel">
            <div class="panel-heading">
              <div>
                <h3>{{ role === 'company' ? 'Company recent shipments' : 'Recent shipments' }}</h3>
                <p>{{ role === 'company' ? 'Latest import and export activity for your company' : 'Latest shipment activity' }}</p>
              </div>
              <div class="actions">
                @if (role === 'admin') {
                  <button class="btn btn-outline" (click)="tab='accounts'; openNewAccount('customer')">＋ Customer / Company</button>
                }
                @if (canManageData) {
                  <button class="btn btn-outline" (click)="tab='data'">⇅ Import / Export data</button>
                }
                <button class="btn btn-orange" (click)="tab='shipments'; newShipment()">＋ Add shipment</button>
              </div>
            </div>
            <div class="table-wrap">
              <table>
                <thead>
                  <tr><th>Reference</th><th>Customer</th><th>Type</th><th>Route</th><th>Status</th></tr>
                </thead>
                <tbody>
                  @for (s of visibleShipments.slice(0, 5); track s.ref) {
                    <tr>
                      <td><b>{{ s.ref }}</b></td>
                      <td>{{ s.customer }}</td>
                      <td>{{ s.cargoType }}</td>
                      <td>{{ s.origin }} → {{ s.destination }}</td>
                      <td><span class="status">{{ s.status }}</span></td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          </section>
        }

        @if (tab==='shipments') {
          <section class="panel">
            <div class="panel-heading">
              <div>
                <h3>Shipment management</h3>
                <p>{{ canManageData ? 'Create, edit, update and remove cargo records.' : 'View your shipment records.' }}</p>
              </div>
              @if (canManageData) {
                <div class="actions">
                  <button class="btn btn-outline" (click)="exportShipments('json')">Export JSON</button>
                  <button class="btn btn-orange" (click)="newShipment()">＋ Add shipment</button>
                </div>
              }
            </div>
            <div class="toolbar">
              <input [(ngModel)]="filter" placeholder="Search reference, customer or route">
              <select [(ngModel)]="typeFilter">
                <option value="All">All cargo</option>
                <option>Import</option>
                <option>Export</option>
              </select>
            </div>
            <div class="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Reference</th><th>Customer</th><th>Cargo</th><th>Service</th><th>Route</th><th>Status</th><th>ETA</th>
                    @if (canManageData) { <th>Actions</th> }
                  </tr>
                </thead>
                <tbody>
                  @for (s of filteredShipments; track s.ref) {
                    <tr>
                      <td><b>{{ s.ref }}</b></td>
                      <td>{{ s.customer }}<small class="subline">{{ s.email }}</small></td>
                      <td>{{ s.cargoType }}</td>
                      <td>{{ s.service }}</td>
                      <td>{{ s.origin }} → {{ s.destination }}</td>
                      <td><span class="status">{{ s.status }}</span></td>
                      <td>{{ s.eta }}</td>
                      @if (canManageData) {
                        <td class="nowrap">
                          <button class="text-button" (click)="editShipment(s)">Edit</button>
                          <button class="text-button danger" (click)="deleteShipment(s.ref)">Delete</button>
                        </td>
                      }
                    </tr>
                  } @empty {
                    <tr><td colspan="8">No shipments match your search.</td></tr>
                  }
                </tbody>
              </table>
            </div>
          </section>

          @if (canManageData && editing) {
            <section class="panel editor">
              <h3>{{ editingRef ? 'Edit shipment' : 'Add shipment' }}</h3>
              <form (ngSubmit)="saveShipment()">
                <div class="form-grid">
                  <label>Tracking reference<input required [(ngModel)]="form.ref" name="ref" [disabled]="!!editingRef"></label>
                  <label>Customer / company<input required [(ngModel)]="form.customer" name="customer"></label>
                  <label>Customer email<input type="email" [(ngModel)]="form.email" name="email"></label>
                  <label>Cargo type<select [(ngModel)]="form.cargoType" name="cargoType"><option>Import</option><option>Export</option></select></label>
                  <label>Service<select [(ngModel)]="form.service" name="service"><option>Ocean Freight</option><option>Air Freight</option><option>Road Transport</option><option>Rail Freight</option><option>Express Delivery</option><option>Warehousing</option></select></label>
                  <label>Status<select [(ngModel)]="form.status" name="status"><option>Booked</option><option>Picked up</option><option>In transit</option><option>Customs clearance</option><option>Out for delivery</option><option>Delivered</option><option>On hold</option></select></label>
                  <label>Origin<input required [(ngModel)]="form.origin" name="origin"></label>
                  <label>Destination<input required [(ngModel)]="form.destination" name="destination"></label>
                  <label>Estimated arrival<input type="date" [(ngModel)]="form.eta" name="eta"></label>
                  <label class="wide">Latest update / notes<textarea [(ngModel)]="form.notes" name="notes" rows="2"></textarea></label>
                </div>
                <div class="actions">
                  <button class="btn btn-orange">Save shipment</button>
                  <button type="button" class="btn btn-outline" (click)="cancelEdit()">Cancel</button>
                </div>
              </form>
            </section>
          }
        }

        @if (tab==='accounts' && role==='admin') {
          <section class="panel">
            <div class="panel-heading">
              <div>
                <h3>Admin login & Supabase settings</h3>
                <p>Change the admin password whenever needed, reset to the 10-character default, and sync to Supabase.</p>
              </div>
            </div>
            <form (ngSubmit)="saveAdminSettings()">
              <div class="form-grid">
                <label>Admin Gmail / Email
                  <input required type="email" [(ngModel)]="adminForm.email" name="adminEmail">
                </label>
                <label>Admin Password
                  <div class="inline-field">
                    <input
                      required
                      [type]="showAdminPassword ? 'text' : 'password'"
                      [(ngModel)]="adminForm.password"
                      name="adminPassword"
                      placeholder="Enter admin password">
                    <button
                      type="button"
                      class="icon-btn"
                      (click)="showAdminPassword = !showAdminPassword"
                      [attr.aria-label]="showAdminPassword ? 'Hide admin password' : 'Show admin password'"
                      [title]="showAdminPassword ? 'Hide password' : 'Show password'">
                      @if (showAdminPassword) {
                        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/><line x1="1" y1="1" x2="23" y2="23"/></svg>
                      } @else {
                        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                      }
                    </button>
                  </div>
                </label>
                <label>Confirm Admin Password
                  <div class="inline-field">
                    <input
                      required
                      [type]="showAdminConfirmPassword ? 'text' : 'password'"
                      [(ngModel)]="adminConfirmPassword"
                      name="adminConfirmPassword"
                      placeholder="Confirm admin password">
                    <button
                      type="button"
                      class="icon-btn"
                      (click)="showAdminConfirmPassword = !showAdminConfirmPassword"
                      [attr.aria-label]="showAdminConfirmPassword ? 'Hide confirm admin password' : 'Show confirm admin password'"
                      [title]="showAdminConfirmPassword ? 'Hide password' : 'Show password'">
                      @if (showAdminConfirmPassword) {
                        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/><line x1="1" y1="1" x2="23" y2="23"/></svg>
                      } @else {
                        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                      }
                    </button>
                  </div>
                </label>
                <label>Supabase feature toggle
                  <select [(ngModel)]="adminForm.supabaseEnabled" name="supabaseEnabled">
                    <option [ngValue]="false">Disabled (Local storage only)</option>
                    <option [ngValue]="true">Enabled (Sync to Supabase)</option>
                  </select>
                </label>
                <label>Supabase Project URL
                  <input [(ngModel)]="adminForm.supabaseUrl" name="supabaseUrl" placeholder="https://xxxx.supabase.co">
                </label>
                <label class="wide">Supabase Anon Key
                  <input [(ngModel)]="adminForm.supabaseAnonKey" name="supabaseAnonKey" placeholder="eyJ...">
                </label>
              </div>
              <div class="actions">
                <button type="submit" class="btn btn-orange">Update admin password & settings</button>
                <button type="button" class="btn btn-outline" (click)="resetAdminPassword()">Reset admin password (10 chars)</button>
                <button type="button" class="btn btn-outline" (click)="toggleForgotAdmin()">{{ showForgotAdmin ? 'Close forgot password' : 'Forgot password?' }}</button>
              </div>
              @if (showForgotAdmin) {
                <div class="notice">
                  <b>Admin forgot password recovery</b> — Enter your Admin Gmail / Email to generate a new 10-character password and sync to Supabase.
                  <div class="inline-field" style="margin-top:10px">
                    <input type="email" [(ngModel)]="forgotAdminEmail" name="forgotAdminEmail" placeholder="Enter admin Gmail / Email">
                    <button type="button" class="btn btn-orange" (click)="submitForgotAdminPassword()">Recover 10-char password</button>
                  </div>
                </div>
              }
              @if (adminError) {
                <p class="error">{{ adminError }}</p>
              }
              @if (adminStatus) {
                <p class="success">{{ adminStatus }}</p>
              }
            </form>
          </section>

          <section class="panel account-editor">
            <div class="panel-heading">
              <div>
                <h3>Create customer or company login</h3>
                <p>Enter the same password twice to confirm and save.</p>
              </div>
              <div class="actions">
                <button type="button" class="btn btn-outline" (click)="openNewAccount('customer')">＋ New customer</button>
                <button type="button" class="btn btn-orange" (click)="openNewAccount('company')">＋ New company</button>
              </div>
            </div>

            <form (ngSubmit)="saveAccount()">
              <div class="form-grid">
                <label>Account type
                  <select [(ngModel)]="accountForm.accountType" name="accountType">
                    <option value="customer">Customer</option>
                    <option value="company">Company</option>
                  </select>
                </label>
                <label>Username
                  <input required [(ngModel)]="accountForm.username" name="accUsername" placeholder="e.g. northstar_user">
                </label>
                <label>Gmail / Email
                  <input required type="email" [(ngModel)]="accountForm.gmail" name="accGmail" placeholder="name@gmail.com">
                </label>
                <label>Password
                    <div class="inline-field">
                      <input
                        required
                        [type]="showAccountFormPassword ? 'text' : 'password'"
                        [(ngModel)]="accountForm.password"
                        name="accPassword"
                        placeholder="Create password">
                      <button
                        type="button"
                        class="icon-btn"
                        (click)="showAccountFormPassword = !showAccountFormPassword"
                        [attr.aria-label]="showAccountFormPassword ? 'Hide password' : 'Show password'"
                        [title]="showAccountFormPassword ? 'Hide password' : 'Show password'">
                        @if (showAccountFormPassword) {
                          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/><line x1="1" y1="1" x2="23" y2="23"/></svg>
                        } @else {
                          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                        }
                      </button>
                    </div>
                  </label>
                  <label>Confirm Password
                    <div class="inline-field">
                      <input
                        required
                        [type]="showAccountConfirmPassword ? 'text' : 'password'"
                        [(ngModel)]="accountConfirmPassword"
                        name="accConfirmPassword"
                        placeholder="Re-enter same password">
                      <button
                        type="button"
                        class="icon-btn"
                        (click)="showAccountConfirmPassword = !showAccountConfirmPassword"
                        [attr.aria-label]="showAccountConfirmPassword ? 'Hide confirm password' : 'Show confirm password'"
                        [title]="showAccountConfirmPassword ? 'Hide password' : 'Show password'">
                        @if (showAccountConfirmPassword) {
                          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/><line x1="1" y1="1" x2="23" y2="23"/></svg>
                        } @else {
                          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                        }
                      </button>
                    </div>
                  </label>
                <label>Company details — Name
                  <input [(ngModel)]="accountForm.companyName" name="accCompanyName" placeholder="Company name">
                </label>
                <label>Company details — Reg / GST ID
                  <input [(ngModel)]="accountForm.companyCode" name="accCompanyCode" placeholder="Registration / tax ID">
                </label>
                <label class="wide">Company details — Address / Notes
                  <input [(ngModel)]="accountForm.companyAddress" name="accCompanyAddress" placeholder="Port / office address">
                </label>
                <label>Account status
                  <select [(ngModel)]="accountForm.enabled" name="accEnabled">
                    <option [ngValue]="true">Enabled</option>
                    <option [ngValue]="false">Disabled</option>
                  </select>
                </label>
              </div>
              <div class="actions">
                <button type="submit" class="btn btn-orange">Create account</button>
              </div>
              @if (accountError) {
                <p class="error">{{ accountError }}</p>
              }
              @if (accountStatus) {
                <p class="success">{{ accountStatus }}</p>
              }
            </form>
          </section>

          <section class="panel">
            <div class="panel-heading">
              <div>
                <h3>Customer & company accounts</h3>
                <p>Passwords are hidden by default. Only Admin can reset passwords (10 characters) and sync to Supabase.</p>
              </div>
            </div>
            <div class="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Type</th><th>Username</th><th>Gmail</th><th>Company details</th><th>Password</th><th>Status</th><th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  @for (acc of accounts; track acc.id) {
                    <tr>
                      <td><b>{{ acc.accountType | titlecase }}</b></td>
                      <td>{{ acc.username }}</td>
                      <td>{{ acc.gmail }}</td>
                      <td>
                        {{ acc.companyName || '—' }}
                        @if (acc.companyCode || acc.companyAddress) {
                          <small class="subline">{{ acc.companyCode }} {{ acc.companyAddress }}</small>
                        }
                      </td>
                      <td>
                        <span class="pwd-cell">
                          <span>{{ revealedAccountIds.has(acc.id) ? acc.password : '••••••••••' }}</span>
                          <button
                            type="button"
                            class="icon-btn icon-btn-sm"
                            (click)="toggleRevealAccount(acc.id)"
                            [attr.aria-label]="revealedAccountIds.has(acc.id) ? 'Hide password' : 'Show password'"
                            [title]="revealedAccountIds.has(acc.id) ? 'Hide password' : 'Show password'">
                            @if (revealedAccountIds.has(acc.id)) {
                              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/><line x1="1" y1="1" x2="23" y2="23"/></svg>
                            } @else {
                              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                            }
                          </button>
                        </span>
                      </td>
                      <td>
<button
  type="button"
  class="status status-toggle"
  [class.disabled-pill]="!acc.enabled"
  (click)="toggleAccountEnabled(acc)"
  [attr.aria-label]="'Change ' + acc.username + ' status. Currently ' + (acc.enabled ? 'enabled' : 'disabled')"
  [title]="'Click to ' + (acc.enabled ? 'disable' : 'enable') + ' this account'">
  {{ acc.enabled ? 'Enabled' : 'Disabled' }}
</button>
                      </td>
                      <td class="nowrap">
                        <button type="button" class="text-button" (click)="resetAccountPassword(acc)">Reset pwd</button>
                        <button type="button" class="text-button danger" (click)="deleteAccount(acc.id)">Delete</button>
                      </td>
                    </tr>
                  } @empty {
                    <tr><td colspan="7">No customer or company accounts created yet.</td></tr>
                  }
                </tbody>
              </table>
            </div>
          </section>
        }

        @if (tab==='quotes') {
          <section class="panel">
            <div class="panel-heading">
              <div>
                <h3>Quote requests</h3>
                <p>Customer import, export and freight enquiries</p>
              </div>
              @if (canManageData) {
                <button class="btn btn-outline" (click)="exportQuotes()">Export requests</button>
              }
            </div>
            <div class="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Date</th><th>Customer</th><th>Service</th><th>Type</th><th>Route</th><th>Details</th>
                    @if (canManageData) { <th>Action</th> }
                  </tr>
                </thead>
                <tbody>
                  @for (q of quotes; track q.id) {
                    <tr>
                      <td>{{ q.createdAt | date:'mediumDate' }}</td>
                      <td>{{ q.name }}<small class="subline">{{ q.email }}</small></td>
                      <td>{{ q.service }}</td>
                      <td>{{ q.shipment }}</td>
                      <td>{{ q.origin }} → {{ q.destination }}</td>
                      <td>{{ q.message || '—' }}</td>
                      @if (canManageData) {
                        <td><button class="text-button danger" (click)="deleteQuote(q.id)">Delete</button></td>
                      }
                    </tr>
                  } @empty {
                    <tr><td colspan="7">No quote requests yet. Submit one from the public website.</td></tr>
                  }
                </tbody>
              </table>
            </div>
          </section>
        }

        @if (tab==='support') {
          <section class="panel">
            <h3>Customer service desk</h3>
            <p class="muted">Submit an import/export support enquiry. It will be saved in this browser for the demo.</p>
            <form (ngSubmit)="submitSupport()">
              <div class="form-grid">
                <label>Your name<input required name="supportName" [(ngModel)]="support.name"></label>
                <label>Email<input required type="email" name="supportEmail" [(ngModel)]="support.email"></label>
                <label>Request type<select name="supportType" [(ngModel)]="support.type"><option>Import assistance</option><option>Export assistance</option><option>Shipment delay</option><option>Documentation</option><option>Customs clearance</option><option>Other</option></select></label>
                <label>Tracking reference<input name="supportRef" [(ngModel)]="support.ref"></label>
                <label class="wide">Message<textarea required rows="3" name="supportMessage" [(ngModel)]="support.message"></textarea></label>
              </div>
              <button class="btn btn-orange">Submit support request</button>
              @if (supportStatus) { <p class="success">{{ supportStatus }}</p> }
            </form>
            <h3 class="support-title">Saved support requests</h3>
            @for (item of supportItems; track item.id) {
              <div class="request-item">
                <b>{{ item.type }}</b><span>{{ item.name }} · {{ item.email }}</span>
                <p>{{ item.message }}</p>
                @if (canManageData) {
                  <button class="text-button danger" (click)="deleteSupport(item.id)">Delete request</button>
                }
              </div>
            } @empty {
              <p class="muted">No support requests yet.</p>
            }
          </section>
        }

        @if (tab==='data' && canManageData) {
          <section class="panel">
            <h3>Import & export data</h3>
            <p class="muted">Back up all shipment and quote records, or load records from JSON/CSV files.</p>
            <div class="data-actions">
              <button class="btn btn-orange" (click)="exportShipments('json')">Download shipments JSON</button>
              <button class="btn btn-outline" (click)="exportShipments('csv')">Download shipments CSV</button>
              <button class="btn btn-outline" (click)="exportQuotes()">Download quotes JSON</button>
              <button class="btn btn-outline" (click)="exportAll()">Download full backup</button>
            </div>
            <label class="upload">
              Import JSON or CSV file
              <input type="file" accept=".json,.csv,application/json,text/csv" (change)="importFile($event)">
            </label>
            @if (dataStatus) { <p class="success">{{ dataStatus }}</p> }
            <div class="notice">
              <b>Import behavior:</b> Imported shipment references update matching records and add new ones. Always keep a backup before replacing production data.
            </div>
          </section>
        }

        <footer class="portal-footer">© {{ year }} HST Transport & Logistics · Portal preview</footer>
      </main>
    </div>
  `,
  styles: [`.portal-layout{min-height:100vh;display:grid;grid-template-columns:255px 1fr;background:#f4f6fa}.sidebar{background:#07162c;color:#fff;padding:26px 18px;display:flex;flex-direction:column;gap:8px}.sidebar .brand{margin-bottom:32px}.side-caption{font-size:10px;letter-spacing:1.5px;color:#8fa1b8;margin:12px 10px}.side-link{padding:12px 14px;color:#d1dbea;text-decoration:none;border-radius:8px;font-size:13px;cursor:pointer}.side-link.active,.side-link:hover{background:#172c48;color:#fff}.side-bottom{margin-top:auto;font-size:9px;line-height:1.6;color:#8394aa;padding:12px}.portal-main{padding:34px;max-width:1600px;width:100%;margin:auto}.portal-top,.welcome-row,.panel-heading{display:flex;align-items:center;justify-content:space-between;gap:16px}.portal-top small{color:#75839a;letter-spacing:1px;font-size:10px}.portal-top h1{margin:6px 0 0;font-size:28px}.demo-alert{margin:24px 0;padding:13px 16px;border-radius:9px;background:#fff4e8;color:#8b4c0b;font-size:12px;line-height:1.6}.welcome-row{margin:24px 0}.welcome-row h2{margin:0 0 5px}.welcome-row p,.panel-heading p,.muted{color:#7b8799;font-size:13px;margin:0}.date-chip{background:#fff;border:1px solid #e5eaf1;border-radius:8px;padding:10px 13px;font-size:12px}.metric-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:14px;margin-bottom:20px}.metric,.panel{background:#fff;border:1px solid #e8edf3;border-radius:13px;padding:20px}.metric{display:grid;gap:8px}.metric small{color:#78869a}.metric>b{font-size:30px;color:#10233e}.metric span{font-size:11px;color:#96a0af}.panel{margin:16px 0}.panel h3{margin:0 0 7px}.panel-heading{margin-bottom:18px}.table-wrap{overflow:auto}table{width:100%;border-collapse:collapse;text-align:left;font-size:12px;min-width:700px}th{color:#8490a1;font-weight:600;font-size:10px;text-transform:uppercase;letter-spacing:.7px}td,th{padding:13px 10px;border-bottom:1px solid #edf0f4;vertical-align:top}td{color:#46546a}.status{display:inline-block;padding:5px 9px;border-radius:20px;background:#eaf6ef;color:#24734a;font-size:10px}.status-toggle{border:0;cursor:pointer;font:inherit;font-size:10px;font-weight:700}.status-toggle:hover{filter:brightness(.96);text-decoration:underline}.status-toggle:focus-visible{outline:2px solid #d97726;outline-offset:2px}.disabled-pill{background:#fdecec;color:#b42318}.text-button{border:0;background:none;color:#d97726;font-weight:700;cursor:pointer;margin-right:10px}.danger{color:#c24141}.subline{display:block;color:#94a0b1;font-size:10px;margin-top:4px}.nowrap{white-space:nowrap}.actions,.data-actions{display:flex;gap:8px;flex-wrap:wrap}.inline-field{display:flex;gap:8px;align-items:center}.inline-field input{flex:1}.icon-btn{display:inline-flex;align-items:center;justify-content:center;width:40px;height:40px;border:1px solid #d9e0e9;border-radius:8px;background:#fff;color:#475569;cursor:pointer;flex-shrink:0}.icon-btn:hover{background:#f8fafc;color:#0f172a}.icon-btn-sm{width:28px;height:28px;border-radius:6px}.pwd-cell{display:inline-flex;align-items:center;gap:8px}.toolbar{display:flex;gap:10px;margin:12px 0}.toolbar input{flex:1}.toolbar input,.toolbar select,.form-grid input,.form-grid select,.form-grid textarea{padding:11px;border:1px solid #dce3ec;border-radius:8px;min-width:0;background:white;color:#24344c;font:inherit}.editor{border-color:#f2c18f}.form-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:13px;margin:16px 0}.form-grid label{display:grid;gap:6px;font-size:12px;font-weight:650;color:#536176}.form-grid .wide{grid-column:1/-1}.editor .actions{margin-top:14px}.btn{cursor:pointer;border:0;border-radius:7px;padding:11px 15px;font-weight:700;font-size:12px}.btn-orange{background:#f28b32;color:#fff}.btn-outline{background:#fff;border:1px solid #d9e0e9;color:#33445c}.success{color:#237348;font-size:13px;margin-top:12px}.error{color:#b42318;font-size:13px;margin-top:12px}.support-title{margin-top:26px!important}.request-item{padding:12px;background:#f7f9fc;border-radius:8px;margin-top:8px;font-size:12px}.request-item span{margin-left:10px;color:#78869a}.request-item p{margin:7px 0 0;color:#526177}.upload{display:grid;gap:8px;border:1px dashed #c8d3e0;border-radius:10px;padding:20px;margin-top:20px;font-size:13px}.notice{margin-top:18px;padding:13px;background:#f4f7fb;border-radius:8px;font-size:12px;color:#64748b}.data-actions{margin-top:18px}.portal-footer{padding:24px 0;color:#9aa4b3;font-size:11px}@media(max-width:900px){.portal-layout{grid-template-columns:1fr}.sidebar{display:flex;flex-direction:row;flex-wrap:wrap;padding:12px}.sidebar .brand{width:100%;margin:0}.side-caption,.side-bottom{display:none}.side-link{font-size:11px;padding:9px}.portal-main{padding:20px}.metric-grid{grid-template-columns:repeat(2,1fr)}}@media(max-width:560px){.portal-top,.welcome-row,.panel-heading{align-items:flex-start;flex-direction:column}.metric-grid{gap:8px}.metric{padding:14px}.metric>b{font-size:24px}.form-grid{grid-template-columns:1fr}.form-grid .wide{grid-column:auto}.toolbar{flex-direction:column}}`]
})
export class PortalComponent implements OnDestroy {
  role = 'customer';
  roleLabel = 'Customer';
  welcome = 'Welcome back';
  today = new Date().toLocaleDateString();
  year = new Date().getFullYear();
  tab = 'overview';
  shipments: Shipment[] = [];
  quotes: Quote[] = [];
  supportItems: any[] = [];
  accounts: ManagedAccount[] = [];
  adminAuth: AdminAuthState = { ...defaultAdminAuth };
  adminForm: AdminAuthState = { ...defaultAdminAuth };
  adminConfirmPassword = defaultAdminAuth.password;
  accountForm: ManagedAccount = this.blankAccount('customer');
  accountConfirmPassword = '';
  showAdminPassword = false;
  showAdminConfirmPassword = false;
  showForgotAdmin = false;
  forgotAdminEmail = '';
  private adminFormInitialized = false;
  showAccountFormPassword = false;
  showAccountConfirmPassword = false;
  revealedAccountIds = new Set<string>();
  filter = '';
  typeFilter = 'All';
  editing = false;
  editingRef = '';
  dataStatus = '';
  supportStatus = '';
  adminStatus = '';
  adminError = '';
  accountStatus = '';
  accountError = '';
  form: Shipment = this.blankShipment();
  support = { name: '', email: '', type: 'Import assistance', ref: '', message: '' };
  private refreshTimer?: ReturnType<typeof setInterval>;

  constructor(route: ActivatedRoute) {
    this.role = route.snapshot.data['role'] || 'customer';
    this.roleLabel = this.role === 'admin' ? 'Administrator' : this.role === 'company' ? 'Company' : 'Customer';
    this.welcome = this.role === 'admin'
      ? 'Operations at a glance'
      : this.role === 'company'
        ? 'Your company logistics overview'
        : 'Your shipment overview';
    this.load();
    this.refreshTimer = setInterval(() => this.load(), 3000);
  }

  get canManageData() {
    return this.role === 'admin' || this.role === 'company';
  }

  get enabledAccountsCount() {
    return this.accounts.filter(a => a.enabled).length;
  }

  ngOnDestroy() {
    if (this.refreshTimer) clearInterval(this.refreshTimer);
  }

  private load() {
    try {
      const raw = localStorage.getItem(SHIP_KEY);
      if (raw) this.shipments = JSON.parse(raw);
      else {
        this.shipments = seed;
        this.persistShipments();
      }

      const rawAccounts = localStorage.getItem(ACCOUNTS_KEY);
      if (rawAccounts) this.accounts = JSON.parse(rawAccounts);
      else {
        this.accounts = [...accountSeed];
        this.persistAccounts();
      }

      const rawAdmin = localStorage.getItem(ADMIN_AUTH_KEY);
      if (rawAdmin) {
        this.adminAuth = { ...defaultAdminAuth, ...JSON.parse(rawAdmin) };
        if (!this.adminAuth.email || this.adminAuth.email === 'admin@hstlogistics.example') {
          this.adminAuth.email = ADMIN_RECOVERY_EMAIL;
          localStorage.setItem(ADMIN_AUTH_KEY, JSON.stringify(this.adminAuth));
        }
      } else {
        this.adminAuth = { ...defaultAdminAuth };
        localStorage.setItem(ADMIN_AUTH_KEY, JSON.stringify(this.adminAuth));
      }
      if (!this.adminFormInitialized) {
        this.adminForm = { ...this.adminAuth };
        this.adminConfirmPassword = this.adminAuth.password;
        this.adminFormInitialized = true;
      }

      this.quotes = JSON.parse(localStorage.getItem(QUOTE_KEY) || '[]');
      this.supportItems = JSON.parse(localStorage.getItem(SUPPORT_KEY) || '[]');
    } catch {
      this.shipments = [...seed];
      this.accounts = [...accountSeed];
    }
  }

  private persistShipments() {
    localStorage.setItem(SHIP_KEY, JSON.stringify(this.shipments));
    void this.syncTableToSupabase('shipments', this.shipments);
  }

  private persistAccounts() {
    localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(this.accounts));
    void this.syncTableToSupabase('managed_accounts', this.accounts);
  }

  private async syncTableToSupabase(table: string, payload: unknown): Promise<boolean> {
    if (!this.adminAuth.supabaseEnabled || !this.adminAuth.supabaseUrl || !this.adminAuth.supabaseAnonKey) {
      return false;
    }
    try {
      const endpoint = `${this.adminAuth.supabaseUrl.replace(/\/+$/, '')}/rest/v1/${table}`;
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          apikey: this.adminAuth.supabaseAnonKey,
          Authorization: `Bearer ${this.adminAuth.supabaseAnonKey}`,
          Prefer: 'resolution=merge-duplicates'
        },
        body: JSON.stringify(payload)
      });
      return res.ok;
    } catch {
      return false;
    }
  }

  private generateResetPassword(length = 10): string {
    const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
    const lower = 'abcdefghijkmnopqrstuvwxyz';
    const digits = '23456789';
    const symbols = '@#$%&*';
    const all = upper + lower + digits + symbols;
    const chars = [
      upper[Math.floor(Math.random() * upper.length)],
      lower[Math.floor(Math.random() * lower.length)],
      digits[Math.floor(Math.random() * digits.length)],
      symbols[Math.floor(Math.random() * symbols.length)]
    ];
    while (chars.length < length) {
      chars.push(all[Math.floor(Math.random() * all.length)]);
    }
    for (let i = chars.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [chars[i], chars[j]] = [chars[j], chars[i]];
    }
    return chars.join('');
  }

  async saveAdminSettings() {
    if (this.role !== 'admin') return;
    this.adminError = '';
    this.adminStatus = '';

    if (!this.adminForm.password || this.adminForm.password !== this.adminConfirmPassword) {
      this.adminError = 'Admin password and confirm password must match.';
      return;
    }

    this.adminAuth = {
      ...this.adminForm,
      email: this.adminForm.email.trim().toLowerCase(),
      supabaseUrl: this.adminForm.supabaseUrl.trim(),
      supabaseAnonKey: this.adminForm.supabaseAnonKey.trim()
    };
    this.adminForm = { ...this.adminAuth };
    this.adminConfirmPassword = this.adminAuth.password;
    localStorage.setItem(ADMIN_AUTH_KEY, JSON.stringify(this.adminAuth));
    const synced = await this.syncTableToSupabase('admin_settings', [{
      id: 'default',
      email: this.adminAuth.email,
      password: this.adminAuth.password,
      supabase_enabled: this.adminAuth.supabaseEnabled,
      updated_at: new Date().toISOString()
    }]);
    this.adminStatus = this.adminAuth.supabaseEnabled
      ? (synced ? 'Admin password updated and synced to Supabase.' : 'Admin password saved locally (Supabase sync failed — check URL/Key/table).')
      : 'Admin password updated and saved in local storage.';
  }

  private async sendSupabaseRecoveryEmail(email: string): Promise<{ ok: boolean; status: number }> {
    if (!this.adminAuth.supabaseEnabled || !this.adminAuth.supabaseUrl || !this.adminAuth.supabaseAnonKey) {
      return { ok: false, status: 0 };
    }
    try {
      const redirectTo = `${window.location.origin}/login?mode=update-password`;
      const base = this.adminAuth.supabaseUrl.replace(/\/+$/, '');
      const endpoint = `${base}/auth/v1/recover?redirect_to=${encodeURIComponent(redirectTo)}`;
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          apikey: this.adminAuth.supabaseAnonKey,
          Authorization: `Bearer ${this.adminAuth.supabaseAnonKey}`
        },
        body: JSON.stringify({ email })
      });
      return { ok: res.ok, status: res.status };
    } catch {
      return { ok: false, status: 0 };
    }
  }

  async resetAdminPassword() {
    if (this.role !== 'admin') return;
    this.adminError = '';
    const targetEmail = (this.adminForm.email || this.adminAuth.email).trim().toLowerCase();
    this.adminForm.email = targetEmail;
    this.adminForm.password = DEFAULT_ADMIN_PASSWORD;
    this.adminConfirmPassword = DEFAULT_ADMIN_PASSWORD;
    await this.saveAdminSettings();
    if (!this.adminError) {
      const mailRes = await this.sendSupabaseRecoveryEmail(targetEmail);
      if (mailRes.ok) {
        this.adminStatus = `Admin password reset to 10-character default (${DEFAULT_ADMIN_PASSWORD}) and recovery email sent to ${targetEmail}.`;
      } else if (mailRes.status === 429) {
        this.adminStatus = `Admin password reset to 10-character default (${DEFAULT_ADMIN_PASSWORD}). Supabase email rate limit (429) reached for ${targetEmail}; use the new password directly.`;
      } else {
        this.adminStatus = this.adminAuth.supabaseEnabled
          ? `Admin password reset to 10-character default (${DEFAULT_ADMIN_PASSWORD}) for ${targetEmail} and synced to Supabase.`
          : `Admin password reset to 10-character default (${DEFAULT_ADMIN_PASSWORD}) for ${targetEmail}.`;
      }
    }
  }

  toggleForgotAdmin() {
    this.showForgotAdmin = !this.showForgotAdmin;
    this.forgotAdminEmail = (this.adminForm.email || this.adminAuth.email || ADMIN_RECOVERY_EMAIL).trim();
    this.adminError = '';
  }

  async submitForgotAdminPassword() {
    if (this.role !== 'admin') return;
    this.adminError = '';
    this.adminStatus = '';
    const entered = this.forgotAdminEmail.trim().toLowerCase();
    const registered = this.adminAuth.email.trim().toLowerCase();
    const formEmail = this.adminForm.email.trim().toLowerCase();
    const isPlaceholder = registered === 'admin@hstlogistics.example';

    if (!entered || !entered.includes('@')) {
      this.adminError = 'Please enter a valid Admin Gmail / Email.';
      return;
    }
    if (!isPlaceholder && entered !== registered && entered !== formEmail) {
      this.adminError = 'Entered email does not match the registered Admin Gmail / Email.';
      return;
    }

    const nextPassword = this.generateResetPassword(10);
    this.adminForm.email = entered;
    this.adminForm.password = nextPassword;
    this.adminConfirmPassword = nextPassword;
    await this.saveAdminSettings();
    const mailRes = await this.sendSupabaseRecoveryEmail(entered);
    this.showForgotAdmin = false;

    if (mailRes.ok) {
      this.adminStatus = `Recovery email sent to ${entered}. New 10-character admin password: ${nextPassword}`;
    } else if (mailRes.status === 429) {
      this.adminStatus = `Admin password reset for ${entered} (10-char password: ${nextPassword}). Supabase email rate limit (429) reached — sign in with the new password or wait before resending email.`;
    } else {
      this.adminStatus = `Admin password reset for ${entered}. New 10-character admin password: ${nextPassword}`;
    }
  }

  blankAccount(accountType: 'customer' | 'company'): ManagedAccount {
    return {
      id: '',
      accountType,
      username: '',
      gmail: '',
      password: '',
      companyName: '',
      companyCode: '',
      companyAddress: '',
      enabled: true,
      createdAt: new Date().toISOString()
    };
  }

  openNewAccount(accountType: 'customer' | 'company') {
    this.accountForm = this.blankAccount(accountType);
    this.accountConfirmPassword = '';
    this.showAccountFormPassword = false;
    this.showAccountConfirmPassword = false;
    this.accountStatus = '';
    this.accountError = '';
    setTimeout(() => document.querySelector('.account-editor')?.scrollIntoView({ behavior: 'smooth' }), 0);
  }

  resetAccountForm() {
    this.accountForm = this.blankAccount('customer');
    this.accountConfirmPassword = '';
    this.showAccountFormPassword = false;
    this.showAccountConfirmPassword = false;
    this.accountError = '';
  }

  saveAccount() {
    if (this.role !== 'admin') return;
    this.accountError = '';
    this.accountStatus = '';

    const username = this.accountForm.username.trim();
    const gmail = this.accountForm.gmail.trim().toLowerCase();
    if (!username || !gmail) {
      this.accountError = 'Username and Gmail are required.';
      return;
    }

    const duplicate = this.accounts.find(a =>
      a.username.toLowerCase() === username.toLowerCase() || a.gmail.toLowerCase() === gmail
    );
    if (duplicate) {
      this.accountError = 'An account with that username or Gmail already exists.';
      return;
    }

    const password = this.accountForm.password;
    if (!password || !this.accountConfirmPassword) {
      this.accountError = 'Please enter and confirm the password.';
      return;
    }
    if (password !== this.accountConfirmPassword) {
      this.accountError = 'Passwords do not match. Enter the same password twice to confirm.';
      return;
    }
    const record: ManagedAccount = {
      ...this.accountForm,
      id: crypto.randomUUID(),
      username,
      gmail,
      password,
      companyName: this.accountForm.companyName.trim(),
      companyCode: this.accountForm.companyCode.trim(),
      companyAddress: this.accountForm.companyAddress.trim(),
      createdAt: new Date().toISOString()
    };
    this.accounts = [record, ...this.accounts];
    this.accountStatus = `Created ${record.accountType} account "${record.username}" (${record.gmail}).`;

    this.persistAccounts();
    this.resetAccountForm();
  }

  async resetAccountPassword(acc: ManagedAccount) {
    if (this.role !== 'admin') return;
    this.accountError = '';
    const nextPassword = this.generateResetPassword(10);
    this.accounts = this.accounts.map(a => a.id === acc.id ? { ...a, password: nextPassword } : a);
    this.persistAccounts();
    const mailRes = await this.sendSupabaseRecoveryEmail(acc.gmail);
    if (mailRes.ok) {
      this.accountStatus = `Password for "${acc.username}" reset to 10-character password (${nextPassword}), synced to Supabase, and recovery email sent to ${acc.gmail}.`;
    } else if (mailRes.status === 429) {
      this.accountStatus = `Password for "${acc.username}" reset to 10-character password (${nextPassword}) and synced to Supabase (email rate limit 429 for ${acc.gmail}).`;
    } else {
      this.accountStatus = this.adminAuth.supabaseEnabled
        ? `Password for "${acc.username}" reset to 10-character password (${nextPassword}) and synced to Supabase.`
        : `Password for "${acc.username}" reset to 10-character password (${nextPassword}).`;
    }
  }

  toggleAccountEnabled(acc: ManagedAccount) {
    if (this.role !== 'admin') return;
    const nextEnabled = !acc.enabled;
    this.accounts = this.accounts.map(a => a.id === acc.id ? { ...a, enabled: nextEnabled } : a);
    this.persistAccounts();
    this.accountStatus = `${acc.username} is now ${nextEnabled ? 'enabled' : 'disabled'}.`;
  }

  toggleRevealAccount(id: string) {
    if (this.revealedAccountIds.has(id)) {
      this.revealedAccountIds.delete(id);
    } else {
      this.revealedAccountIds.add(id);
    }
  }

  deleteAccount(id: string) {
    if (this.role !== 'admin') return;
    if (!confirm('Delete this account?')) return;
    this.accounts = this.accounts.filter(a => a.id !== id);
    this.revealedAccountIds.delete(id);
    this.persistAccounts();
  }

  get visibleShipments() {
    return this.canManageData
      ? this.shipments
      : this.shipments.filter(s => s.email.toLowerCase() === 'customer@example.com' || s.customer.toLowerCase().includes('northstar'));
  }

  get filteredShipments() {
    const q = this.filter.toLowerCase();
    return this.visibleShipments.filter(s =>
      (this.typeFilter === 'All' || s.cargoType === this.typeFilter) &&
      `${s.ref} ${s.customer} ${s.origin} ${s.destination}`.toLowerCase().includes(q)
    );
  }

  get inTransit() {
    return this.visibleShipments.filter(s => ['In transit', 'Customs clearance', 'Out for delivery'].includes(s.status)).length;
  }

  get delivered() {
    return this.visibleShipments.filter(s => s.status === 'Delivered').length;
  }

  blankShipment(): Shipment {
    return { ref: '', customer: '', email: '', cargoType: 'Import', service: 'Ocean Freight', origin: '', destination: '', status: 'Booked', eta: '', updatedAt: new Date().toISOString(), notes: '' };
  }

  newShipment() {
    this.form = this.blankShipment();
    this.editingRef = '';
    this.editing = true;
    setTimeout(() => document.querySelector('.editor')?.scrollIntoView({ behavior: 'smooth' }), 0);
  }

  editShipment(s: Shipment) {
    this.form = { ...s };
    this.editingRef = s.ref;
    this.editing = true;
    setTimeout(() => document.querySelector('.editor')?.scrollIntoView({ behavior: 'smooth' }), 0);
  }

  cancelEdit() {
    this.editing = false;
    this.editingRef = '';
  }

  saveShipment() {
    const item = { ...this.form, ref: this.form.ref.trim().toUpperCase(), updatedAt: new Date().toISOString() };
    if (!item.ref || !item.customer || !item.origin || !item.destination) return;
    if (this.editingRef) this.shipments = this.shipments.map(s => s.ref === this.editingRef ? item : s);
    else {
      if (this.shipments.some(s => s.ref === item.ref)) {
        alert('That tracking reference already exists.');
        return;
      }
      this.shipments = [item, ...this.shipments];
    }
    this.persistShipments();
    this.cancelEdit();
  }

  deleteShipment(ref: string) {
    if (!confirm(`Delete shipment ${ref}?`)) return;
    this.shipments = this.shipments.filter(s => s.ref !== ref);
    this.persistShipments();
  }

  deleteQuote(id: string) {
    if (!confirm('Delete this quote request?')) return;
    this.quotes = this.quotes.filter(q => q.id !== id);
    localStorage.setItem(QUOTE_KEY, JSON.stringify(this.quotes));
  }

  deleteSupport(id: string) {
    if (!confirm('Delete this support request?')) return;
    this.supportItems = this.supportItems.filter(x => x.id !== id);
    localStorage.setItem(SUPPORT_KEY, JSON.stringify(this.supportItems));
  }

  submitSupport() {
    const item = { ...this.support, id: crypto.randomUUID(), createdAt: new Date().toISOString() };
    this.supportItems.unshift(item);
    localStorage.setItem(SUPPORT_KEY, JSON.stringify(this.supportItems));
    this.support = { name: '', email: '', type: 'Import assistance', ref: '', message: '' };
    this.supportStatus = 'Your support request has been saved in this browser.';
  }

  exportShipments(format: 'json' | 'csv') {
    if (format === 'json') this.download('hst-shipments.json', JSON.stringify(this.visibleShipments, null, 2), 'application/json');
    else {
      const cols = ['ref', 'customer', 'email', 'cargoType', 'service', 'origin', 'destination', 'status', 'eta', 'updatedAt', 'notes'];
      const csv = [cols.join(','), ...this.visibleShipments.map(s => cols.map(k => this.csvCell((s as any)[k])).join(','))].join('\n');
      this.download('hst-shipments.csv', csv, 'text/csv');
    }
  }

  exportQuotes() {
    this.download('hst-quotes.json', JSON.stringify(this.quotes, null, 2), 'application/json');
  }

  exportAll() {
    this.download('hst-full-backup.json', JSON.stringify({
      shipments: this.visibleShipments,
      quotes: this.quotes,
      support: this.supportItems,
      accounts: this.role === 'admin' ? this.accounts : undefined,
      exportedAt: new Date().toISOString()
    }, null, 2), 'application/json');
  }

  private csvCell(v: any) {
    return '"' + String(v ?? '').replace(/"/g, '""') + '"';
  }

  private download(name: string, data: string, type: string) {
    const blob = new Blob([data], { type });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.click();
    URL.revokeObjectURL(url);
  }

  async importFile(event: Event) {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      let records: Shipment[];
      if (file.name.toLowerCase().endsWith('.csv')) {
        const lines = text.split(/\r?\n/).filter(Boolean);
        const headers = this.parseCsvLine(lines.shift() || '');
        records = lines.map(line => {
          const vals = this.parseCsvLine(line);
          return Object.fromEntries(headers.map((h, i) => [h, vals[i] || ''])) as unknown as Shipment;
        });
      } else {
        const parsed = JSON.parse(text);
        records = Array.isArray(parsed) ? parsed : (parsed.shipments || []);
        if (!Array.isArray(parsed) && Array.isArray(parsed.quotes)) {
          this.quotes = parsed.quotes;
          localStorage.setItem(QUOTE_KEY, JSON.stringify(this.quotes));
        }
        if (!Array.isArray(parsed) && Array.isArray(parsed.support)) {
          this.supportItems = parsed.support;
          localStorage.setItem(SUPPORT_KEY, JSON.stringify(this.supportItems));
        }
        if (!Array.isArray(parsed) && Array.isArray(parsed.accounts) && this.role === 'admin') {
          this.accounts = parsed.accounts;
          this.persistAccounts();
        }
      }
      let count = 0;
      for (const r of records) {
        if (!r.ref || !r.customer) continue;
        const i = this.shipments.findIndex(s => s.ref === r.ref);
        const normalized = { ...this.blankShipment(), ...r, updatedAt: new Date().toISOString() };
        if (i >= 0) this.shipments[i] = normalized;
        else this.shipments.push(normalized);
        count++;
      }
      this.persistShipments();
      this.dataStatus = `Imported or updated ${count} shipment record(s), plus any included quote and support records.`;
    } catch {
      this.dataStatus = 'Import failed. Please check the JSON or CSV format and required reference/customer fields.';
    }
    (event.target as HTMLInputElement).value = '';
  }

  private parseCsvLine(line: string) {
    const out: string[] = [];
    let value = '', quoted = false;
    for (let i = 0; i < line.length; i++) {
      const c = line[i];
      if (c === '"' && line[i + 1] === '"' && quoted) {
        value += '"';
        i++;
      } else if (c === '"') quoted = !quoted;
      else if (c === ',' && !quoted) {
        out.push(value);
        value = '';
      } else value += c;
    }
    out.push(value);
    return out;
  }
}