'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useState } from 'react';
import { Toaster } from '@/components/ui/sonner';
import { WishlistProvider } from '@/components/wishlist/wishlist-context';

export function Providers({ children }: { children: React.ReactNode }) {
  // Create a stable QueryClient per-session (not per-render)
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            // Data is fresh for 2 minutes before background refetch
            staleTime: 2 * 60 * 1000,
            // Keep unused data cached for 5 minutes
            gcTime: 5 * 60 * 1000,
            // Retry once on failure
            retry: 1,
            refetchOnWindowFocus: false,
          },
          mutations: {
            retry: 0,
          },
        },
      })
  );

  return (
    <QueryClientProvider client={queryClient}>
      <WishlistProvider>
        {children}
        <Toaster richColors position="top-right" />
      </WishlistProvider>
    </QueryClientProvider>
  );
}
