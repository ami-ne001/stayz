'use client';

import { useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { useAuth } from '@/hooks';

/**
 * AdminRedirectGuard:
 * Wraps the (main) layout. If a logged-in user with role ADMIN visits
 * any guest/host page (e.g. '/', '/search', '/accommodations/...'),
 * this guard immediately redirects them to '/admin' and prevents
 * guest layout and pages from rendering or flashing.
 */
export function AdminRedirectGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { isAuthenticated, isHydrated, isAdmin } = useAuth();

  useEffect(() => {
    if (isHydrated && isAuthenticated && isAdmin) {
      router.replace('/admin');
    }
  }, [isHydrated, isAuthenticated, isAdmin, router, pathname]);

  // If hydrated and user is admin, block rendering the guest/host page completely
  if (isHydrated && isAuthenticated && isAdmin) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FAFAF9]">
        <div className="w-8 h-8 border-2 border-[#6E1E2A] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return <>{children}</>;
}

