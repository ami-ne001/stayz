'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { reviewsApi } from '@/lib/api';
import { useAuth } from '@/hooks';
import { Star, MessageSquare, AlertCircle, Flag } from 'lucide-react';
import { ReportModal } from '@/components/report/report-modal';

interface ReviewsSectionProps {
  accommodationId: number;
  hostId?: number;
}

export function ReviewsSection({ accommodationId, hostId }: ReviewsSectionProps) {
  const { user, isAuthenticated } = useAuth();
  const [reportingReview, setReportingReview] = useState<{ id: number; title: string } | null>(null);

  const isListingOwner = isAuthenticated && !!hostId && user?.id === hostId;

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
      {isLoading ? (
        <div className="space-y-4">
          <div className="h-10 w-48 rounded-xl border border-stone-200 skeleton-shimmer" />
          <div className="h-20 w-full rounded-2xl border border-stone-200 skeleton-shimmer" />
        </div>
      ) : isError ? (
        <div className="p-5 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-[13px] flex items-center gap-2">
          <AlertCircle size={16} />
          <span>Failed to load guest reviews.</span>
        </div>
      ) : total === 0 ? (
        <div className="bg-white border border-[#E8E4DE] rounded-2xl p-8 text-center">
          <MessageSquare size={32} className="text-[#bbb] mx-auto mb-2" />
          <p className="text-[14px] font-semibold text-[#666]">No reviews yet</p>
          <p className="text-[12px] text-[#999] mt-0.5">
            Be among the first guests to review this stay after your checkout!
          </p>
        </div>
      ) : (
        <div className="space-y-8">
          {/* ── Summary Card with Border (Row 1: Average, Row 2: Breakdown) ── */}
          <div className="bg-white border border-[#E8E4DE] rounded-2xl p-6 sm:p-7 shadow-xs space-y-5">
            {/* ── Row 1: Average Rating ── */}
            <div className="flex items-center gap-2.5">
              <Star size={26} className="fill-[#E8A838] text-[#E8A838]" />
              <span
                className="text-[26px] font-black tracking-tight text-[#1E1E1E]"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {avg != null ? avg.toFixed(2) : '5.00'}
              </span>
              <span className="text-[#999] text-[20px]">·</span>
              <span
                className="text-[17px] font-bold text-[#1E1E1E]"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {total} {total === 1 ? 'review' : 'reviews'}
              </span>
            </div>

            {/* ── Row 2: All review counts in one line (1.5x bigger bars) ── */}
            <div className="flex flex-wrap items-center gap-2.5 sm:gap-3.5">
              {[5, 4, 3, 2, 1].map((stars) => {
                const count = starCounts[stars] || 0;
                const pct = total > 0 ? (count / total) * 100 : 0;
                return (
                  <div
                    key={stars}
                    className="flex items-center gap-2.5 px-3.5 py-2 rounded-xl bg-[#FAFAF9] border border-[#E8E4DE] text-[13px]"
                  >
                    <span className="font-bold text-[#1E1E1E] flex items-center gap-1">
                      {stars} <Star size={12} className="fill-[#E8A838] text-[#E8A838]" />
                    </span>
                    <div className="w-20 sm:w-24 h-2.5 bg-[#EAE6DF] rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#6E1E2A] rounded-full transition-all duration-500"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="font-semibold text-[#666] text-[12px]">{count}</span>
                  </div>
                );
              })}
            </div>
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
                    {/* Guest identity, rating & report/dispute button */}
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

                      {/* Dispute button: ONLY visible to the listing owner */}
                      {isListingOwner && (
                        <button
                          onClick={() => setReportingReview({ id: r.id, title: `Review by ${r.guestName}` })}
                          className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-stone-500 hover:text-rose-600 hover:bg-rose-50 transition-all cursor-pointer text-[12px] font-semibold border border-transparent hover:border-rose-200"
                          title="Dispute this guest review for removal"
                        >
                          <Flag size={12} />
                          <span>Dispute</span>
                        </button>
                      )}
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

      {/* Review Dispute Modal */}
      {reportingReview && (
        <ReportModal
          isOpen={!!reportingReview}
          onClose={() => setReportingReview(null)}
          targetType="REVIEW"
          targetId={reportingReview.id}
          targetTitle={reportingReview.title}
          isDispute={true}
        />
      )}
    </div>
  );
}
