'use client';

import { useState, use, useRef, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Star, MapPin, Users, BedDouble, Bath, Zap, PawPrint, DoorOpen, Clock, CigaretteOff, PartyPopper, ChevronLeft, ChevronRight, ChevronDown, Plus, Minus, Loader2, Heart, Calendar as CalendarIcon, Flag, User, Globe, Briefcase, ShieldCheck, Ticket
} from 'lucide-react';
import { toast } from 'sonner';
import { accommodationsApi, bookingsApi, couponsApi } from '@/lib/api';
import { useAuth } from '@/hooks';
import { useWishlist } from '@/components/wishlist/wishlist-context';
import { getErrorMessage } from '@/lib/api/client';
import { DateRangeCalendar } from '@/components/accommodation/date-range-calendar';
import { ReviewsSection } from '@/components/property/reviews-section';
import { ReportModal } from '@/components/report/report-modal';
import { PaymentModal } from '@/components/booking/payment-modal';
import type { AccommodationCalendarResponse, CancellationPolicy } from '@/types';
import { formatGuestSummary, SPACE_TYPE_LABELS, CANCELLATION_POLICY_META } from '@/types';
import { PropertyMap } from '@/components/map/property-map';
import { AmenityIcon } from '@/components/ui/amenity-icon';

const FALLBACK_IMG =
  'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?w=1200&h=800&fit=crop&auto=format';

// ── Date helpers ──────────────────────────────────────────────────────────────
function nightsBetween(a: string, b: string) {
  if (!a || !b) return 0;
  const [y1, m1, d1] = a.split('-').map(Number);
  const [y2, m2, d2] = b.split('-').map(Number);
  const ms = new Date(y2, m2 - 1, d2).getTime() - new Date(y1, m1 - 1, d1).getTime();
  return Math.max(0, Math.round(ms / 86400000));
}

function formatDisplayDate(dateStr: string): string {
  if (!dateStr) return '';
  const [y, m, d] = dateStr.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

// ── Photo gallery ─────────────────────────────────────────────────────────────
function Gallery({ photos, idx, onChangeIdx }: { photos: string[]; idx: number; onChangeIdx: (i: number) => void }) {
  const src = photos.length > 0 ? photos[idx] : FALLBACK_IMG;

  return (
    <div className="relative bg-[#EDE9E4] rounded-xl overflow-hidden aspect-[16/9] mb-2">
      <img
        src={src}
        alt="Property photo"
        className="w-full h-full object-cover"
      />
      {/* Nav arrows */}
      {photos.length > 1 && (
        <>
          <button
            onClick={() => onChangeIdx((idx - 1 + photos.length) % photos.length)}
            className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/90 flex items-center justify-center shadow hover:scale-105 transition-transform"
          >
            <ChevronLeft size={18} />
          </button>
          <button
            onClick={() => onChangeIdx((idx + 1) % photos.length)}
            className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/90 flex items-center justify-center shadow hover:scale-105 transition-transform"
          >
            <ChevronRight size={18} />
          </button>
          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-1.5">
            {photos.map((_, i) => (
              <button
                key={i}
                onClick={() => onChangeIdx(i)}
                className={`w-1.5 h-1.5 rounded-full transition-all ${i === idx ? 'bg-white scale-125' : 'bg-white/50'
                  }`}
              />
            ))}
          </div>
        </>
      )}
      {/* Photo counter */}
      {photos.length > 1 && (
        <div className="absolute top-3 right-3 bg-black/50 text-white text-[11px] px-2 py-0.5 rounded-md">
          {idx + 1} / {photos.length}
        </div>
      )}
    </div>
  );
}

// ── Thumbnail strip ───────────────────────────────────────────────────────────
function Thumbnails({ photos, active, onSelect }: { photos: string[]; active: number; onSelect: (i: number) => void }) {
  if (photos.length <= 1) return null;
  return (
    <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none mb-6">
      {photos.slice(0, 6).map((url, i) => (
        <button
          key={i}
          onClick={() => onSelect(i)}
          className={`flex-shrink-0 w-20 h-14 rounded-lg overflow-hidden border-2 transition-all ${i === active ? 'border-[#6E1E2A]' : 'border-transparent opacity-70 hover:opacity-100'
            }`}
        >
          <img src={url} alt="" className="w-full h-full object-cover" />
        </button>
      ))}
    </div>
  );
}

// ── Booking sidebar ───────────────────────────────────────────────────────────
function BookingPanel({
  accommodation,
  checkIn,
  checkOut,
  setCheckIn,
  setCheckOut,
  calendarData,
  initialGuests,
  initialAdults,
  initialChildren,
  initialInfants,
  initialPets,
  initialCoupon,
}: {
  accommodation: {
    id: number;
    title?: string;
    city?: string;
    country?: string;
    pricePerNight: number;
    minNights: number;
    maxNights: number;
    maxCapacity: number;
    instantBook: boolean;
    petsAllowed?: boolean;
    cancellationPolicy?: CancellationPolicy;
    nonRefundableOptionEnabled?: boolean;
    photoUrls?: string[];
    hostId?: number;
  };
  checkIn: string;
  checkOut: string;
  setCheckIn: (d: string) => void;
  setCheckOut: (d: string) => void;
  calendarData?: AccommodationCalendarResponse | null;
  initialGuests?: number;
  initialAdults?: number;
  initialChildren?: number;
  initialInfants?: number;
  initialPets?: number;
  initialCoupon?: string;
}) {
  const { user, isAuthenticated } = useAuth();
  const router = useRouter();
  const queryClient = useQueryClient();

  const resolvedInitialAdults = Math.min(
    accommodation.maxCapacity,
    Math.max(1, initialAdults || (initialGuests && initialGuests > 1 ? initialGuests : 1))
  );
  const resolvedInitialChildren = Math.min(
    Math.max(0, accommodation.maxCapacity - resolvedInitialAdults),
    Math.max(0, initialChildren || 0)
  );
  const resolvedInitialInfants = Math.min(5, Math.max(0, initialInfants || 0));
  const resolvedInitialPets = accommodation.petsAllowed
    ? Math.min(5, Math.max(0, initialPets || 0))
    : 0;

  const [isCalendarOpen, setIsCalendarOpen] = useState(false);
  const [isGuestsOpen, setIsGuestsOpen] = useState(false);
  const [adults, setAdults] = useState(resolvedInitialAdults);
  const [children, setChildren] = useState(resolvedInitialChildren);
  const [infants, setInfants] = useState(resolvedInitialInfants);
  const [pets, setPets] = useState(resolvedInitialPets);
  const [nonRefundable, setNonRefundable] = useState(false);
  const [selectedCouponCode, setSelectedCouponCode] = useState<string>(initialCoupon || '');
  const [isPaymentOpen, setIsPaymentOpen] = useState(false);
  const popoverRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const guestsPopoverRef = useRef<HTMLDivElement>(null);
  const guestsTriggerRef = useRef<HTMLButtonElement>(null);

  const countedGuests = adults + children;
  const isOwnListing = Boolean(user?.id && accommodation.hostId && user.id === accommodation.hostId);

  const { data: activeCoupons = [] } = useQuery({
    queryKey: ['my-active-coupons'],
    queryFn: couponsApi.getMyActive,
    enabled: isAuthenticated && !isOwnListing,
  });

  const appliedCoupon = activeCoupons.find(
    (c) => c.code.toUpperCase() === selectedCouponCode.toUpperCase()
  );

  // Close guests popover on outside click or Escape
  useEffect(() => {
    if (!isGuestsOpen) return;

    function handleClickOutside(event: MouseEvent) {
      const target = event.target as Node;
      if (
        guestsPopoverRef.current &&
        !guestsPopoverRef.current.contains(target) &&
        guestsTriggerRef.current &&
        !guestsTriggerRef.current.contains(target)
      ) {
        setIsGuestsOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setIsGuestsOpen(false);
    }

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isGuestsOpen]);

  // Close calendar popover on outside click or Escape
  useEffect(() => {
    if (!isCalendarOpen) return;

    function handleClickOutside(event: MouseEvent) {
      const target = event.target as Node;
      if (
        popoverRef.current &&
        !popoverRef.current.contains(target) &&
        triggerRef.current &&
        !triggerRef.current.contains(target)
      ) {
        setIsCalendarOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setIsCalendarOpen(false);
      }
    }

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isCalendarOpen]);

  const nights = nightsBetween(checkIn, checkOut);
  const subtotal = nights * accommodation.pricePerNight;
  const discount = nonRefundable ? subtotal * 0.1 : 0;
  const afterNonRef = subtotal - discount;
  const couponDiscount = appliedCoupon
    ? Number((afterNonRef * (appliedCoupon.discountPercent / 100)).toFixed(2))
    : 0;
  const total = Math.max(0, afterNonRef - couponDiscount);

  const { mutate: book, isPending } = useMutation({
    mutationFn: () =>
      bookingsApi.create({
        accommodationId: accommodation.id,
        checkInDate: checkIn,
        checkOutDate: checkOut,
        numberOfGuests: countedGuests,
        adults,
        children,
        infants,
        pets,
        nonRefundable,
        couponCode: appliedCoupon?.code,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-bookings'] });
      queryClient.invalidateQueries({ queryKey: ['my-active-coupons'] });
      queryClient.invalidateQueries({ queryKey: ['accommodation-calendar', accommodation.id] });
      toast.success(
        accommodation.instantBook
          ? '🎉 Booking confirmed!'
          : '📋 Booking request sent — awaiting host approval.'
      );
      router.push('/bookings');
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const handleBook = () => {
    if (!isAuthenticated) {
      // Build a return URL that preserves booking progress
      const currentPath = `/accommodations/${accommodation.id}`;
      const bookingParams = new URLSearchParams();
      if (checkIn) bookingParams.set('checkIn', checkIn);
      if (checkOut) bookingParams.set('checkOut', checkOut);
      if (countedGuests > 1) bookingParams.set('guests', String(countedGuests));
      if (adults > 1) bookingParams.set('adults', String(adults));
      if (children > 0) bookingParams.set('children', String(children));
      if (infants > 0) bookingParams.set('infants', String(infants));
      if (pets > 0) bookingParams.set('pets', String(pets));
      if (selectedCouponCode) bookingParams.set('coupon', selectedCouponCode);
      const returnUrl = bookingParams.toString()
        ? `${currentPath}?${bookingParams.toString()}`
        : currentPath;
      router.push(`/login?redirect=${encodeURIComponent(returnUrl)}`);
      return;
    }
    if (!checkIn || !checkOut) {
      toast.error('Please select check-in and check-out dates.');
      return;
    }
    if (nights < accommodation.minNights) {
      toast.error(`Minimum stay is ${accommodation.minNights} night${accommodation.minNights !== 1 ? 's' : ''}.`);
      return;
    }
    if (nights > accommodation.maxNights) {
      toast.error(`Maximum stay is ${accommodation.maxNights} nights.`);
      return;
    }

    if (accommodation.instantBook) {
      setIsPaymentOpen(true);
    } else {
      book();
    }
  };

  return (
    <div
      className={`bg-white border border-[#E8E4DE] rounded-2xl shadow-sm p-6 sticky top-24 ${isCalendarOpen ? 'z-40' : 'z-30'
        }`}
      style={{ backgroundColor: '#ffffff' }}
    >
      {/* Price */}
      <div className="flex items-baseline gap-1 mb-5">
        <span className="text-[24px] font-black text-[#1E1E1E]" style={{ fontFamily: 'var(--font-display)' }}>
          ${Math.round(accommodation.pricePerNight)}
        </span>
        <span className="text-[13px] text-[#aaa]">/ night</span>
      </div>

      {/* ── Date Range Selector Button & Popover ── */}
      <div className="relative mb-3">
        <button
          ref={triggerRef}
          type="button"
          onClick={() => setIsCalendarOpen((prev) => !prev)}
          className="w-full grid grid-cols-2 border border-[#D5D0C9] rounded-xl overflow-hidden hover:border-[#1E1E1E] transition-colors text-left bg-white shadow-2xs group cursor-pointer"
        >
          <div className="p-2.5 border-r border-[#D5D0C9] group-hover:border-[#1E1E1E] transition-colors">
            <span className="text-[9px] font-extrabold uppercase tracking-[0.12em] text-[#777] block mb-0.5">
              Check-in
            </span>
            <span className={`text-[13px] font-bold block truncate ${checkIn ? 'text-[#1E1E1E]' : 'text-[#999]'}`}>
              {checkIn ? formatDisplayDate(checkIn) : 'Add date'}
            </span>
          </div>

          <div className="p-2.5 transition-colors">
            <span className="text-[9px] font-extrabold uppercase tracking-[0.12em] text-[#777] block mb-0.5">
              Checkout
            </span>
            <span className={`text-[13px] font-bold block truncate ${checkOut ? 'text-[#1E1E1E]' : 'text-[#999]'}`}>
              {checkOut ? formatDisplayDate(checkOut) : 'Add date'}
            </span>
          </div>
        </button>

        {/* Dropdown 2-Month Range Calendar Popover */}
        {isCalendarOpen && (
          <div
            ref={popoverRef}
            className="absolute right-0 top-full mt-2 z-50 w-[min(660px,calc(100vw-32px))] bg-white rounded-2xl shadow-[0_16px_48px_rgba(0,0,0,0.18)] border border-[#E0DBD4] p-5 sm:p-6"
            style={{ backgroundColor: '#ffffff' }}
          >
            <DateRangeCalendar
              calendarData={calendarData}
              checkIn={checkIn}
              checkOut={checkOut}
              onSelectRange={(inDate, outDate) => {
                setCheckIn(inDate);
                setCheckOut(outDate);
                if (inDate && outDate) {
                  setIsCalendarOpen(false);
                }
              }}
              minNights={accommodation.minNights}
              maxNights={accommodation.maxNights}
              cityName={accommodation.city}
              compact={false}
              onClose={() => setIsCalendarOpen(false)}
              onClear={() => {
                setCheckIn('');
                setCheckOut('');
              }}
            />
          </div>
        )}
      </div>

      {/* Guests */}
      <div className="relative mb-4">
        <button
          ref={guestsTriggerRef}
          type="button"
          onClick={() => setIsGuestsOpen((prev) => !prev)}
          className="w-full border border-[#D5D0C9] hover:border-[#1E1E1E] rounded-xl p-2.5 text-left flex items-center justify-between transition-colors bg-white cursor-pointer"
        >
          <div className="min-w-0">
            <span className="text-[9px] font-extrabold uppercase tracking-[0.12em] text-[#777] block mb-0.5">
              Guests
            </span>
            <span className="text-[13px] font-bold text-[#1E1E1E] block truncate">
              {formatGuestSummary({ adults, children, infants, pets })}
            </span>
          </div>
          <ChevronDown
            size={16}
            className={`text-[#666] transition-transform shrink-0 ${isGuestsOpen ? 'rotate-180' : ''}`}
          />
        </button>

        {isGuestsOpen && (
          <div
            ref={guestsPopoverRef}
            className="absolute left-0 right-0 top-full mt-2 z-50 bg-white rounded-2xl shadow-[0_12px_36px_rgba(0,0,0,0.16)] border border-[#E0DBD4] p-4 divide-y divide-[#F0EDE9]"
          >
            {/* Adults */}
            <div className="flex items-center justify-between py-2.5 first:pt-0.5">
              <div>
                <div className="text-[13px] font-bold text-[#1E1E1E]">Adults</div>
                <div className="text-[11px] text-[#888]">Ages 13+</div>
              </div>
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  disabled={adults <= 1}
                  onClick={() => setAdults((a) => Math.max(1, a - 1))}
                  className="w-7 h-7 rounded-full border border-[#D5D0C7] flex items-center justify-center text-[#555] hover:border-[#6E1E2A] hover:text-[#6E1E2A] disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
                >
                  <Minus size={13} strokeWidth={2.2} />
                </button>
                <span className="text-[13px] font-bold text-[#1E1E1E] w-5 text-center tabular-nums">{adults}</span>
                <button
                  type="button"
                  disabled={countedGuests >= accommodation.maxCapacity}
                  onClick={() => setAdults((a) => a + 1)}
                  className="w-7 h-7 rounded-full border border-[#D5D0C7] flex items-center justify-center text-[#555] hover:border-[#6E1E2A] hover:text-[#6E1E2A] disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
                >
                  <Plus size={13} strokeWidth={2.2} />
                </button>
              </div>
            </div>

            {/* Children */}
            <div className="flex items-center justify-between py-2.5">
              <div>
                <div className="text-[13px] font-bold text-[#1E1E1E]">Children</div>
                <div className="text-[11px] text-[#888]">Ages 2–12</div>
              </div>
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  disabled={children <= 0}
                  onClick={() => setChildren((c) => Math.max(0, c - 1))}
                  className="w-7 h-7 rounded-full border border-[#D5D0C7] flex items-center justify-center text-[#555] hover:border-[#6E1E2A] hover:text-[#6E1E2A] disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
                >
                  <Minus size={13} strokeWidth={2.2} />
                </button>
                <span className="text-[13px] font-bold text-[#1E1E1E] w-5 text-center tabular-nums">{children}</span>
                <button
                  type="button"
                  disabled={countedGuests >= accommodation.maxCapacity}
                  onClick={() => setChildren((c) => c + 1)}
                  className="w-7 h-7 rounded-full border border-[#D5D0C7] flex items-center justify-center text-[#555] hover:border-[#6E1E2A] hover:text-[#6E1E2A] disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
                >
                  <Plus size={13} strokeWidth={2.2} />
                </button>
              </div>
            </div>

            {/* Infants */}
            <div className="flex items-center justify-between py-2.5">
              <div>
                <div className="text-[13px] font-bold text-[#1E1E1E]">Infants</div>
                <div className="text-[11px] text-[#888]">Under 2</div>
              </div>
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  disabled={infants <= 0}
                  onClick={() => setInfants((i) => Math.max(0, i - 1))}
                  className="w-7 h-7 rounded-full border border-[#D5D0C7] flex items-center justify-center text-[#555] hover:border-[#6E1E2A] hover:text-[#6E1E2A] disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
                >
                  <Minus size={13} strokeWidth={2.2} />
                </button>
                <span className="text-[13px] font-bold text-[#1E1E1E] w-5 text-center tabular-nums">{infants}</span>
                <button
                  type="button"
                  disabled={infants >= 5}
                  onClick={() => setInfants((i) => Math.min(5, i + 1))}
                  className="w-7 h-7 rounded-full border border-[#D5D0C7] flex items-center justify-center text-[#555] hover:border-[#6E1E2A] hover:text-[#6E1E2A] disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
                >
                  <Plus size={13} strokeWidth={2.2} />
                </button>
              </div>
            </div>

            {/* Pets */}
            <div className="flex items-center justify-between py-2.5">
              <div>
                <div className="text-[13px] font-bold text-[#1E1E1E]">Pets</div>
                <div className={`text-[11px] ${accommodation.petsAllowed ? 'text-[#888]' : 'text-rose-500 font-medium'}`}>
                  {accommodation.petsAllowed ? 'Service or pet animals' : 'Not allowed at this stay'}
                </div>
              </div>
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  disabled={pets <= 0}
                  onClick={() => setPets((p) => Math.max(0, p - 1))}
                  className="w-7 h-7 rounded-full border border-[#D5D0C7] flex items-center justify-center text-[#555] hover:border-[#6E1E2A] hover:text-[#6E1E2A] disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
                >
                  <Minus size={13} strokeWidth={2.2} />
                </button>
                <span className="text-[13px] font-bold text-[#1E1E1E] w-5 text-center tabular-nums">{pets}</span>
                <button
                  type="button"
                  disabled={!accommodation.petsAllowed || pets >= 5}
                  onClick={() => setPets((p) => Math.min(5, p + 1))}
                  className="w-7 h-7 rounded-full border border-[#D5D0C7] flex items-center justify-center text-[#555] hover:border-[#6E1E2A] hover:text-[#6E1E2A] disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
                >
                  <Plus size={13} strokeWidth={2.2} />
                </button>
              </div>
            </div>

            <div className="pt-2.5 flex items-center justify-between text-[11px] text-[#888]">
              <span>Max {accommodation.maxCapacity} guests (infants excluded)</span>
              <button
                type="button"
                onClick={() => setIsGuestsOpen(false)}
                className="font-bold text-[#6E1E2A] hover:underline cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Cancellation / Rate Option (when host enables Non-Refundable 10% off) */}
      {accommodation.nonRefundableOptionEnabled && (
        <div className="mb-4 space-y-2">
          <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#777] block">
            Choose rate option
          </span>
          <button
            type="button"
            onClick={() => setNonRefundable(false)}
            className={`w-full p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
              !nonRefundable
                ? 'border-[#6E1E2A] bg-[#6E1E2A]/5'
                : 'border-[#E0DBD4] hover:border-[#bbb]'
            }`}
          >
            <div className="flex items-center justify-between text-[12px] font-bold text-[#1E1E1E]">
              <span>Standard · Refundable</span>
              <span>${Math.round(accommodation.pricePerNight)}/night</span>
            </div>
            <p className="text-[11px] text-[#777] mt-0.5">
              {CANCELLATION_POLICY_META[accommodation.cancellationPolicy || 'FLEXIBLE'].shortDesc}
            </p>
          </button>

          <button
            type="button"
            onClick={() => setNonRefundable(true)}
            className={`w-full p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
              nonRefundable
                ? 'border-[#6E1E2A] bg-[#6E1E2A]/5'
                : 'border-[#E0DBD4] hover:border-[#bbb]'
            }`}
          >
            <div className="flex items-center justify-between text-[12px] font-bold text-[#1E1E1E]">
              <span className="flex items-center gap-1.5">
                Non-refundable
                <span className="px-1.5 py-0.5 rounded bg-[#F2ECE4] text-[#6E1E2A] text-[10px] font-bold">
                  -10%
                </span>
              </span>
              <span className="text-[#1E1E1E]">
                ${Math.round(accommodation.pricePerNight * 0.9)}/night
              </span>
            </div>
            <p className="text-[11px] text-[#777] mt-0.5">
              Save 10% — no refund if you cancel
            </p>
          </button>
        </div>
      )}

      {/* Active Apology Coupon selector */}
      {isAuthenticated && activeCoupons.length > 0 && (
        <div className="mb-4 p-3 rounded-xl bg-gradient-to-br from-[#FDF8EE] to-[#FAF3E3] border border-[#E8A838]/50 space-y-2">
          <div className="flex items-center justify-between text-[12px] font-bold text-[#1E1E1E]">
            <span className="flex items-center gap-1.5 text-[#6E1E2A]">
              <Ticket size={14} />
              <span>10% Apology Coupon Available</span>
            </span>
          </div>
          <div className="space-y-1.5">
            {activeCoupons.map((c) => {
              const isSelected = appliedCoupon?.code === c.code;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setSelectedCouponCode(isSelected ? '' : c.code)}
                  className={`w-full flex items-center justify-between px-2.5 py-2 rounded-lg border text-left text-[11px] transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-[#6E1E2A] text-white border-[#6E1E2A]'
                      : 'bg-white text-charcoal border-stone-200 hover:border-[#6E1E2A]/40'
                  }`}
                >
                  <span className="font-mono font-bold">{c.code}</span>
                  <span className={`font-semibold ${isSelected ? 'text-[#E8A838]' : 'text-emerald-700'}`}>
                    {isSelected ? 'Applied (-10%)' : 'Click to apply (-10%)'}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Price breakdown */}
      {nights > 0 && (
        <div className="border-t border-[#F0EDE9] pt-4 mb-4 space-y-2 text-[13px]">
          <div className="flex justify-between">
            <span className="text-[#777]">${Math.round(accommodation.pricePerNight)} × {nights} night{nights !== 1 ? 's' : ''}</span>
            <span className="font-semibold">${subtotal.toFixed(2)}</span>
          </div>
          {nonRefundable && (
            <div className="flex justify-between text-[#555]">
              <span>Non-refundable discount (10%)</span>
              <span className="font-semibold text-[#6E1E2A]">−${discount.toFixed(2)}</span>
            </div>
          )}
          {appliedCoupon && couponDiscount > 0 && (
            <div className="flex justify-between text-emerald-800 bg-emerald-50/70 px-2 py-1 rounded-lg">
              <span className="font-semibold">Apology Promo ({appliedCoupon.code})</span>
              <span className="font-bold">−${couponDiscount.toFixed(2)}</span>
            </div>
          )}
          <div className="flex justify-between font-bold text-[14px] pt-1 border-t border-[#F0EDE9]">
            <span>Total</span>
            <span>${total.toFixed(2)}</span>
          </div>
        </div>
      )}

      {/* CTA */}
      <button
        onClick={handleBook}
        disabled={isPending}
        className="w-full py-3 bg-[#6E1E2A] text-white text-[14px] font-bold rounded-lg shadow-[2px_2px_0_#E8A838] hover:shadow-[1px_1px_0_#E8A838] hover:translate-x-[2px] hover:translate-y-[2px] disabled:opacity-60 disabled:cursor-not-allowed disabled:shadow-none transition-all flex items-center justify-center gap-2"
      >
        {isPending && <Loader2 size={15} className="animate-spin" />}
        {accommodation.instantBook ? 'Pay & Reserve' : 'Request to Book'}
      </button>

      {!accommodation.instantBook && (
        <p className="text-center text-[11px] text-[#777] mt-2">
          You won&apos;t be charged until the host accepts your reservation.
        </p>
      )}

      {!isAuthenticated && (
        <p className="text-center text-[11px] text-[#999] mt-2">
          You&apos;ll be asked to sign in
        </p>
      )}

      {isPaymentOpen && (
        <PaymentModal
          isOpen={isPaymentOpen}
          onClose={() => setIsPaymentOpen(false)}
          accommodation={accommodation}
          checkInDate={checkIn}
          checkOutDate={checkOut}
          numberOfGuests={countedGuests}
          adults={adults}
          children={children}
          infants={infants}
          pets={pets}
          nonRefundable={nonRefundable}
          couponCode={appliedCoupon?.code}
          nights={nights}
        />
      )}
    </div>
  );
}

// ── Page ──────────────────────────────────────────────────────────────────────
export default function AccommodationDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const searchParams = useSearchParams();
  const [galleryIdx, setGalleryIdx] = useState(0);
  const [checkIn, setCheckIn] = useState(searchParams.get('checkIn') || '');
  const [checkOut, setCheckOut] = useState(searchParams.get('checkOut') || '');
  const [isReportOpen, setIsReportOpen] = useState(false);
  const [isReportHostOpen, setIsReportHostOpen] = useState(false);
  const { isSaved, openWishlistModal } = useWishlist();
  const { user, isAuthenticated } = useAuth();

  const { data: acc, isLoading, error } = useQuery({
    queryKey: ['accommodation', id],
    queryFn: () => accommodationsApi.getById(Number(id)),
  });

  // Fetch calendar/availability data to disable blocked/reserved dates
  const { data: calendarData } = useQuery({
    queryKey: ['accommodation-calendar', id],
    queryFn: () => accommodationsApi.getCalendar(Number(id)),
    enabled: !!id,
    staleTime: 2 * 60 * 1000,
  });

  if (isLoading) {
    return (
      <div className="max-w-[1360px] mx-auto px-6 py-12">
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_380px] gap-10">
          <div>
            <div className="aspect-[16/9] rounded-xl skeleton-shimmer mb-4" />
            <div className="space-y-3">
              <div className="h-8 w-2/3 rounded skeleton-shimmer" />
              <div className="h-4 w-1/2 rounded skeleton-shimmer" />
              <div className="h-4 w-1/3 rounded skeleton-shimmer" />
            </div>
          </div>
          <div className="h-72 rounded-xl skeleton-shimmer" />
        </div>
      </div>
    );
  }

  if (error || !acc) {
    return (
      <div className="max-w-[1360px] mx-auto px-6 py-24 text-center">
        <p className="text-[16px] font-semibold text-[#1E1E1E]">Property not found.</p>
      </div>
    );
  }

  const photos = acc.photoUrls?.length > 0 ? acc.photoUrls : [FALLBACK_IMG];
  const saved = isSaved(acc.id);
  const isOwner = isAuthenticated && !!acc.hostId && user?.id === acc.hostId;

  return (
    <div className="max-w-[1360px] mx-auto px-6 py-8">
      {/* ── Title + Actions ── */}
      <div className="flex items-start justify-between gap-4 mb-2 flex-wrap sm:flex-nowrap">
        <h1
          className="text-[clamp(1.4rem,3vw,2rem)] font-black text-[#1E1E1E]"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          {acc.title}
        </h1>
        <div className="flex items-center gap-2 flex-shrink-0">
          {!isOwner && (
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => setIsReportOpen(true)}
                className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#E0DBD4] hover:bg-[#F5F4F2] text-[13px] font-medium text-[#777] hover:text-[#6E1E2A] transition-colors cursor-pointer"
                title="Report this listing"
              >
                <Flag size={14} />
                <span className="hidden sm:inline">Report Listing</span>
              </button>
              {acc.hostId && (
                <button
                  onClick={() => setIsReportHostOpen(true)}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#E0DBD4] hover:bg-[#F5F4F2] text-[13px] font-medium text-[#777] hover:text-[#6E1E2A] transition-colors cursor-pointer"
                  title="Report host profile"
                >
                  <Flag size={14} />
                  <span className="hidden sm:inline">Report Host</span>
                </button>
              )}
            </div>
          )}
          <button
            onClick={() => openWishlistModal(acc.id)}
            className="flex items-center gap-2 px-3.5 py-2 rounded-lg border border-[#E0DBD4] hover:bg-[#F5F4F2] text-[13px] font-semibold text-[#1E1E1E] transition-colors cursor-pointer"
          >
            <Heart
              size={16}
              className={saved ? 'fill-[#E11D48] text-[#E11D48]' : 'text-[#555]'}
            />
            <span>{saved ? 'Saved' : 'Save'}</span>
          </button>
        </div>
      </div>
      <div className="flex items-center gap-6 text-[13px] text-[#777] mb-6 flex-wrap">
        {acc.averageRating != null && (
          <span className="flex items-center gap-1 font-semibold text-[#1E1E1E]">
            <Star size={13} className="fill-[#E8A838] text-[#E8A838]" />
            {acc.averageRating.toFixed(2)}
          </span>
        )}
        <span className="flex items-center gap-1">
          <MapPin size={13} />
          {acc.city}, {acc.country}
        </span>
        <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#6E1E2A]">
          {acc.spaceType ? `${SPACE_TYPE_LABELS[acc.spaceType]} · ` : ''}
          {acc.propertyType.charAt(0) + acc.propertyType.slice(1).toLowerCase()}
        </span>
        {acc.hostId && (
          <a
            href="#host-section"
            onClick={(e) => {
              e.preventDefault();
              document.getElementById('host-section')?.scrollIntoView({ behavior: 'smooth' });
            }}
            className="flex items-center gap-1.5 text-[#777] cursor-pointer group"
          >
            <User size={13} />
            <span className="group-hover:underline">
              Hosted by {[acc.hostFirstName, acc.hostLastName].filter(Boolean).join(' ') || 'Host'}
            </span>
          </a>
        )}
        {acc.instantBook && (
            <span className="flex items-center gap-1 text-[#6E1E2A] font-semibold">
            <Zap size={12} className="fill-[#E8A838] text-[#E8A838]" />
            Instant Book
          </span>
        )}
      </div>

      {/* ── Main grid ── */}
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-10">
        {/* Left column */}
        <div className="relative z-0">
          <Gallery photos={photos} idx={galleryIdx} onChangeIdx={setGalleryIdx} />
          <Thumbnails photos={photos} active={galleryIdx} onSelect={setGalleryIdx} />

          {/* Quick stats */}
          <div className="flex flex-wrap gap-x-6 gap-y-3 py-5 border-t border-b border-[#F0EDE9] mb-6">
            <div className="flex items-center gap-2 text-[13px] text-[#555]">
              <Users size={16} className="text-[#6E1E2A]" />
              <span className="font-semibold">{acc.maxCapacity}</span> guest{acc.maxCapacity !== 1 ? 's' : ''}
            </div>
            <div className="flex items-center gap-2 text-[13px] text-[#555]">
              <DoorOpen size={16} className="text-[#6E1E2A]" />
              {(acc.bedrooms ?? 1) === 0 ? (
                <span className="font-semibold">Studio</span>
              ) : (
                <>
                  <span className="font-semibold">{acc.bedrooms ?? 1}</span> bedroom{(acc.bedrooms ?? 1) !== 1 ? 's' : ''}
                </>
              )}
            </div>
            <div className="flex items-center gap-2 text-[13px] text-[#555]">
              <BedDouble size={16} className="text-[#6E1E2A]" />
              <span className="font-semibold">{acc.beds ?? 1}</span> bed{(acc.beds ?? 1) !== 1 ? 's' : ''}
            </div>
            <div className="flex items-center gap-2 text-[13px] text-[#555]">
              <Bath size={16} className="text-[#6E1E2A]" />
              <span className="font-semibold">{acc.bathrooms ?? 1}</span> bath{(acc.bathrooms ?? 1) !== 1 ? 's' : ''}
            </div>
            <div className="flex items-center gap-2 text-[13px] text-[#555]">
              <Clock size={16} className="text-[#6E1E2A]" />
              <span>
                <span className="font-semibold">{acc.minNights}</span>–<span className="font-semibold">{acc.maxNights}</span> nights
              </span>
            </div>
          </div>

          {/* Description */}
          {acc.description && (
            <div className="mb-8">
              <h2 className="text-[17px] font-bold text-[#1E1E1E] mb-3" style={{ fontFamily: 'var(--font-display)' }}>
                About this place
              </h2>
              <p className="text-[14px] text-[#555] leading-[1.75] whitespace-pre-line">
                {acc.description}
              </p>
            </div>
          )}

          {/* Amenities */}
          {((acc.amenities && acc.amenities.length > 0) || acc.amenityNames?.length > 0) && (
            <div className="mb-8">
              <h2 className="text-[17px] font-bold text-[#1E1E1E] mb-4" style={{ fontFamily: 'var(--font-display)' }}>
                What this place offers
              </h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {acc.amenities && acc.amenities.length > 0
                  ? acc.amenities.map((amenity) => (
                      <div
                        key={amenity.id}
                        className="flex items-center gap-2.5 text-[13px] text-[#444] bg-[#FAFAF9] border border-[#E8E4DE] rounded-xl px-3.5 py-2.5"
                      >
                        <AmenityIcon name={amenity.icon} className="w-4 h-4 text-[#6E1E2A] shrink-0" />
                        <span className="truncate">{amenity.name}</span>
                      </div>
                    ))
                  : acc.amenityNames.map((name: string) => (
                      <div
                        key={name}
                        className="flex items-center gap-2.5 text-[13px] text-[#555] bg-[#FAFAF9] border border-[#E8E4DE] rounded-xl px-3.5 py-2.5"
                      >
                        <div className="w-1.5 h-1.5 rounded-full bg-[#E8A838] flex-shrink-0" />
                        <span className="truncate">{name}</span>
                      </div>
                    ))}
              </div>
            </div>
          )}

          {/* House Rules & Check-in */}
          <div className="mb-8 bg-[#FAFAF9] border border-[#E8E4DE] rounded-2xl p-5">
            <h2 className="text-[17px] font-bold text-[#1E1E1E] mb-4" style={{ fontFamily: 'var(--font-display)' }}>
              Things to know &amp; House rules
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[13px] text-[#444]">
              <div className="flex items-center gap-2.5">
                <Clock size={15} className="text-[#6E1E2A] shrink-0" />
                <span>Check-in after <strong className="text-[#1E1E1E]">{acc.checkInTime || '15:00'}</strong></span>
              </div>
              <div className="flex items-center gap-2.5">
                <Clock size={15} className="text-[#6E1E2A] shrink-0" />
                <span>Check-out before <strong className="text-[#1E1E1E]">{acc.checkOutTime || '11:00'}</strong></span>
              </div>
              <div className="flex items-center gap-2.5">
                <PawPrint size={15} className={acc.petsAllowed ? 'text-[#6E1E2A] shrink-0' : 'text-[#999] shrink-0'} />
                <span>{acc.petsAllowed ? 'Pets allowed' : 'No pets allowed'}</span>
              </div>
              <div className="flex items-center gap-2.5">
                <CigaretteOff size={15} className={acc.smokingAllowed ? 'text-[#6E1E2A] shrink-0' : 'text-[#999] shrink-0'} />
                <span>{acc.smokingAllowed ? 'Smoking allowed' : 'No smoking'}</span>
              </div>
              <div className="flex items-center gap-2.5">
                <PartyPopper size={15} className={acc.eventsAllowed ? 'text-[#6E1E2A] shrink-0' : 'text-[#999] shrink-0'} />
                <span>{acc.eventsAllowed ? 'Events & parties allowed' : 'No parties or events'}</span>
              </div>
            </div>
            {acc.additionalRules && (
              <div className="mt-4 pt-3.5 border-t border-[#E8E4DE] text-[13px] text-[#555] leading-relaxed whitespace-pre-line">
                <span className="font-semibold text-[#1E1E1E] block mb-1">Additional rules</span>
                {acc.additionalRules}
              </div>
            )}

            <div className="mt-4 pt-3.5 border-t border-[#E8E4DE] text-[13px] text-[#555]">
              <div className="flex items-center gap-2 font-semibold text-[#1E1E1E] mb-1">
                <ShieldCheck size={15} className="text-[#6E1E2A]" />
                <span>
                  Cancellation policy:{' '}
                  {CANCELLATION_POLICY_META[acc.cancellationPolicy || 'FLEXIBLE'].label}
                </span>
              </div>
              <p className="text-[12px] text-[#666]">
                {CANCELLATION_POLICY_META[acc.cancellationPolicy || 'FLEXIBLE'].fullDesc}
                {acc.nonRefundableOptionEnabled && (
                  <span className="block mt-1 text-[#6E1E2A] font-medium">
                    10% non-refundable discount option available at checkout.
                  </span>
                )}
              </p>
            </div>
          </div>

          {/* ── Availability Calendar (full-width, interactive) ── */}
          <div id="availability-calendar" className="mb-8 scroll-mt-24 relative z-0">
            <div className="flex items-center gap-2 mb-4">
              <CalendarIcon size={18} className="text-[#6E1E2A]" />
              <h2
                className="text-[17px] font-bold text-[#1E1E1E]"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                Availability
              </h2>
            </div>
            <div className="border border-[#E8E4DE] rounded-2xl p-6 bg-white shadow-sm w-full">
              <DateRangeCalendar
                calendarData={calendarData}
                checkIn={checkIn}
                checkOut={checkOut}
                onSelectRange={(inDate, outDate) => {
                  setCheckIn(inDate);
                  setCheckOut(outDate);
                }}
                minNights={acc.minNights}
                maxNights={acc.maxNights}
                cityName={acc.city}
                onClear={() => {
                  setCheckIn('');
                  setCheckOut('');
                }}
              />
            </div>
          </div>

          {/* Host Profile Card */}
          {acc.hostId && (
            <div id="host-section" className="bg-white border border-[#E8E4DE] rounded-2xl p-6 mb-6 scroll-mt-24">
              {/* Header */}
              <h2
                className="text-[15px] font-bold text-[#1E1E1E] mb-4"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                Meet your host
              </h2>

              <div className="flex flex-col sm:flex-row items-start gap-5">
                {/* Avatar */}
                <Link href={`/users/${acc.hostId}?role=host`} className="shrink-0 group">
                  <div className="w-40 h-40 rounded-full overflow-hidden bg-[#6E1E2A]/10 border-2 border-[#E8E4DE] flex items-center justify-center shadow-sm group-hover:border-[#6E1E2A] transition-colors">
                    {acc.hostAvatarUrl ? (
                      <img
                        src={acc.hostAvatarUrl}
                        alt={`${acc.hostFirstName} ${acc.hostLastName}`}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span className="text-2xl font-display font-bold text-[#6E1E2A]">
                        {(acc.hostFirstName?.[0] || 'H').toUpperCase()}
                      </span>
                    )}
                  </div>
                </Link>

                {/* Info */}
                <div className="flex-1 min-w-0">
                  {/* Name + badge */}
                  <div className="flex items-center gap-2 flex-wrap mb-1">
                    <Link
                      href={`/users/${acc.hostId}?role=host`}
                      className="text-[17px] font-bold text-[#1E1E1E] hover:text-[#6E1E2A] transition-colors"
                      style={{ fontFamily: 'var(--font-display)' }}
                    >
                      {acc.hostFirstName} {acc.hostLastName}
                    </Link>
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#6E1E2A] bg-[#6E1E2A]/10 border border-[#6E1E2A]/20 rounded-full px-2 py-0.5">
                      <ShieldCheck className="w-3 h-3" />
                      Host
                    </span>
                  </div>

                  {/* Stats row */}
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px] text-[#777] mb-3">
                    {acc.hostAverageRating != null && (
                      <span className="flex items-center gap-1 font-semibold text-[#1E1E1E]">
                        <Star className="w-3.5 h-3.5 fill-[#E8A838] text-[#E8A838]" />
                        {acc.hostAverageRating.toFixed(1)}
                        <span className="font-normal text-[#777]">
                          ({acc.hostTotalReviews ?? 0} review{(acc.hostTotalReviews ?? 0) !== 1 ? 's' : ''})
                        </span>
                      </span>
                    )}
                    {acc.hostMemberSince && (
                      <span>Member since {acc.hostMemberSince}</span>
                    )}
                  </div>

                  {/* Bio snippet */}
                  {acc.hostBio && (
                    <p className="text-[13px] text-[#555] leading-relaxed line-clamp-3 mb-3">
                      {acc.hostBio}
                    </p>
                  )}

                  {/* Chips: location / occupation / languages */}
                  <div className="flex flex-wrap gap-2 mb-0">
                    {acc.hostLocation && (
                      <span className="inline-flex items-center gap-1.5 text-[12px] text-[#555] bg-[#FAFAF9] border border-[#E8E4DE] rounded-lg px-2.5 py-1">
                        <MapPin className="w-3 h-3 text-[#6E1E2A] shrink-0" />
                        {acc.hostLocation}
                      </span>
                    )}
                    {acc.hostOccupation && (
                      <span className="inline-flex items-center gap-1.5 text-[12px] text-[#555] bg-[#FAFAF9] border border-[#E8E4DE] rounded-lg px-2.5 py-1">
                        <Briefcase className="w-3 h-3 text-[#6E1E2A] shrink-0" />
                        {acc.hostOccupation}
                      </span>
                    )}
                    {acc.hostLanguages && (
                      <span className="inline-flex items-center gap-1.5 text-[12px] text-[#555] bg-[#FAFAF9] border border-[#E8E4DE] rounded-lg px-2.5 py-1">
                        <Globe className="w-3 h-3 text-[#6E1E2A] shrink-0" />
                        {acc.hostLanguages}
                      </span>
                    )}
                  </div>

                  {/* View Profile CTA removed */}
                </div>
              </div>
            </div>
          )}

          {/* Location + Map */}
          <div className="bg-[#FAFAF9] border border-[#E8E4DE] rounded-xl overflow-hidden relative isolate z-0">
            <div className="px-5 pt-5 pb-3">
              <h2 className="text-[15px] font-bold text-[#1E1E1E] mb-1" style={{ fontFamily: 'var(--font-display)' }}>
                Location
              </h2>
              <p className="text-[13px] text-[#777]">
                {acc.address}, {acc.city}, {acc.country}
                {acc.postalCode ? ` ${acc.postalCode}` : ''}
              </p>
            </div>
            <PropertyMap
              lat={acc.latitude}
              lon={acc.longitude}
              address={acc.address}
              city={acc.city}
              country={acc.country}
            />
          </div>
        </div>

        {/* Right column — booking panel */}
        <div className="relative z-30">
          <BookingPanel
            accommodation={acc}
            checkIn={checkIn}
            checkOut={checkOut}
            setCheckIn={setCheckIn}
            setCheckOut={setCheckOut}
            calendarData={calendarData}
            initialGuests={Number(searchParams.get('guests')) || undefined}
            initialAdults={Number(searchParams.get('adults')) || undefined}
            initialChildren={Number(searchParams.get('children')) || undefined}
            initialInfants={Number(searchParams.get('infants')) || undefined}
            initialPets={Number(searchParams.get('pets')) || undefined}
            initialCoupon={searchParams.get('coupon') || undefined}
          />
        </div>
      </div>

      {/* ── Guest Reviews Section ── */}
      <ReviewsSection accommodationId={acc.id} hostId={acc.hostId} />

      {/* Listing Report Modal */}
      <ReportModal
        isOpen={isReportOpen}
        onClose={() => setIsReportOpen(false)}
        targetType="ACCOMMODATION"
        targetId={acc.id}
        targetTitle={acc.title}
      />

      {/* Host Profile Report Modal */}
      {acc.hostId && (
        <ReportModal
          isOpen={isReportHostOpen}
          onClose={() => setIsReportHostOpen(false)}
          targetType="USER_PROFILE"
          targetId={acc.hostId}
          targetTitle={`Host of "${acc.title}"`}
          userRole="HOST"
        />
      )}
    </div>
  );
}
