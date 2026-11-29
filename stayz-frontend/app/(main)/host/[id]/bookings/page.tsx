'use client';

import { useState, useEffect, useMemo } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Link from 'next/link';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { bookingsApi, accommodationsApi } from '@/lib/api';
import { useAuth } from '@/hooks';
import { BookingResponse, BookingStatus, formatGuestBreakdown } from '@/types';
import { toast } from 'sonner';
import { getErrorMessage } from '@/lib/api/client';
import {
  ArrowLeft,
  Calendar,
  Users,
  Mail,
  User,
  CheckCircle2,
  XCircle,
  Clock,
  Loader2,
  AlertCircle,
  Inbox,
  Check,
  X,
  Star,
  Flag,
} from 'lucide-react';
import { WriteGuestReviewModal } from '@/components/reviews/write-guest-review-modal';
import { ReportModal } from '@/components/report/report-modal';

type FilterTab = 'PENDING' | 'CONFIRMED' | 'ALL';

export default function HostPropertyBookingsPage() {
  const router = useRouter();
  const params = useParams();
  const accommodationId = Number(params.id);

  const queryClient = useQueryClient();
  const { isHost, isHydrated } = useAuth();
  const [activeTab, setActiveTab] = useState<FilterTab>('PENDING');
  const [actionId, setActionId] = useState<number | null>(null);
  const [reviewGuestBooking, setReviewGuestBooking] = useState<{ id: number; guestName: string } | null>(null);
  const [reportingGuest, setReportingGuest] = useState<{ guestId: number; guestName: string } | null>(null);
  const today = useMemo(() => new Date().toISOString().split('T')[0], []);

  // Role guard: HOST only
  useEffect(() => {
    if (isHydrated && !isHost) {
      router.push('/');
    }
  }, [isHydrated, isHost, router]);

  // Fetch accommodation details for title
  const { data: accommodation } = useQuery({
    queryKey: ['accommodation', accommodationId],
    queryFn: () => accommodationsApi.getById(accommodationId),
    enabled: isHydrated && isHost && !!accommodationId,
  });

  // Fetch host bookings
  const {
    data: allHostBookings = [],
    isLoading,
    isError,
  } = useQuery({
    queryKey: ['host-bookings'],
    queryFn: bookingsApi.getHostBookings,
    enabled: isHydrated && isHost,
  });

  // Filter bookings for this accommodation
  const propertyBookings = useMemo(() => {
    return allHostBookings.filter((b) => b.accommodationId === accommodationId);
  }, [allHostBookings, accommodationId]);

  // Categorize
  const categorized = useMemo(() => {
    const pending = propertyBookings.filter((b) => b.status === 'PENDING');
    const confirmed = propertyBookings.filter((b) => b.status === 'CONFIRMED');
    return { pending, confirmed, all: propertyBookings };
  }, [propertyBookings]);

  const displayed = useMemo(() => {
    if (activeTab === 'PENDING') return categorized.pending;
    if (activeTab === 'CONFIRMED') return categorized.confirmed;
    return categorized.all;
  }, [activeTab, categorized]);

  // Confirm booking mutation
  const confirmMutation = useMutation({
    mutationFn: (id: number) => bookingsApi.confirm(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['host-bookings'] });
      toast.success('Reservation confirmed!');
      setActionId(null);
    },
    onError: (err) => {
      toast.error(getErrorMessage(err) || 'Failed to confirm reservation.');
      setActionId(null);
    },
  });

  // Reject booking mutation
  const rejectMutation = useMutation({
    mutationFn: (id: number) => bookingsApi.reject(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['host-bookings'] });
      toast.success('Reservation request declined.');
      setActionId(null);
    },
    onError: (err) => {
      toast.error(getErrorMessage(err) || 'Failed to decline reservation.');
      setActionId(null);
    },
  });

  const handleConfirm = (id: number) => {
    setActionId(id);
    confirmMutation.mutate(id);
  };

  const handleReject = (id: number) => {
    if (window.confirm('Are you sure you want to decline this reservation request?')) {
      setActionId(id);
      rejectMutation.mutate(id);
    }
  };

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
            Action Required
          </span>
        );
      case 'REJECTED':
      case 'CANCELLED':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200">
            <XCircle className="w-3.5 h-3.5" />
            {status === 'REJECTED' ? 'Declined' : 'Cancelled'}
          </span>
        );
      case 'COMPLETED':
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-stone-100 text-stone-600 border border-stone-200">
            {status}
          </span>
        );
    }
  };

  if (!isHydrated || (!isHost && isHydrated)) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-burgundy" />
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      {/* Top back navigation */}
      <div className="mb-6">
        <Link
          href="/host/dashboard"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-500 hover:text-charcoal transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Dashboard
        </Link>
      </div>

      {/* Header */}
      <div className="mb-6">
        <span className="text-xs font-semibold text-burgundy uppercase tracking-wider">
          Reservation Management
        </span>
        <h1 className="text-2xl sm:text-3xl font-display font-bold text-charcoal mt-1">
          {accommodation?.title || `Property #${accommodationId}`}
        </h1>
        <p className="text-xs text-stone-500 mt-1">
          Review guest inquiries, accept or decline bookings, and track your property payouts (after 10% Stayz fee)
        </p>
      </div>

      {/* Property Earnings Summary */}
      {!isLoading && propertyBookings.length > 0 && (() => {
        const earningBookings = propertyBookings.filter(
          (b) =>
            b.status === 'CONFIRMED' ||
            b.status === 'COMPLETED' ||
            (b.status === 'CANCELLED' && b.nonRefundable)
        );
        const totalEarned = earningBookings.reduce(
          (sum, b) => sum + Number(b.hostPayout ?? b.totalPrice * 0.9),
          0
        );
        const totalFees = earningBookings.reduce(
          (sum, b) => sum + Number(b.platformFee ?? b.totalPrice * 0.1),
          0
        );
        const totalNights = earningBookings.reduce((sum, b) => sum + (b.nights || 0), 0);

        return (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
            <div className="bg-white border border-emerald-200 rounded-2xl p-4 shadow-xs">
              <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 block">
                Your Property Earnings
              </span>
              <span className="text-2xl font-display font-black text-emerald-700 mt-1 block">
                ${totalEarned.toFixed(2)}
              </span>
              <span className="text-[11px] text-stone-400">Net payout across {earningBookings.length} booking(s)</span>
            </div>
            <div className="bg-white border border-stone-200 rounded-2xl p-4 shadow-xs">
              <span className="text-[11px] font-bold uppercase tracking-wider text-stone-400 block">
                Stayz Platform Fee (10%)
              </span>
              <span className="text-2xl font-display font-black text-charcoal mt-1 block">
                ${totalFees.toFixed(2)}
              </span>
              <span className="text-[11px] text-stone-400">Service &amp; protection fee</span>
            </div>
            <div className="bg-white border border-stone-200 rounded-2xl p-4 shadow-xs">
              <span className="text-[11px] font-bold uppercase tracking-wider text-stone-400 block">
                Booked Nights
              </span>
              <span className="text-2xl font-display font-black text-charcoal mt-1 block">
                {totalNights}
              </span>
              <span className="text-[11px] text-stone-400">Confirmed &amp; completed nights</span>
            </div>
          </div>
        );
      })()}

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 border-b border-stone-200 mb-8 overflow-x-auto pb-1">
        {(
          [
            { id: 'PENDING', label: 'Pending Requests', count: categorized.pending.length },
            { id: 'CONFIRMED', label: 'Confirmed', count: categorized.confirmed.length },
            { id: 'ALL', label: 'All Bookings', count: categorized.all.length },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-all whitespace-nowrap cursor-pointer ${
              activeTab === tab.id
                ? 'border-burgundy text-burgundy font-semibold'
                : 'border-transparent text-stone-500 hover:text-charcoal hover:border-stone-300'
            }`}
          >
            {tab.label}
            <span
              className={`text-xs px-2 py-0.5 rounded-full ${
                activeTab === tab.id
                  ? 'bg-burgundy/10 text-burgundy'
                  : 'bg-stone-100 text-stone-500'
              }`}
            >
              {tab.count}
            </span>
          </button>
        ))}
      </div>

      {/* Booking List */}
      {isLoading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-36 rounded-2xl border border-stone-200 skeleton-shimmer" />
          ))}
        </div>
      ) : isError ? (
        <div className="p-8 text-center bg-rose-50 border border-rose-200 rounded-2xl">
          <AlertCircle className="w-8 h-8 text-rose-500 mx-auto mb-2" />
          <h3 className="font-semibold text-rose-800">Failed to load booking requests</h3>
          <p className="text-sm text-rose-600 mt-1">Please try refreshing.</p>
        </div>
      ) : displayed.length === 0 ? (
        <div className="text-center py-16 bg-bg-soft border border-border-warm rounded-3xl p-8">
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-burgundy/10 flex items-center justify-center text-burgundy">
            <Inbox className="w-8 h-8" />
          </div>
          <h3 className="text-xl font-display font-semibold text-charcoal">No reservations</h3>
          <p className="text-sm text-stone-500 max-w-md mx-auto mt-2">
            {activeTab === 'PENDING'
              ? 'There are currently no pending reservation requests awaiting your review.'
              : `No ${activeTab.toLowerCase()} bookings recorded for this property.`}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {displayed.map((b: BookingResponse) => {
            const isPending = b.status === 'PENDING';
            const isActing = actionId === b.id && (confirmMutation.isPending || rejectMutation.isPending);

            return (
              <div
                key={b.id}
                className="bg-white border border-stone-200 rounded-2xl p-5 sm:p-6 shadow-xs hover:border-gold/50 transition-all"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  {/* Guest Info */}
                  <div>
                    <div className="flex items-center gap-2.5 mb-2 flex-wrap">
                      {getStatusBadge(b.status)}
                      <span className="text-xs text-stone-400">Request #{b.id}</span>
                      {b.nonRefundable && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                          Non-refundable (-10%)
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2 mt-2">
                      <div className="w-8 h-8 rounded-full bg-stone-100 flex items-center justify-center text-stone-600 text-xs font-bold">
                        <User className="w-4 h-4" />
                      </div>
                      <div className="flex items-center gap-3">
                        <div>
                          {b.guestId ? (
                            <Link
                              href={`/users/${b.guestId}?role=guest`}
                              className="font-display font-bold text-base text-charcoal hover:text-burgundy hover:underline transition-colors block"
                              title={`View ${b.guestName}'s traveler profile`}
                            >
                              {b.guestName}
                            </Link>
                          ) : (
                            <span className="font-display font-bold text-base text-charcoal block">
                              {b.guestName}
                            </span>
                          )}
                          <span className="text-xs text-stone-400 flex items-center gap-1">
                            <Mail className="w-3 h-3" />
                            {b.guestEmail}
                          </span>
                        </div>
                        {b.guestId && (
                          <button
                            type="button"
                            onClick={() => setReportingGuest({ guestId: b.guestId, guestName: b.guestName })}
                            className="p-1.5 rounded-lg text-stone-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                            title={`Report ${b.guestName} for misconduct or rule violations`}
                          >
                            <Flag size={14} />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Pricing */}
                  <div className="text-left sm:text-right">
                    <span className="text-xs text-stone-400 block">Your Payout (90%)</span>
                    <span className="text-2xl font-display font-bold text-emerald-700">
                      ${Number(b.hostPayout ?? b.totalPrice * 0.9).toFixed(2)}
                    </span>
                    <span className="text-[11px] text-stone-400 block">
                      Guest paid ${b.totalPrice.toFixed(2)} · Stayz fee ${Number(b.platformFee ?? b.totalPrice * 0.1).toFixed(2)}
                    </span>
                    {b.status === 'CANCELLED' && b.refundAmount != null && (
                      <span className="text-[11px] font-medium text-rose-600 block mt-0.5">
                        Refunded to guest: ${Number(b.refundAmount).toFixed(2)}
                      </span>
                    )}
                  </div>
                </div>

                {/* Stay Metadata */}
                <div className="flex flex-wrap items-center gap-y-2 gap-x-6 text-xs text-stone-600 mt-5 pt-4 border-t border-stone-100">
                  <div className="flex items-center gap-1.5">
                    <Calendar className="w-4 h-4 text-stone-400" />
                    <span className="font-semibold text-charcoal">
                      {b.checkInDate} → {b.checkOutDate}
                    </span>
                    <span className="text-stone-400">({b.nights} nights)</span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <Users className="w-4 h-4 text-stone-400" />
                    <span>{formatGuestBreakdown(b)}</span>
                  </div>

                  <span className="text-stone-300">·</span>
                  <span className="text-[11px] text-stone-400">
                    Booked on {new Date(b.creationDate).toLocaleDateString()}
                  </span>
                </div>

                {/* Host Action Buttons for PENDING */}
                {isPending && (
                  <div className="mt-5 pt-4 border-t border-stone-100 flex items-center justify-end gap-3">
                    <button
                      type="button"
                      onClick={() => handleReject(b.id)}
                      disabled={isActing}
                      className="px-4 py-2.5 rounded-xl border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                      <X className="w-4 h-4" />
                      Decline
                    </button>

                    <button
                      type="button"
                      onClick={() => handleConfirm(b.id)}
                      disabled={isActing}
                      className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-50 shadow-sm"
                    >
                      {isActing ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Check className="w-4 h-4" />
                      )}
                      Confirm Reservation
                    </button>
                  </div>
                )}

                {/* Host Action Buttons for COMPLETED / Past */}
                {(b.status === 'COMPLETED' || (b.status === 'CONFIRMED' && (b.checkOutDate || '') < today)) && (
                  <div className="mt-5 pt-4 border-t border-stone-100 flex items-center justify-end gap-3">
                    <button
                      type="button"
                      onClick={() => setReviewGuestBooking({ id: b.id, guestName: b.guestName })}
                      className="px-4 py-2 rounded-xl text-xs font-semibold text-[#6E1E2A] bg-[#6E1E2A]/10 hover:bg-[#6E1E2A]/20 transition-colors flex items-center gap-1.5 cursor-pointer"
                    >
                      <Star size={13} className="fill-[#E8A838] text-[#E8A838]" />
                      Review Guest
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Guest Review Modal */}
      {reviewGuestBooking && (
        <WriteGuestReviewModal
          bookingId={reviewGuestBooking.id}
          guestName={reviewGuestBooking.guestName}
          isOpen={true}
          onClose={() => setReviewGuestBooking(null)}
        />
      )}

      {/* Report Guest Profile Modal */}
      {reportingGuest && (
        <ReportModal
          isOpen={true}
          onClose={() => setReportingGuest(null)}
          targetType="USER_PROFILE"
          targetId={reportingGuest.guestId}
          targetTitle={`Guest: ${reportingGuest.guestName}`}
          userRole="GUEST"
        />
      )}
    </div>
  );
}
