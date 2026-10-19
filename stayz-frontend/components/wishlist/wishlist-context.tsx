'use client';

import { createContext, useContext, useState, useMemo, ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { wishlistsApi } from '@/lib/api';
import { useAuth } from '@/hooks';
import { WishlistModal } from './wishlist-modal';

interface WishlistContextType {
  openWishlistModal: (accommodationId: number) => void;
  closeWishlistModal: () => void;
  savedAccommodationIds: Set<number>;
  isSaved: (accommodationId: number) => boolean;
}

const WishlistContext = createContext<WishlistContextType | null>(null);

export function WishlistProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const { isAuthenticated, isHydrated } = useAuth();
  const [activeAccommodationId, setActiveAccommodationId] = useState<number | null>(null);

  // Fetch saved accommodation IDs in bulk for current user
  const { data: savedIdsArray = [] } = useQuery({
    queryKey: ['saved-accommodation-ids'],
    queryFn: wishlistsApi.getSavedAccommodationIds,
    enabled: isHydrated && isAuthenticated,
    staleTime: 1000 * 60 * 5, // 5 minutes
  });

  const savedAccommodationIds = useMemo(() => new Set(savedIdsArray), [savedIdsArray]);

  const isSaved = (accommodationId: number) => savedAccommodationIds.has(accommodationId);

  const openWishlistModal = (accommodationId: number) => {
    if (!isAuthenticated) {
      router.push(`/login?redirect=/accommodations/${accommodationId}`);
      return;
    }
    setActiveAccommodationId(accommodationId);
  };

  const closeWishlistModal = () => {
    setActiveAccommodationId(null);
  };

  return (
    <WishlistContext.Provider
      value={{
        openWishlistModal,
        closeWishlistModal,
        savedAccommodationIds,
        isSaved,
      }}
    >
      {children}
      {activeAccommodationId !== null && (
        <WishlistModal
          accommodationId={activeAccommodationId}
          onClose={closeWishlistModal}
        />
      )}
    </WishlistContext.Provider>
  );
}

export function useWishlist() {
  const context = useContext(WishlistContext);
  if (!context) {
    throw new Error('useWishlist must be used within a WishlistProvider');
  }
  return context;
}
