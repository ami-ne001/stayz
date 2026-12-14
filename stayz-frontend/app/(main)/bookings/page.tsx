'use client';

import { useState, useMemo, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { bookingsApi } from '@/lib/api';
import { useAuth } from '@/hooks';
import { BookingResponse, BookingStatus, CANCELLATION_POLICY_META, formatGuestBreakdown } from '@/types';
import { toast } from 'sonner';
import { getErrorMessage } from '@/lib/api/client';
import {
  Calendar,
  MapPin,
  Users,
  Compass,
  AlertCircle,
  Clock,
  CheckCircle2,
  XCircle,
  ChevronRight,
  Loader2,
  Star,
  CreditCard,
  AlertTriangle,
  X,
  FileText,
  Ticket,
  Copy,
  Sparkles,
  Zap,
  Search,
} from 'lucide-react';
import { WriteAccommodationReviewModal } from '@/components/reviews/write-accommodation-review-modal';
import { PaymentModal } from '@/components/booking/payment-modal';
import { InvoiceModal } from '@/components/booking/invoice-modal';

function computeEstimatedRefund(b: BookingResponse): { amount: number; percent: number; reason: string } {
  const total = Number(b.totalPrice || 0);
  if (b.status === 'PENDING') {
    return {
      amount: total,
      percent: 100,
      reason: 'Pending host approval: cancelling a pending request always issues a full refund.',
    };
  }
  if (b.nonRefundable) {
    return {
      amount: 0,
      percent: 0,
      reason: 'This reservation was booked with the 10% non-refundable discount.',
    };
  }
  const policy = b.cancellationPolicy || 'FLEXIBLE';
  const [y, m, d] = b.checkInDate.split('-').map(Number);
  const checkIn = new Date(y, m - 1, d);
  const now = new Date();
  const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const daysBefore = Math.round((checkIn.getTime() - todayMidnight.getTime()) / 86400000);

  if (policy === 'FLEXIBLE') {
    if (daysBefore >= 1) {
      return { amount: total, percent: 100, reason: 'Flexible policy: full refund up to 1 day before check-in.' };
    }
    return { amount: 0, percent: 0, reason: 'Flexible policy: no refund within 24 hours of check-in.' };
  }
  if (policy === 'MODERATE') {
    if (daysBefore >= 5) {
      return { amount: total, percent: 100, reason: 'Moderate policy: full refund 5+ days before check-in.' };
    }
    if (daysBefore >= 1) {
      return { amount: total * 0.5, percent: 50, reason: 'Moderate policy: 50% refund between 1 and 5 days before check-in.' };
    }
    return { amount: 0, percent: 0, reason: 'Moderate policy: no refund within 24 hours of check-in.' };
  }
  if (daysBefore >= 7) {
    return { amount: total * 0.5, percent: 50, reason: 'Strict policy: 50% refund 7+ days before check-in.' };
  }
  return { amount: 0, percent: 0, reason: 'Strict policy: no refund within 7 days of check-in.' };
}

type TabFilter = 'ALL' | 'UPCOMING' | 'COMPLETED' | 'CANCELLED';

export default function BookingsPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { isAuthenticated, isHydrated } = useAuth();
  const [activeTab, setActiveTab] = useState<TabFilter>('ALL');
  const [cancellingId, setCancellingId] = useState<number | null>(null);
  const [cancelTarget, setCancelTarget] = useState<BookingResponse | null>(null);
  const [reviewBooking, setReviewBooking] = useState<{ id: number; title: string } | null>(null);
  const [paymentBooking, setPaymentBooking] = useState<BookingResponse | null>(null);
  const [selectedInvoiceId, setSelectedInvoiceId] = useState<number | null>(null);

  // Auth guard
  useEffect(() => {
    if (isHydrated && !isAuthenticated) {
      router.push('/login');
    }
  }, [isHydrated, isAuthenticated, router]);

  // Fetch bookings
  const {
    data: bookings = [],
    isLoading,
    isError,
  } = useQuery({
    queryKey: ['my-bookings'],
    queryFn: bookingsApi.getMyBookings,
    enabled: isHydrated && isAuthenticated,
  });

  // Cancel booking mutation
  const cancelMutation = useMutation({
    mutationFn: (id: number) => bookingsApi.cancel(id),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ['my-bookings'] });
      const refunded = Number(updated.refundAmount ?? 0);
      toast.success(
        refunded > 0
          ? `Booking cancelled. Refund issued: $${refunded.toFixed(2)}.`
          : 'Your booking has been cancelled (non-refundable).'
      );
      setCancellingId(null);
      setCancelTarget(null);
    },
    onError: (err) => {
      toast.error(getErrorMessage(err) || 'Failed to cancel booking.');
      setCancellingId(null);
    },
  });

  // Classify bookings into categories
  const today = useMemo(() => new Date().toISOString().split('T')[0], []);

  const categorized = useMemo(() => {
    const upcoming: BookingResponse[] = [];
    const completed: BookingResponse[] = [];
    const cancelled: BookingResponse[] = [];

    bookings.forEach((b) => {
      const isPast = b.checkOutDate < today;
      if (b.status === 'CANCELLED' || b.status === 'REJECTED' || b.status === 'EXPIRED') {
        cancelled.push(b);
      } else if (b.status === 'COMPLETED' || (b.status === 'CONFIRMED' && isPast)) {
        completed.push(b);
      } else {
        upcoming.push(b);
      }
    });

    // Sort: upcoming by checkIn asc, others by checkIn desc
    upcoming.sort((a, b) => (a.checkInDate || '').localeCompare(b.checkInDate || ''));
    completed.sort((a, b) => (b.checkInDate || '').localeCompare(a.checkInDate || ''));
    cancelled.sort((a, b) => (b.checkInDate || '').localeCompare(a.checkInDate || ''));

    return { upcoming, completed, cancelled };
  }, [bookings, today]);

  // Filtered list based on active tab
  const displayedBookings = useMemo(() => {
    if (activeTab === 'UPCOMING') return categorized.upcoming;
    if (activeTab === 'COMPLETED') return categorized.completed;
    if (activeTab === 'CANCELLED') return categorized.cancelled;
    // ALL: show trips from newest to oldest
    return [...bookings].sort((a, b) => {
      if (a.creationDate && b.creationDate) {
        const cmp = b.creationDate.localeCompare(a.creationDate);
        if (cmp !== 0) return cmp;
      }
      if (a.checkInDate && b.checkInDate) {
        const cmp = b.checkInDate.localeCompare(a.checkInDate);
        if (cmp !== 0) return cmp;
      }
      return b.id - a.id;
    });
  }, [activeTab, categorized, bookings]);

  const handleCancelClick = (booking: BookingResponse) => {
    setCancelTarget(booking);
  };

  const confirmCancel = () => {
    if (!cancelTarget) return;
    setCancellingId(cancelTarget.id);
    cancelMutation.mutate(cancelTarget.id);
  };

  // Helper for status badge styling
  const getStatusBadge = (status: BookingStatus) => {
    switch (status) {
      case 'CONFIRMED':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
            <CheckCircle2 className="w-3.5 h-3.5" />
            Confirmed
          </span>
        );
      case 'PENDING':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200">
            <Clock className="w-3.5 h-3.5" />
            Pending Approval
          </span>
        );
      case 'CANCELLED':
      case 'REJECTED':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200">
            <XCircle className="w-3.5 h-3.5" />
            {status === 'CANCELLED' ? 'Cancelled' : 'Declined'}
          </span>
        );
      case 'COMPLETED':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-stone-100 text-stone-600 border border-stone-200">
            Completed
          </span>
        );
      case 'EXPIRED':
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-stone-100 text-stone-500 border border-stone-200">
            Expired
          </span>
        );
    }
  };

  if (!isHydrated || (!isAuthenticated && isHydrated)) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-burgundy" />
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl sm:text-4xl font-display font-bold text-charcoal">My Trips</h1>
          <p className="mt-1 text-sm text-stone-500">
            {categorized.upcoming.length} upcoming trip{categorized.upcoming.length !== 1 ? 's' : ''} ·{' '}
            {categorized.completed.length} past trip{categorized.completed.length !== 1 ? 's' : ''}
          </p>
        </div>

        <Link
          href="/search"
          className="inline-flex items-center gap-2 self-start sm:self-auto text-sm font-semibold text-burgundy hover:text-burgundy-dark transition-colors"
        >
          <Compass className="w-4 h-4" />
          Explore new stays
        </Link>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-stone-200 mb-8 overflow-x-auto pb-1">
        {(
          [
            { id: 'ALL', label: 'All Trips', count: bookings.length },
            { id: 'UPCOMING', label: 'Upcoming', count: categorized.upcoming.length },
            { id: 'COMPLETED', label: 'Completed', count: categorized.completed.length },
            { id: 'CANCELLED', label: 'Cancelled', count: categorized.cancelled.length },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-all whitespace-nowrap cursor-pointer ${activeTab === tab.id
                ? 'border-burgundy text-burgundy font-semibold'
                : 'border-transparent text-stone-500 hover:text-charcoal hover:border-stone-300'
              }`}
          >
            {tab.label}
            <span
              className={`text-xs px-2 py-0.5 rounded-full ${activeTab === tab.id ? 'bg-burgundy/10 text-burgundy' : 'bg-stone-100 text-stone-500'
                }`}
            >
              {tab.count}
            </span>
          </button>
        ))}
      </div>

      {/* Content */}
      {isLoading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-36 rounded-2xl border border-stone-200 skeleton-shimmer"
            />
          ))}
        </div>
      ) : isError ? (
        <div className="p-8 text-center bg-rose-50 border border-rose-200 rounded-2xl">
          <AlertCircle className="w-8 h-8 text-rose-500 mx-auto mb-2" />
          <h3 className="font-semibold text-rose-800">Failed to load your trips</h3>
          <p className="text-sm text-rose-600 mt-1">Please refresh the page or try again later.</p>
        </div>
      ) : displayedBookings.length === 0 ? (
        <div className="text-center py-16 bg-bg-soft border border-border-warm rounded-3xl p-8">
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-burgundy/10 flex items-center justify-center text-burgundy">
            <Compass className="w-8 h-8" />
          </div>
          <h3 className="text-xl font-display font-semibold text-charcoal">No trips found</h3>
          <p className="text-sm text-stone-500 max-w-md mx-auto mt-2">
            {activeTab === 'ALL'
              ? 'You have not booked any stays yet. Discover unforgettable destinations and reserve your next getaway today.'
              : `You have no ${activeTab.toLowerCase()} trips right now.`}
          </p>
          <div className="mt-6">
            <Link
              href="/search"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-burgundy text-white font-medium text-sm shadow-[2px_2px_0_#E8A838] hover:shadow-[1px_1px_0_#E8A838] hover:translate-x-[2px] hover:translate-y-[2px] transition-all"
            >
              Start exploring
              <ChevronRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {displayedBookings.map((b) => {
            const canCancel = b.status === 'PENDING' || b.status === 'CONFIRMED';
            const isCancelling = cancellingId === b.id && cancelMutation.isPending;

            return (
              <div
                key={b.id}
                className="bg-white border border-stone-200 rounded-2xl p-5 hover:border-gold/60 transition-all hover:shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-5"
              >
                {/* Left side info */}
                <div className="flex-1">
                  <div className="flex items-center gap-3 flex-wrap mb-2">
                    {getStatusBadge(b.status)}
                    <span className="text-xs text-stone-400">Reservation #{b.id}</span>
                  </div>

                  <Link
                    href={`/accommodations/${b.accommodationId}`}
                    className="group inline-flex items-center gap-1.5 text-lg font-display font-bold text-charcoal hover:text-burgundy transition-colors"
                  >
                    {b.accommodationTitle}
                    <ChevronRight className="w-4 h-4 text-stone-400 group-hover:text-burgundy group-hover:translate-x-0.5 transition-all" />
                  </Link>

                  <div className="flex items-center gap-1.5 text-sm text-stone-500 mt-1">
                    <MapPin className="w-4 h-4 text-burgundy shrink-0" />
                    <span>{b.accommodationCity}</span>
                    <span className="text-stone-300">·</span>
                    <span>Host: {b.hostName}</span>
                  </div>

                  {/* Admin / Cancellation Cause Notice directly under Host Name */}
                  {b.status === 'CANCELLED' && (
                    <div className="mt-2.5 p-3 rounded-xl bg-rose-50/90 border border-rose-200 text-xs text-rose-950">
                      <div className="flex items-start gap-1.5">
                        <AlertTriangle size={14} className="shrink-0 text-rose-600 mt-0.5" />
                        <div>
                          <span className="font-bold text-rose-800">Cancellation Cause: </span>
                          <span className="font-semibold text-rose-950">
                            {b.cancellationReason || 'Listing was archived and unlisted by administration — safety & policy compliance'}
                          </span>
                        </div>
                      </div>
                      {b.refundAmount != null && Number(b.refundAmount) > 0 && (
                        <div className="mt-1.5 pl-5 text-[11px] font-semibold text-emerald-800 flex items-center gap-1">
                          <CheckCircle2 size={12} className="text-emerald-600 shrink-0" />
                          <span>Full refund of ${Number(b.refundAmount).toFixed(2)} was refunded to your payment method</span>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Apology 10% Coupon & Same-City/Date Suggested Alternatives */}
                  {b.status === 'CANCELLED' && b.compensationCoupon && (
                    <div className="mt-3 p-4 rounded-2xl bg-gradient-to-br from-[#FDF8EE] to-[#FAF3E3] border border-[#E8A838]/40 space-y-3">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 rounded-xl bg-[#6E1E2A] text-white flex items-center justify-center shrink-0">
                            <Ticket size={15} />
                          </div>
                          <div>
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-xs font-bold text-charcoal">
                                Sorry for the inconvenience — {b.compensationCoupon.discountPercent}% Off Your Next Stay
                              </span>
                              {b.compensationCoupon.status === 'ACTIVE' ? (
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                                  Active Coupon
                                </span>
                              ) : b.compensationCoupon.status === 'USED' ? (
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-stone-200 text-stone-700">
                                  Redeemed
                                </span>
                              ) : (
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-stone-200 text-stone-500">
                                  Expired
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-stone-600 mt-0.5">
                              One-time {b.compensationCoupon.discountPercent}% Stayz apology discount · Valid until{' '}
                              {new Date(b.compensationCoupon.expiresAt).toLocaleDateString()}
                            </p>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard?.writeText(b.compensationCoupon!.code);
                            toast.success(`Coupon ${b.compensationCoupon!.code} copied!`);
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-[#E8A838]/60 text-xs font-mono font-bold text-[#6E1E2A] hover:bg-[#FAF5EB] transition-colors cursor-pointer self-start sm:self-auto"
                          title="Copy coupon code"
                        >
                          <span>{b.compensationCoupon.code}</span>
                          <Copy size={12} className="text-stone-400" />
                        </button>
                      </div>

                      {b.compensationCoupon.status === 'ACTIVE' && (
                        <>
                          {b.suggestedAlternatives && b.suggestedAlternatives.length > 0 ? (
                            <div className="space-y-2 pt-2 border-t border-[#E8A838]/25">
                              <p className="text-[11px] font-bold uppercase tracking-wider text-[#6E1E2A] flex items-center gap-1.5">
                                <Sparkles size={12} className="text-[#E8A838]" />
                                <span>
                                  Available in {b.accommodationCity} for {b.checkInDate} → {b.checkOutDate} (with {b.compensationCoupon.discountPercent}% off)
                                </span>
                              </p>

                              <div className="grid grid-cols-1 gap-2">
                                {b.suggestedAlternatives.map((alt) => {
                                  const rebookParams = new URLSearchParams({
                                    checkIn: b.checkInDate,
                                    checkOut: b.checkOutDate,
                                    adults: String(b.adults ?? Math.max(1, b.numberOfGuests)),
                                    children: String(b.children ?? 0),
                                    infants: String(b.infants ?? 0),
                                    pets: String(b.pets ?? 0),
                                    coupon: b.compensationCoupon!.code,
                                  });
                                  return (
                                    <div
                                      key={alt.id}
                                      className="bg-white rounded-xl border border-stone-200 p-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:border-[#6E1E2A]/40 transition-colors"
                                    >
                                      <div className="flex items-center gap-3 min-w-0">
                                        {alt.primaryPhotoUrl ? (
                                          <img
                                            src={alt.primaryPhotoUrl}
                                            alt={alt.title}
                                            className="w-14 h-14 rounded-lg object-cover shrink-0 border border-stone-100"
                                          />
                                        ) : (
                                          <div className="w-14 h-14 rounded-lg bg-stone-100 shrink-0" />
                                        )}
                                        <div className="min-w-0">
                                          <p className="text-xs font-bold text-charcoal truncate">
                                            {alt.title}
                                          </p>
                                          <div className="flex items-center gap-2 text-[11px] text-stone-500 mt-0.5 flex-wrap">
                                            <span>{alt.city}</span>
                                            {alt.averageRating != null && (
                                              <span className="inline-flex items-center gap-0.5 font-semibold text-charcoal">
                                                <Star size={11} className="fill-[#E8A838] text-[#E8A838]" />
                                                {alt.averageRating}
                                              </span>
                                            )}
                                            {alt.instantBook && (
                                              <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-[#6E1E2A] bg-[#6E1E2A]/10 px-1.5 py-0.5 rounded">
                                                <Zap size={10} /> Instant
                                              </span>
                                            )}
                                          </div>
                                        </div>
                                      </div>

                                      <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                                        <div className="text-left sm:text-right">
                                          <span className="text-[11px] text-stone-400 line-through block">
                                            ${Number(alt.originalTotal).toFixed(2)}
                                          </span>
                                          <span className="text-sm font-display font-bold text-[#6E1E2A]">
                                            ${Number(alt.discountedTotal).toFixed(2)}
                                          </span>
                                        </div>
                                        <Link
                                          href={`/accommodations/${alt.id}?${rebookParams.toString()}`}
                                          className="px-3.5 py-2 rounded-xl text-xs font-bold text-white bg-[#6E1E2A] hover:bg-[#581822] shadow-[2px_2px_0_#E8A838] transition-all whitespace-nowrap"
                                        >
                                          Book with {b.compensationCoupon!.discountPercent}% Off
                                        </Link>
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          ) : (
                            <div className="pt-2 border-t border-[#E8A838]/25 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                              <p className="text-xs text-stone-700 leading-relaxed">
                                No exact stays matched <strong>{b.accommodationCity}</strong> for{' '}
                                <strong>{b.checkInDate} → {b.checkOutDate}</strong>. Use your{' '}
                                <strong>{b.compensationCoupon.discountPercent}% apology coupon</strong> on any other dates or destination!
                              </p>
                              <div className="flex items-center gap-2 shrink-0">
                                <Link
                                  href={`/search?city=${encodeURIComponent(b.accommodationCity)}&coupon=${encodeURIComponent(b.compensationCoupon.code)}`}
                                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold text-white bg-[#6E1E2A] hover:bg-[#581822] shadow-[2px_2px_0_#E8A838] transition-all whitespace-nowrap"
                                >
                                  <Search size={12} />
                                  <span>Search {b.accommodationCity} (-{b.compensationCoupon.discountPercent}%)</span>
                                </Link>
                                <Link
                                  href={`/search?coupon=${encodeURIComponent(b.compensationCoupon.code)}`}
                                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-charcoal bg-white border border-stone-200 hover:bg-stone-50 transition-colors whitespace-nowrap"
                                >
                                  All Stays
                                </Link>
                              </div>
                            </div>
                          )}
                        </>
                      )}
                    </div>
                  )}

                  {/* Trip details */}
                  <div className="flex flex-wrap items-center gap-y-2 gap-x-6 text-xs text-stone-600 mt-4 pt-3 border-t border-stone-100">
                    <div className="flex items-center gap-1.5">
                      <Calendar className="w-4 h-4 text-stone-400" />
                      <span className="font-medium text-charcoal">
                        {b.checkInDate} → {b.checkOutDate}
                      </span>
                      <span className="text-stone-400">({b.nights} night{b.nights !== 1 ? 's' : ''})</span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <Users className="w-4 h-4 text-stone-400" />
                      <span>{formatGuestBreakdown(b)}</span>
                    </div>
                  </div>
                </div>

                {/* Right side pricing & actions */}
                <div className="flex flex-row md:flex-col items-center md:items-end justify-between gap-4 pt-4 md:pt-0 border-t md:border-t-0 border-stone-100">
                  <div className="text-left md:text-right">
                    <span className="text-xs text-stone-400 block">Total Price</span>
                    <span className="text-xl font-display font-bold text-burgundy">
                      ${Number(b.totalPrice || 0).toFixed(2)}
                    </span>
                    <span className="text-[11px] text-stone-400 block">
                      ${Number(b.pricePerNight || 0).toFixed(2)}/night
                      {b.nonRefundable ? ' · Non-refundable (-10%)' : ''}
                    </span>
                    {b.discountAmount != null && Number(b.discountAmount) > 0 && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#6E1E2A] bg-[#FDF8EE] border border-[#E8A838]/50 px-2 py-0.5 rounded-full mt-1">
                        <Ticket size={11} />
                        <span>Apology Promo (-${Number(b.discountAmount).toFixed(2)})</span>
                      </span>
                    )}
                    {b.status === 'CANCELLED' && b.refundAmount != null && (
                      <span className="inline-block text-[11px] font-semibold text-stone-600 bg-stone-100 border border-stone-200 px-2 py-0.5 rounded-full mt-1">
                        Refund: ${Number(b.refundAmount).toFixed(2)}
                      </span>
                    )}
                    {b.paid ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200/60 px-2 py-0.5 rounded-full mt-1.5">
                        <CreditCard className="w-3 h-3 text-emerald-600" />
                        <span>Paid with Card</span>
                      </span>
                    ) : b.status === 'CONFIRMED' ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-800 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full mt-1.5">
                        <Clock className="w-3 h-3 text-amber-600" />
                        <span>Awaiting Payment</span>
                      </span>
                    ) : null}
                  </div>

                  <div className="flex items-center gap-2">
                    {b.paid && (
                      <button
                        type="button"
                        onClick={() => setSelectedInvoiceId(b.id)}
                        className="px-3.5 py-2 rounded-xl text-xs font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 transition-colors flex items-center gap-1.5 cursor-pointer"
                        title="View & Download Invoice"
                      >
                        <FileText size={13} className="text-emerald-600" />
                        <span>Invoice</span>
                      </button>
                    )}
                    {b.status === 'CONFIRMED' && !b.paid && (
                      <button
                        type="button"
                        onClick={() => setPaymentBooking(b)}
                        className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-[#6E1E2A] hover:bg-[#581822] shadow-[2px_2px_0_#E8A838] hover:translate-x-0.5 hover:translate-y-0.5 transition-all flex items-center gap-1.5 cursor-pointer"
                      >
                        <CreditCard size={13} />
                        <span>Pay Now (${Number(b.totalPrice || 0).toFixed(2)})</span>
                      </button>
                    )}
                    {canCancel && (
                      <button
                        onClick={() => handleCancelClick(b)}
                        disabled={isCancelling}
                        className="px-4 py-2 rounded-xl text-xs font-semibold text-rose-600 bg-rose-50 hover:bg-rose-100 border border-rose-200 transition-colors disabled:opacity-50 cursor-pointer"
                      >
                        {isCancelling ? 'Cancelling...' : 'Cancel Trip'}
                      </button>
                    )}

                    {(b.status === 'COMPLETED' || (b.status === 'CONFIRMED' && (b.checkOutDate || '') < today)) && (
                      <button
                        type="button"
                        onClick={() =>
                          setReviewBooking({
                            id: b.id,
                            title: b.accommodationTitle,
                          })
                        }
                        className="px-3.5 py-2 rounded-xl text-xs font-semibold text-[#6E1E2A] bg-[#6E1E2A]/10 hover:bg-[#6E1E2A]/20 transition-colors flex items-center gap-1.5 cursor-pointer"
                      >
                        <Star size={13} className="fill-[#E8A838] text-[#E8A838]" />
                        Write a Review
                      </button>
                    )}

                    <Link
                      href={`/accommodations/${b.accommodationId}`}
                      className="px-4 py-2 rounded-xl text-xs font-semibold text-charcoal bg-stone-100 hover:bg-stone-200 transition-colors"
                    >
                      View Stay
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Review Modal */}
      {reviewBooking && (
        <WriteAccommodationReviewModal
          bookingId={reviewBooking.id}
          accommodationTitle={reviewBooking.title}
          isOpen={true}
          onClose={() => setReviewBooking(null)}
        />
      )}

      {/* Payment Modal for Confirmed Bookings Awaiting Payment */}
      {paymentBooking && (
        <PaymentModal
          isOpen={true}
          onClose={() => setPaymentBooking(null)}
          bookingId={paymentBooking.id}
          accommodation={{
            id: paymentBooking.accommodationId,
            title: paymentBooking.accommodationTitle,
            city: paymentBooking.accommodationCity,
            pricePerNight: paymentBooking.pricePerNight,
            cancellationPolicy: paymentBooking.cancellationPolicy,
          }}
          checkInDate={paymentBooking.checkInDate}
          checkOutDate={paymentBooking.checkOutDate}
          numberOfGuests={paymentBooking.numberOfGuests}
          adults={paymentBooking.adults}
          children={paymentBooking.children}
          infants={paymentBooking.infants}
          pets={paymentBooking.pets}
          nonRefundable={paymentBooking.nonRefundable}
          nights={paymentBooking.nights}
        />
      )}

      {/* Official Invoice Modal */}
      {selectedInvoiceId && (
        <InvoiceModal
          isOpen={true}
          onClose={() => setSelectedInvoiceId(null)}
          bookingId={selectedInvoiceId}
        />
      )}

      {/* Cancel Confirmation Modal with Refund Preview */}
      {cancelTarget && (() => {
        const estimate = computeEstimatedRefund(cancelTarget);
        const policyMeta = CANCELLATION_POLICY_META[cancelTarget.cancellationPolicy || 'FLEXIBLE'];
        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 animate-in fade-in duration-200">
            <div
              className="absolute inset-0"
              onClick={() => !cancelMutation.isPending && setCancelTarget(null)}
            />
            <div
              className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl border border-stone-200 p-6 z-10 animate-in zoom-in-95 duration-200"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                disabled={cancelMutation.isPending}
                onClick={() => setCancelTarget(null)}
                className="absolute top-5 right-5 w-8 h-8 rounded-full flex items-center justify-center text-stone-400 hover:text-charcoal hover:bg-stone-100 transition-colors cursor-pointer"
              >
                <X size={18} />
              </button>

              <div className="flex items-start gap-3.5 mb-4">
                <div className="w-10 h-10 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
                  <AlertTriangle size={20} />
                </div>
                <div>
                  <h3 className="text-base font-display font-bold text-charcoal">
                    Cancel Reservation?
                  </h3>
                  <p className="text-xs text-stone-500 mt-0.5">
                    {cancelTarget.accommodationTitle} ({cancelTarget.checkInDate} → {cancelTarget.checkOutDate})
                  </p>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-stone-50 border border-stone-200 space-y-2 text-xs mb-5">
                <div className="flex justify-between text-stone-600">
                  <span>Policy</span>
                  <span className="font-semibold text-charcoal">
                    {cancelTarget.nonRefundable ? 'Non-refundable (-10%)' : policyMeta.label}
                  </span>
                </div>
                <div className="flex justify-between text-stone-600">
                  <span>Amount Paid</span>
                  <span className="font-semibold text-charcoal">
                    ${Number(cancelTarget.totalPrice || 0).toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between pt-2 border-t border-stone-200 text-sm">
                  <span className="font-bold text-charcoal">Estimated Refund</span>
                  <span className={`font-display font-black ${estimate.amount > 0 ? 'text-emerald-700' : 'text-rose-600'}`}>
                    ${estimate.amount.toFixed(2)} ({estimate.percent}%)
                  </span>
                </div>
                <p className="text-[11px] text-stone-500 pt-1">{estimate.reason}</p>
              </div>

              <div className="flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  disabled={cancelMutation.isPending}
                  onClick={() => setCancelTarget(null)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-stone-600 hover:bg-stone-100 transition-colors cursor-pointer"
                >
                  Keep Booking
                </button>
                <button
                  type="button"
                  disabled={cancelMutation.isPending}
                  onClick={confirmCancel}
                  className="px-5 py-2 rounded-xl text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 transition-colors cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
                >
                  {cancelMutation.isPending && <Loader2 size={13} className="animate-spin" />}
                  <span>Confirm Cancellation</span>
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
