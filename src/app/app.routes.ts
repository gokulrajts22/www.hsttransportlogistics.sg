import { Routes } from '@angular/router';
import { LoginComponent } from './login.component';
import { ForgotPasswordComponent } from './forgot-password.component';
import { ResetPasswordComponent } from './reset-password.component';
import { PortalComponent } from './portal.component';
import { roleGuard } from './auth.guard';

export const routes: Routes = [
  // The public homepage is rendered by AppComponent at the root URL.
  { path: '', pathMatch: 'full', children: [] },
  { path: 'login', component: LoginComponent },
  { path: 'forgot-password', component: ForgotPasswordComponent },
  { path: 'reset-password', component: ResetPasswordComponent },
  {
    path: 'portal',
    component: PortalComponent,
    canActivate: [roleGuard],
  },
  {
    path: 'customer',
    component: PortalComponent,
    canActivate: [roleGuard],
    data: { role: 'customer' },
  },
  {
    path: 'company',
    component: PortalComponent,
    canActivate: [roleGuard],
    data: { role: 'company' },
  },
  {
    path: 'admin',
    component: PortalComponent, // or a dedicated AdminDashboardComponent
    canActivate: [roleGuard],
    data: { role: 'admin' },
  },
  { path: '**', redirectTo: 'login' },
];