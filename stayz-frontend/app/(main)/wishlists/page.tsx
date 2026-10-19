'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { wishlistsApi } from '@/lib/api';
import { useAuth } from '@/hooks';
import { toast } from 'sonner';
import { getErrorMessage } from '@/lib/api/client';
import {
  Heart,
  Plus,
  FolderHeart,
  Loader2,
  Compass,
  X,
  Sparkles,
} from 'lucide-react';

export default function WishlistsPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { isAuthenticated, isHydrated } = useAuth();
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');

  // Auth guard
  useEffect(() => {
    if (isHydrated && !isAuthenticated) {
      router.push('/login?redirect=/wishlists');
    }
  }, [isHydrated, isAuthenticated, router]);

  // Fetch all user wishlists
  const {
    data: wishlists = [],
    isLoading,
    isError,
  } = useQuery({
    queryKey: ['my-wishlists'],
    queryFn: wishlistsApi.getMyWishlists,
    enabled: isHydrated && isAuthenticated,
  });

  // Create wishlist mutation
  const createMutation = useMutation({
    mutationFn: (name: string) => wishlistsApi.create({ name }),
    onSuccess: (newW) => {
      queryClient.invalidateQueries({ queryKey: ['my-wishlists'] });
      queryClient.invalidateQueries({ queryKey: ['wishlist-status'] });
      toast.success(`Created wishlist "${newW.name}"`);
      setNewTitle('');
      setIsCreateOpen(false);
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    },
  });

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    createMutation.mutate(newTitle.trim());
  };

  if (!isHydrated || isLoading) {
    return (
      <div className="max-w-[1360px] mx-auto px-6 py-12">
        <div className="h-9 w-48 rounded-lg skeleton-shimmer mb-2" />
        <div className="h-4 w-72 rounded skeleton-shimmer mb-8" />
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="aspect-[1/1] rounded-2xl skeleton-shimmer" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-[1360px] mx-auto px-6 py-10">
      {/* ── Header ── */}
      <div className="flex items-center justify-between gap-4 mb-8 flex-wrap">
        <div>
          <h1
            className="text-[clamp(1.6rem,3vw,2.2rem)] font-black text-[#1E1E1E]"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Wishlists
          </h1>
          <p className="text-[14px] text-[#777] mt-1">
            Collect and organize the stays you love across custom collections.
          </p>
        </div>

        <button
          onClick={() => setIsCreateOpen(true)}
          className="px-4 py-2.5 bg-[#6E1E2A] text-white text-[13px] font-bold rounded-lg shadow-[2.5px_2.5px_0_#E8A838] hover:shadow-[1px_1px_0_#E8A838] hover:translate-x-[1.5px] hover:translate-y-[1.5px] transition-all flex items-center gap-2"
        >
          <Plus size={16} />
          Create new wishlist
        </button>
      </div>

      {/* ── Wishlists Grid ── */}
      {wishlists.length === 0 ? (
        <div className="bg-[#FAFAF9] border border-[#E8E4DE] rounded-2xl p-12 text-center max-w-lg mx-auto my-12">
          <div className="w-16 h-16 rounded-full bg-[#FAF6F6] text-[#6E1E2A] flex items-center justify-center mx-auto mb-4">
            <FolderHeart size={30} />
          </div>
          <h3
            className="text-[18px] font-bold text-[#1E1E1E] mb-2"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            No wishlists yet
          </h3>
          <p className="text-[13px] text-[#777] mb-6 leading-relaxed">
            As you search, tap the heart icon on any accommodation to save your favorites or create a trip collection.
          </p>
          <Link
            href="/search"
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#1E1E1E] text-white text-[13px] font-semibold rounded-lg hover:bg-[#383838] transition-colors"
          >
            <Compass size={15} />
            Explore stays
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {wishlists.map((w) => (
            <Link
              key={w.id}
              href={`/wishlists/${w.id}`}
              className="group flex flex-col focus:outline-none"
            >
              {/* Card visual / Cover */}
              <div className="relative aspect-[1/1] rounded-2xl overflow-hidden bg-[#EDE9E4] border border-[#E8E4DE] shadow-sm transition-all duration-300 group-hover:shadow-[0_8px_24px_rgba(0,0,0,0.12)] group-hover:-translate-y-1">
                {w.coverPhotoUrl ? (
                  <img
                    src={w.coverPhotoUrl}
                    alt={w.name}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center gap-2 text-[#999] bg-[#FAF9F7]">
                    <FolderHeart size={36} className="text-[#CCC]" />
                    <span className="text-[12px] font-medium text-[#AAA]">Empty collection</span>
                  </div>
                )}
                {/* Floating pill badge */}
                <div className="absolute bottom-3 right-3 bg-white/90 backdrop-blur-sm px-2.5 py-1 rounded-full text-[11px] font-bold text-[#1E1E1E] shadow-sm">
                  {w.itemCount} {w.itemCount === 1 ? 'stay' : 'stays'}
                </div>
              </div>

              {/* Title & info */}
              <div className="mt-3 px-1">
                <h3
                  className="text-[16px] font-bold text-[#1E1E1E] truncate group-hover:text-[#6E1E2A] transition-colors"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  {w.name}
                </h3>
                <p className="text-[12px] text-[#888] mt-0.5">
                  {w.itemCount === 0 ? 'No stays saved' : `${w.itemCount} saved ${w.itemCount === 1 ? 'stay' : 'stays'}`}
                </p>
              </div>
            </Link>
          ))}
        </div>
      )}

      {/* ── Create Modal ── */}
      {isCreateOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="absolute inset-0" onClick={() => setIsCreateOpen(false)} />
          <div className="relative w-full max-w-md bg-white rounded-2xl shadow-2xl border border-[#EBEBEB] p-6 z-10 animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between pb-4 border-b border-[#F0EDE9] mb-4">
              <h2
                className="text-[17px] font-bold text-[#1E1E1E]"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                Create new wishlist
              </h2>
              <button
                onClick={() => setIsCreateOpen(false)}
                className="w-8 h-8 rounded-full flex items-center justify-center text-[#777] hover:bg-[#F5F4F2] hover:text-[#1E1E1E] transition-colors"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label className="block text-[12px] font-bold text-[#1E1E1E] mb-1.5">
                  Name
                </label>
                <input
                  type="text"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="e.g. Summer in Tangier, Marrakech Riads"
                  maxLength={50}
                  autoFocus
                  className="w-full px-3.5 py-2.5 text-[14px] rounded-lg border border-[#D5D0C9] focus:outline-none focus:ring-2 focus:ring-[#6E1E2A] bg-white"
                />
                <p className="text-[11px] text-[#888] mt-1 text-right">
                  {50 - newTitle.length} characters left
                </p>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#F0EDE9]">
                <button
                  type="button"
                  onClick={() => setIsCreateOpen(false)}
                  className="px-4 py-2 text-[13px] font-semibold text-[#555] hover:bg-[#F5F4F2] rounded-lg transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!newTitle.trim() || createMutation.isPending}
                  className="px-5 py-2 text-[13px] font-bold text-white bg-[#6E1E2A] rounded-lg shadow-[2px_2px_0_#E8A838] hover:shadow-[1px_1px_0_#E8A838] hover:translate-x-[1px] hover:translate-y-[1px] disabled:opacity-50 disabled:shadow-none transition-all flex items-center gap-2"
                >
                  {createMutation.isPending && (
                    <Loader2 size={13} className="animate-spin" />
                  )}
                  Create
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
