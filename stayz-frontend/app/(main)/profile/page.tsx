'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks';
import { Loader2 } from 'lucide-react';

export default function ProfileRedirectPage() {
  const router = useRouter();
  const { user, isAuthenticated, isHydrated, isHost } = useAuth();

  useEffect(() => {
    if (isHydrated) {
      if (!isAuthenticated || !user) {
        router.replace('/login');
      } else {
        const roleParam = isHost ? 'host' : 'guest';
        router.replace(`/users/${user.id}?role=${roleParam}`);
      }
    }
  }, [isHydrated, isAuthenticated, user, isHost, router]);

  return (
    <div className="min-h-[60vh] flex items-center justify-center">
      <Loader2 className="w-8 h-8 animate-spin text-burgundy" />
    </div>
  );
}
