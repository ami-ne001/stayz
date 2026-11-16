'use client';

import { useState, useMemo, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { bookingsApi } from '@/lib/api';
import { useAuth } from '@/hooks';
import { BookingResponse, BookingStatus } from '@/types';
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
} from 'lucide-react';
import { WriteAccommodationReviewModal } from '@/components/reviews/write-accommodation-review-modal';

type TabFilter = 'ALL' | 'UPCOMING' | 'COMPLETED' | 'CANCELLED';

export default function BookingsPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { isAuthenticated, isHydrated } = useAuth();
  const [activeTab, setActiveTab] = useState<TabFilter>('ALL');
  const [cancellingId, setCancellingId] = useState<number | null>(null);
  const [reviewBooking, setReviewBooking] = useState<{ id: number; title: string } | null>(null);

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
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-bookings'] });
      toast.success('Your booking has been cancelled.');
      setCancellingId(null);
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
    // ALL: show upcoming first, then others
    return [...categorized.upcoming, ...categorized.completed, ...categorized.cancelled];
  }, [activeTab, categorized]);

  const handleCancelClick = (id: number) => {
    if (window.confirm('Are you sure you want to cancel this booking? This action cannot be undone.')) {
      setCancellingId(id);
      cancelMutation.mutate(id);
    }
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
            className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-all whitespace-nowrap cursor-pointer ${
              activeTab === tab.id
                ? 'border-burgundy text-burgundy font-semibold'
                : 'border-transparent text-stone-500 hover:text-charcoal hover:border-stone-300'
            }`}
          >
            {tab.label}
            <span
              className={`text-xs px-2 py-0.5 rounded-full ${
                activeTab === tab.id ? 'bg-burgundy/10 text-burgundy' : 'bg-stone-100 text-stone-500'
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
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-burgundy text-white font-medium text-sm shadow-[3px_3px_0_#E8A838] hover:shadow-[1px_1px_0_#E8A838] hover:translate-x-[2px] hover:translate-y-[2px] transition-all"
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
                      <span>{b.numberOfGuests} guest{b.numberOfGuests !== 1 ? 's' : ''}</span>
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
                    </span>
                    {(b.status === 'CONFIRMED' || b.status === 'COMPLETED') && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200/60 px-2 py-0.5 rounded-full mt-1.5">
                        <CreditCard className="w-3 h-3 text-emerald-600" />
                        <span>Paid with Card</span>
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    {canCancel && (
                      <button
                        onClick={() => handleCancelClick(b.id)}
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
    </div>
  );
}
