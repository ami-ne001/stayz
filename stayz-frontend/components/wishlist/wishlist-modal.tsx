'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { wishlistsApi } from '@/lib/api';
import { toast } from 'sonner';
import { getErrorMessage } from '@/lib/api/client';
import {
  X,
  Plus,
  Check,
  Heart,
  Loader2,
  FolderHeart,
  ArrowLeft,
} from 'lucide-react';

interface WishlistModalProps {
  accommodationId: number;
  onClose: () => void;
}

export function WishlistModal({ accommodationId, onClose }: WishlistModalProps) {
  const queryClient = useQueryClient();
  const [isCreating, setIsCreating] = useState(false);
  const [newWishlistName, setNewWishlistName] = useState('');

  // Fetch wishlists and status for this accommodation
  const { data: statusData, isLoading } = useQuery({
    queryKey: ['wishlist-status', accommodationId],
    queryFn: () => wishlistsApi.getAccommodationStatus(accommodationId),
    staleTime: 0,
    refetchOnMount: 'always',
  });

  // Toggle accommodation in/out of a wishlist
  const toggleMutation = useMutation({
    mutationFn: (wishlistId: number) =>
      wishlistsApi.toggleAccommodation(wishlistId, accommodationId),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['wishlist-status'] });
      queryClient.invalidateQueries({ queryKey: ['saved-accommodation-ids'] });
      queryClient.invalidateQueries({ queryKey: ['my-wishlists'] });
      queryClient.invalidateQueries({ queryKey: ['wishlist-detail', res.wishlistId] });
      toast.success(res.message);
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    },
  });

  // Create new wishlist and add the accommodation to it
  const createMutation = useMutation({
    mutationFn: async (name: string) => {
      const created = await wishlistsApi.create({ name: name.trim() });
      await wishlistsApi.addAccommodation(created.id, accommodationId);
      return created;
    },
    onSuccess: (created) => {
      queryClient.invalidateQueries({ queryKey: ['wishlist-status'] });
      queryClient.invalidateQueries({ queryKey: ['saved-accommodation-ids'] });
      queryClient.invalidateQueries({ queryKey: ['my-wishlists'] });
      toast.success(`Created "${created.name}" and saved property!`);
      setNewWishlistName('');
      setIsCreating(false);
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    },
  });

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newWishlistName.trim()) return;
    createMutation.mutate(newWishlistName);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 animate-in fade-in duration-200">
      <div className="absolute inset-0" onClick={onClose} />

      <div className="relative w-full max-w-[480px] bg-white rounded-2xl shadow-2xl border border-[#EBEBEB] overflow-hidden flex flex-col z-10 animate-in zoom-in-95 duration-200">
        {/* ── Modal Header ── */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#F0EDE9]">
          {isCreating ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsCreating(false)}
                className="w-7 h-7 rounded-full flex items-center justify-center text-[#777] hover:bg-[#F5F4F2] hover:text-[#1E1E1E] transition-colors -ml-1.5"
              >
                <ArrowLeft size={16} />
              </button>
              <h2
                className="text-[17px] font-bold text-[#1E1E1E]"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                Create new wishlist
              </h2>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Heart size={18} className="fill-[#E11D48] text-[#E11D48]" />
              <h2
                className="text-[17px] font-bold text-[#1E1E1E]"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                Save to wishlist
              </h2>
            </div>
          )}

          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full flex items-center justify-center text-[#777] hover:bg-[#F5F4F2] hover:text-[#1E1E1E] transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* ── Modal Body ── */}
        <div className="p-6">
          {isCreating ? (
            /* Creation Form */
            <form onSubmit={handleCreateSubmit} className="py-2 space-y-4 max-w-[440px] mx-auto">
              <div>
                <label className="block text-[13px] font-bold text-[#1E1E1E] mb-1.5">
                  Name your wishlist
                </label>
                <input
                  type="text"
                  value={newWishlistName}
                  onChange={(e) => setNewWishlistName(e.target.value)}
                  placeholder="e.g. Summer in Tangier, Marrakech Riads"
                  maxLength={50}
                  autoFocus
                  className="w-full px-3.5 py-2.5 text-[14px] rounded-xl border border-[#D5D0C9] focus:outline-none focus:ring-2 focus:ring-[#6E1E2A] bg-white text-[#1E1E1E]"
                />
                <p className="text-[11px] text-[#888] mt-1 text-right">
                  {50 - newWishlistName.length} characters left
                </p>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[#F0EDE9]">
                <button
                  type="button"
                  onClick={() => setIsCreating(false)}
                  className="px-4 py-2 text-[13px] font-semibold text-[#555] hover:bg-[#F5F4F2] rounded-xl transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!newWishlistName.trim() || createMutation.isPending}
                  className="px-5 py-2.5 text-[13px] font-bold text-white bg-[#1E1E1E] hover:bg-[#383838] rounded-xl transition-all disabled:opacity-50 flex items-center gap-2 shadow-sm"
                >
                  {createMutation.isPending && (
                    <Loader2 size={13} className="animate-spin" />
                  )}
                  Create & save
                </button>
              </div>
            </form>
          ) : isLoading ? (
            /* Loading State: 4 square skeletons (2x2) */
            <div className="grid grid-cols-2 gap-3.5 max-w-[440px] mx-auto p-1.5">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="aspect-square rounded-2xl skeleton-shimmer" />
              ))}
            </div>
          ) : statusData?.wishlists?.length === 0 ? (
            /* Empty state when user has no wishlists yet */
            <div className="py-10 text-center flex flex-col items-center">
              <div className="w-12 h-12 rounded-full bg-[#FAF9F7] border border-[#EBEBEB] flex items-center justify-center text-[#999] mb-3">
                <FolderHeart size={22} />
              </div>
              <p className="text-[14px] font-bold text-[#1E1E1E]">No wishlists yet</p>
              <p className="text-[12px] text-[#777] mt-1 max-w-[240px]">
                Create your first wishlist below to save this stay.
              </p>
            </div>
          ) : (
            /* 4 Squares Layout: 2 in each line, others below via scroll */
            <div className="grid grid-cols-2 gap-3.5 max-w-[440px] mx-auto max-h-[455px] overflow-y-auto p-1.5">
              {statusData?.wishlists?.map((wishlist) => {
                const isChecked = wishlist.containsAccommodation;
                const isPending =
                  toggleMutation.isPending && toggleMutation.variables === wishlist.id;

                return (
                  <button
                    key={wishlist.id}
                    onClick={() => toggleMutation.mutate(wishlist.id)}
                    disabled={isPending}
                    className={`aspect-square rounded-2xl overflow-hidden relative group text-left transition-all duration-200 cursor-pointer ${
                      isChecked
                        ? 'ring-2 ring-inset ring-[#1E1E1E] shadow-md'
                        : 'border border-[#CCC7BF] hover:border-[#777] hover:shadow-xs'
                    }`}
                  >
                    {/* Cover photo or placeholder */}
                    {wishlist.coverPhotoUrl ? (
                      <>
                        <img
                          src={wishlist.coverPhotoUrl}
                          alt={wishlist.name}
                          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent" />
                      </>
                    ) : (
                      <div className="w-full h-full bg-[#FAF9F7] flex flex-col items-center justify-center p-3">
                        <FolderHeart size={30} className="text-[#C4BEB5] mb-6" />
                      </div>
                    )}

                    {/* Top-right checkmark indicator */}
                    <div className="absolute top-2.5 right-2.5 z-10">
                      <div
                        className={`w-7 h-7 rounded-full flex items-center justify-center transition-all ${
                          isChecked
                            ? 'bg-[#E11D48] text-white shadow-md'
                            : wishlist.coverPhotoUrl
                            ? 'bg-black/40 border border-white/80 text-transparent'
                            : 'bg-white border border-[#CCCCCC] text-transparent'
                        }`}
                      >
                        {isPending ? (
                          <Loader2 size={13} className="animate-spin text-white" />
                        ) : isChecked ? (
                          <Check size={15} strokeWidth={3} />
                        ) : null}
                      </div>
                    </div>

                    {/* Bottom labels */}
                    <div
                      className={`absolute bottom-3 left-3 right-3 ${
                        wishlist.coverPhotoUrl ? 'text-white' : 'text-[#1E1E1E]'
                      }`}
                    >
                      <p
                        className={`text-[14px] font-bold truncate leading-tight ${
                          wishlist.coverPhotoUrl ? 'drop-shadow-sm' : ''
                        }`}
                      >
                        {wishlist.name}
                      </p>
                      <p
                        className={`text-[11px] mt-0.5 ${
                          wishlist.coverPhotoUrl
                            ? 'text-white/85 drop-shadow-sm'
                            : 'text-[#888]'
                        }`}
                      >
                        {wishlist.itemCount}{' '}
                        {wishlist.itemCount === 1 ? 'stay' : 'stays'}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* ── Modal Footer ── */}
        {!isCreating && (
          <div className="px-6 py-3.5 border-t border-[#F0EDE9] flex items-center justify-end gap-3 bg-white">
            <button
              type="button"
              onClick={() => setIsCreating(true)}
              className="px-4 py-2.5 bg-[#1E1E1E] hover:bg-[#383838] text-white text-[13px] font-bold rounded-xl transition-all shadow-sm flex items-center gap-2"
            >
              <Plus size={15} />
              Create new wishlist
            </button>

            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 bg-[#F5F4F2] hover:bg-[#EAE6DF] text-[#1E1E1E] text-[13px] font-bold rounded-xl transition-colors"
            >
              Done
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
