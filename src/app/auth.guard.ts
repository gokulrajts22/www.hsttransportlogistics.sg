import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { SupabaseService } from './supabase.service';

export const roleGuard: CanActivateFn = async (route) => {
  const supabase = inject(SupabaseService);
  const router = inject(Router);

  try {
    const session = await supabase.session();
    if (!session?.user) {
      return router.createUrlTree(['/login']);
    }

    const requiredRole = route.data?.['role'] as string | undefined;
    if (!requiredRole) {
      return true;
    }

    const profile = await supabase.profile(session.user.id);
    if (!profile || profile.active === false || !profile.role) {
      return router.createUrlTree(['/login']);
    }

    if (profile.role !== requiredRole) {
      return router.createUrlTree(['/portal']);
    }

    return true;
  } catch {
    return router.createUrlTree(['/login']);
  }
};