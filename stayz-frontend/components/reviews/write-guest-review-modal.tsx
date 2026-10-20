'use client';

import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { reviewsApi } from '@/lib/api';
import { getErrorMessage } from '@/lib/api/client';
import { toast } from 'sonner';
import { Star, X, Loader2, UserCheck } from 'lucide-react';

interface WriteGuestReviewModalProps {
  bookingId: number;
  guestName: string;
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export function WriteGuestReviewModal({
  bookingId,
  guestName,
  isOpen,
  onClose,
  onSuccess,
}: WriteGuestReviewModalProps) {
  const queryClient = useQueryClient();
  const [rating, setRating] = useState<number>(5);
  const [hoveredRating, setHoveredRating] = useState<number | null>(null);
  const [comment, setComment] = useState<string>('');

  const { mutate, isPending } = useMutation({
    mutationFn: () =>
      reviewsApi.createGuestReview(bookingId, {
        guestRating: rating,
        guestComment: comment.trim() || undefined,
      }),
    onSuccess: () => {
      toast.success(`Feedback for ${guestName} has been submitted!`);
      queryClient.invalidateQueries({ queryKey: ['host-bookings'] });
      if (onSuccess) onSuccess();
      onClose();
    },
    onError: (err) => {
      toast.error(getErrorMessage(err) || 'Failed to submit review for guest.');
    },
  });

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (rating < 1 || rating > 5) {
      toast.error('Please choose a rating from 1 to 5.');
      return;
    }
    mutate();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="relative w-full max-w-lg bg-white rounded-3xl p-6 sm:p-8 shadow-2xl border border-[#E8E4DE]">
        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          className="absolute top-5 right-5 p-2 rounded-full text-stone-400 hover:text-charcoal hover:bg-stone-100 transition-colors cursor-pointer"
        >
          <X size={18} />
        </button>

        {/* Header */}
        <div className="mb-6">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#6E1E2A]/10 text-[#6E1E2A] mb-2">
            <UserCheck size={13} />
            Host Evaluation
          </div>
          <h2
            className="text-xl sm:text-2xl font-black text-[#1E1E1E]"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Review {guestName}
          </h2>
          <p className="text-xs sm:text-sm text-stone-500 mt-1">
            Rate your guest regarding house rules, cleanliness, and communication.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Star selector */}
          <div className="text-center py-2">
            <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-3">
              Guest Behavior Rating
            </label>
            <div className="flex items-center justify-center gap-2">
              {[1, 2, 3, 4, 5].map((star) => {
                const isFilled =
                  hoveredRating !== null ? star <= hoveredRating : star <= rating;

                return (
                  <button
                    key={star}
                    type="button"
                    onMouseEnter={() => setHoveredRating(star)}
                    onMouseLeave={() => setHoveredRating(null)}
                    onClick={() => setRating(star)}
                    className="p-1 transition-transform hover:scale-110 cursor-pointer focus:outline-none"
                  >
                    <Star
                      size={32}
                      className={`transition-colors ${
                        isFilled
                          ? 'fill-[#E8A838] text-[#E8A838]'
                          : 'text-stone-300 hover:text-stone-400'
                      }`}
                    />
                  </button>
                );
              })}
            </div>
            <span className="text-xs text-stone-500 font-medium mt-2 block">
              {rating === 5 && '🌟 Excellent guest — would gladly host again'}
              {rating === 4 && '✨ Good guest — respected house rules'}
              {rating === 3 && '👍 Acceptable stay'}
              {rating === 2 && '👎 Had some issues with rules or cleanliness'}
              {rating === 1 && '⚠️ Difficult guest — would not recommend'}
            </span>
          </div>

          {/* Comment */}
          <div>
            <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-2">
              Private feedback & public notes (optional)
            </label>
            <textarea
              rows={4}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="e.g. Left the place spotless, followed all check-out instructions, and communicated promptly."
              className="w-full px-4 py-3 text-sm rounded-2xl border border-stone-200 focus:outline-none focus:ring-2 focus:ring-[#6E1E2A]/30 focus:border-[#6E1E2A] text-charcoal"
            />
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isPending}
              className="px-5 py-2.5 rounded-xl border border-stone-200 text-stone-600 hover:bg-stone-50 text-xs font-semibold transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="px-6 py-2.5 rounded-xl bg-[#6E1E2A] text-white text-xs font-bold shadow-[3px_3px_0_#E8A838] hover:shadow-[1px_1px_0_#E8A838] hover:translate-x-[2px] hover:translate-y-[2px] transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {isPending && <Loader2 size={14} className="animate-spin" />}
              {isPending ? 'Submitting...' : 'Submit Evaluation'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
