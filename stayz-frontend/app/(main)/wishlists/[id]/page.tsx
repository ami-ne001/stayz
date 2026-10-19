'use client';

import { useState, useEffect, use } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { wishlistsApi } from '@/lib/api';
import { useAuth } from '@/hooks';
import { PropertyCard } from '@/components/property/property-card';
import { toast } from 'sonner';
import { getErrorMessage } from '@/lib/api/client';
import {
  ArrowLeft,
  Edit2,
  Trash2,
  FolderHeart,
  Compass,
  X,
  Loader2,
  Check,
} from 'lucide-react';

export default function WishlistDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const queryClient = useQueryClient();
  const { isAuthenticated, isHydrated } = useAuth();

  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);

  // Auth guard
  useEffect(() => {
    if (isHydrated && !isAuthenticated) {
      router.push(`/login?redirect=/wishlists/${id}`);
    }
  }, [isHydrated, isAuthenticated, router, id]);

  // Fetch wishlist detail
  const {
    data: wishlist,
    isLoading,
    isError,
  } = useQuery({
    queryKey: ['wishlist-detail', id],
    queryFn: () => wishlistsApi.getById(Number(id)),
    enabled: isHydrated && isAuthenticated && !!id,
  });

  // Rename mutation
  const renameMutation = useMutation({
    mutationFn: (newName: string) =>
      wishlistsApi.update(Number(id), { name: newName }),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ['wishlist-detail', id] });
      queryClient.invalidateQueries({ queryKey: ['my-wishlists'] });
      queryClient.invalidateQueries({ queryKey: ['wishlist-status'] });
      toast.success('Wishlist renamed.');
      setIsEditing(false);
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    },
  });

  // Delete wishlist mutation
  const deleteMutation = useMutation({
    mutationFn: () => wishlistsApi.delete(Number(id)),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-wishlists'] });
      queryClient.invalidateQueries({ queryKey: ['saved-accommodation-ids'] });
      queryClient.invalidateQueries({ queryKey: ['wishlist-status'] });
      queryClient.invalidateQueries({ queryKey: ['wishlist-detail', id] });
      toast.success('Wishlist deleted.');
      router.push('/wishlists');
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    },
  });

  const handleRenameSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editName.trim()) return;
    renameMutation.mutate(editName.trim());
  };

  if (!isHydrated || isLoading) {
    return (
      <div className="max-w-[1360px] mx-auto px-6 py-10">
        <div className="h-4 w-32 rounded skeleton-shimmer mb-6" />
        <div className="h-9 w-64 rounded-lg skeleton-shimmer mb-2" />
        <div className="h-4 w-40 rounded skeleton-shimmer mb-8" />
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="aspect-[16/10] rounded-xl skeleton-shimmer" />
          ))}
        </div>
      </div>
    );
  }

  if (isError || !wishlist) {
    return (
      <div className="max-w-[1360px] mx-auto px-6 py-24 text-center">
        <h2
          className="text-[20px] font-bold text-[#1E1E1E] mb-2"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          Wishlist not found
        </h2>
        <p className="text-[14px] text-[#777] mb-6">
          This wishlist might have been deleted or is not accessible.
        </p>
        <Link
          href="/wishlists"
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#1E1E1E] text-white text-[13px] font-semibold rounded-lg hover:bg-[#383838] transition-colors"
        >
          <ArrowLeft size={16} />
          Back to all wishlists
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-[1360px] mx-auto px-6 py-8">
      {/* ── Back button ── */}
      <Link
        href="/wishlists"
        className="inline-flex items-center gap-2 text-[13px] font-semibold text-[#666] hover:text-[#1E1E1E] transition-colors mb-6 group"
      >
        <ArrowLeft size={16} className="transition-transform group-hover:-translate-x-1" />
        All wishlists
      </Link>

      {/* ── Header ── */}
      <div className="flex items-start justify-between gap-4 mb-8 flex-wrap">
        <div>
          {isEditing ? (
            <form onSubmit={handleRenameSubmit} className="flex items-center gap-2">
              <input
                type="text"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                autoFocus
                className="text-[22px] font-black text-[#1E1E1E] border-b-2 border-[#6E1E2A] bg-transparent focus:outline-none"
                style={{ fontFamily: 'var(--font-display)' }}
              />
              <button
                type="submit"
                disabled={renameMutation.isPending || !editName.trim()}
                className="w-8 h-8 rounded-full bg-[#6E1E2A] text-white flex items-center justify-center hover:opacity-90"
              >
                {renameMutation.isPending ? (
                  <Loader2 size={14} className="animate-spin" />
                ) : (
                  <Check size={16} />
                )}
              </button>
              <button
                type="button"
                onClick={() => setIsEditing(false)}
                className="w-8 h-8 rounded-full bg-[#EBEBEB] text-[#555] flex items-center justify-center hover:bg-[#DDD]"
              >
                <X size={16} />
              </button>
            </form>
          ) : (
            <h1
              className="text-[clamp(1.6rem,3vw,2.2rem)] font-black text-[#1E1E1E]"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {wishlist.name}
            </h1>
          )}
          <p className="text-[13px] text-[#777] mt-1">
            {wishlist.totalAccommodations} {wishlist.totalAccommodations === 1 ? 'saved property' : 'saved properties'}
          </p>
        </div>

        {/* Right side actions: Rename and Delete */}
        <div className="ml-auto flex items-center gap-2.5 flex-shrink-0">
          {!isEditing && (
            <button
              onClick={() => {
                setEditName(wishlist.name);
                setIsEditing(true);
              }}
              className="flex items-center gap-1.5 px-3.5 py-2 text-[12px] font-semibold text-[#1E1E1E] bg-white border border-[#E0DBD4] hover:bg-[#F5F4F2] rounded-lg transition-colors shadow-xs"
            >
              <Edit2 size={14} />
              Rename
            </button>
          )}
          <button
            onClick={() => setIsDeleting(true)}
            className="flex items-center gap-1.5 px-3.5 py-2 text-[12px] font-semibold text-[#B91C1C] bg-white border border-[#FCA5A5] hover:bg-[#FEE2E2] rounded-lg transition-colors shadow-xs"
          >
            <Trash2 size={14} />
            Delete
          </button>
        </div>
      </div>

      {/* ── Accommodations Grid ── */}
      {wishlist.accommodations.length === 0 ? (
        <div className="bg-[#FAFAF9] border border-[#E8E4DE] rounded-2xl p-12 text-center max-w-md mx-auto my-12">
          <div className="w-14 h-14 rounded-full bg-[#F5F4F2] text-[#999] flex items-center justify-center mx-auto mb-3">
            <FolderHeart size={26} />
          </div>
          <h3
            className="text-[16px] font-bold text-[#1E1E1E] mb-1.5"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            This wishlist is empty
          </h3>
          <p className="text-[13px] text-[#777] mb-5">
            Click the heart icon on any accommodation to save it here.
          </p>
          <Link
            href="/search"
            className="inline-flex items-center gap-2 px-4 py-2 bg-[#1E1E1E] text-white text-[12px] font-semibold rounded-lg hover:bg-[#383838] transition-colors"
          >
            <Compass size={14} />
            Explore stays
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {wishlist.accommodations.map((acc) => (
            <PropertyCard key={acc.id} item={acc} />
          ))}
        </div>
      )}

      {/* ── Confirm Delete Modal ── */}
      {isDeleting && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 animate-in fade-in duration-200">
          <div className="absolute inset-0" onClick={() => setIsDeleting(false)} />
          <div className="relative w-full max-w-sm bg-white rounded-2xl shadow-2xl border border-[#EBEBEB] p-6 z-10 animate-in zoom-in-95 duration-200">
            <h3
              className="text-[17px] font-bold text-[#1E1E1E] mb-2"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Delete wishlist?
            </h3>
            <p className="text-[13px] text-[#777] mb-6">
              Are you sure you want to delete &ldquo;{wishlist.name}&rdquo;? The saved listings won&apos;t be removed from your other wishlists.
            </p>
            <div className="flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setIsDeleting(false)}
                className="px-4 py-2 text-[13px] font-semibold text-[#555] hover:bg-[#F5F4F2] rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => deleteMutation.mutate()}
                disabled={deleteMutation.isPending}
                className="px-4 py-2 text-[13px] font-bold text-white bg-[#B91C1C] hover:bg-[#991B1B] rounded-lg transition-colors flex items-center gap-1.5"
              >
                {deleteMutation.isPending && (
                  <Loader2 size={13} className="animate-spin" />
                )}
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
