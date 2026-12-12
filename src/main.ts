import { Component } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { provideRouter, RouterOutlet } from '@angular/router';
import { AppComponent } from './app/app.component';
import { LoginComponent } from './app/login.component';
import { PortalComponent } from './app/portal.component';
import { roleGuard } from './app/auth.guard';

@Component({ selector: 'hst-root', standalone: true, imports: [RouterOutlet], template: '<router-outlet />' })
class AppShellComponent {}

bootstrapApplication(AppShellComponent, {
  providers: [provideRouter([
    { path: '', component: AppComponent },
    { path: 'login', component: LoginComponent },
    { path: 'admin', component: PortalComponent, canActivate: [roleGuard], data: { role: 'admin' } },
    { path: 'customer', component: PortalComponent, canActivate: [roleGuard], data: { role: 'customer' } },
    { path: 'company', component: PortalComponent, canActivate: [roleGuard], data: { role: 'company' } },
    { path: '**', redirectTo: '' }
  ])]
}).catch(err => console.error(err));
