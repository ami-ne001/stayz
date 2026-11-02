'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { reviewsApi } from '@/lib/api';
import { Star, MessageSquare, AlertCircle, Flag } from 'lucide-react';
import { ReportModal } from '@/components/report/report-modal';

interface ReviewsSectionProps {
  accommodationId: number;
}

export function ReviewsSection({ accommodationId }: ReviewsSectionProps) {
  const [reportingReview, setReportingReview] = useState<{ id: number; title: string } | null>(null);

  const { data, isLoading, isError } = useQuery({
    queryKey: ['accommodation-reviews', accommodationId],
    queryFn: () => reviewsApi.getAccommodationReviews(accommodationId),
  });

  const reviews = data?.reviews || [];
  const total = data?.totalReviews || 0;
  const avg = data?.averageRating;

  // Calculate breakdown for 1 to 5 stars
  const starCounts: Record<number, number> = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  reviews.forEach((r) => {
    if (r.rating && r.rating >= 1 && r.rating <= 5) {
      starCounts[r.rating] = (starCounts[r.rating] || 0) + 1;
    }
  });

  const formatDate = (dateStr: string) => {
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
    } catch {
      return dateStr;
    }
  };

  return (
    <div id="reviews-section" className="pt-8 border-t border-[#E8E4DE] mb-12">
      {/* ── Section Header ── */}
      <div className="flex items-center gap-3 mb-6">
        <div className="flex items-center gap-1.5 text-[22px] font-black text-[#1E1E1E]" style={{ fontFamily: 'var(--font-display)' }}>
          <Star size={22} className="fill-[#E8A838] text-[#E8A838]" />
          <span>{avg != null ? avg.toFixed(2) : 'No ratings yet'}</span>
        </div>
        <span className="text-[#999] text-[20px]">·</span>
        <span className="text-[16px] font-bold text-[#1E1E1E]" style={{ fontFamily: 'var(--font-display)' }}>
          {total} {total === 1 ? 'review' : 'reviews'}
        </span>
      </div>

      {isLoading ? (
        <div className="space-y-4">
          <div className="h-20 rounded-2xl border border-stone-200 skeleton-shimmer" />
          <div className="h-28 rounded-2xl border border-stone-200 skeleton-shimmer" />
        </div>
      ) : isError ? (
        <div className="p-5 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-[13px] flex items-center gap-2">
          <AlertCircle size={16} />
          <span>Failed to load guest reviews.</span>
        </div>
      ) : total === 0 ? (
        <div className="p-8 rounded-2xl bg-[#FAFAF9] border border-[#E8E4DE] text-center">
          <MessageSquare size={32} className="mx-auto text-stone-300 mb-2" />
          <p className="text-[14px] font-semibold text-[#1E1E1E]">No reviews yet</p>
          <p className="text-[13px] text-[#777] mt-1">
            Guests who complete a verified stay at this property will be able to share their experience.
          </p>
        </div>
      ) : (
        <div>
          {/* ── Rating distribution bars ── */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-2 mb-8 max-w-xl">
            {[5, 4, 3, 2, 1].map((stars) => {
              const count = starCounts[stars] || 0;
              const pct = total > 0 ? (count / total) * 100 : 0;
              return (
                <div key={stars} className="flex items-center gap-3 text-[12px] text-[#555]">
                  <span className="w-3 font-semibold">{stars}</span>
                  <div className="flex-1 h-2 bg-[#EAE7E1] rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#6E1E2A] rounded-full transition-all duration-500"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="w-8 text-right text-[11px] text-[#888]">{count}</span>
                </div>
              );
            })}
          </div>

          {/* ── Reviews list ── */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {reviews.map((r) => {
              const initials = r.guestName
                ? r.guestName
                    .split(' ')
                    .map((n) => n[0])
                    .join('')
                    .toUpperCase()
                    .slice(0, 2)
                : 'G';

              return (
                <div
                  key={r.id}
                  className="bg-white border border-[#E8E4DE] rounded-2xl p-5 shadow-xs flex flex-col justify-between group"
                >
                  <div>
                    {/* Guest identity, rating & report button */}
                    <div className="flex items-center justify-between gap-3 mb-3">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-[#6E1E2A]/10 text-[#6E1E2A] font-bold text-[13px] flex items-center justify-center flex-shrink-0">
                          {initials}
                        </div>
                        <div>
                          <h4 className="font-bold text-[14px] text-[#1E1E1E] leading-tight">
                            {r.guestName}
                          </h4>
                          <span className="text-[11px] text-[#999] block mt-0.5">
                            {formatDate(r.creationDate)}
                          </span>
                        </div>
                      </div>
                      <button
                        onClick={() => setReportingReview({ id: r.id, title: `Review by ${r.guestName}` })}
                        className="opacity-0 group-hover:opacity-100 focus:opacity-100 p-1.5 rounded-lg text-[#aaa] hover:text-rose-600 hover:bg-rose-50 transition-all cursor-pointer"
                        title="Report this review"
                      >
                        <Flag size={13} />
                      </button>
                    </div>

                    {/* Star score */}
                    <div className="flex items-center gap-1 mb-2">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <Star
                          key={s}
                          size={13}
                          className={
                            s <= r.rating
                              ? 'fill-[#E8A838] text-[#E8A838]'
                              : 'text-stone-300'
                          }
                        />
                      ))}
                    </div>

                    {/* Review text */}
                    {r.comment ? (
                      <p className="text-[13px] text-[#444] leading-relaxed whitespace-pre-line">
                        {r.comment}
                      </p>
                    ) : (
                      <p className="text-[12px] italic text-[#888]">
                        Guest left a {r.rating}-star rating without additional comments.
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Review Report Modal */}
      {reportingReview && (
        <ReportModal
          isOpen={!!reportingReview}
          onClose={() => setReportingReview(null)}
          targetType="REVIEW"
          targetId={reportingReview.id}
          targetTitle={reportingReview.title}
        />
      )}
    </div>
  );
}
