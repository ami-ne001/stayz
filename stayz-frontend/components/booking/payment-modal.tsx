'use client';

import { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import {
  X,
  Lock,
  CreditCard,
  Calendar,
  Users,
  Loader2,
  AlertCircle,
  CheckCircle2,
  Building2,
  BadgeCheck,
  ArrowRight,
  Info,
} from 'lucide-react';
import { toast } from 'sonner';
import { paymentsApi, type PaymentIntentResponse } from '@/lib/api';
import { getErrorMessage } from '@/lib/api/client';
import { useAuth } from '@/hooks';
import { formatGuestBreakdown, CANCELLATION_POLICY_META, type CancellationPolicy } from '@/types';

interface PaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  bookingId?: number;
  accommodation: {
    id: number;
    title?: string;
    city?: string;
    country?: string;
    pricePerNight: number;
    photoUrls?: string[];
    instantBook?: boolean;
    cancellationPolicy?: CancellationPolicy;
    hostId?: number;
  };
  checkInDate: string;
  checkOutDate: string;
  numberOfGuests: number;
  adults?: number;
  children?: number;
  infants?: number;
  pets?: number;
  nonRefundable?: boolean;
  couponCode?: string;
  nights: number;
}

// ── Card Brand Detection ──────────────────────────────────────────────────────
type CardBrand = 'visa' | 'mastercard' | 'amex' | 'discover' | 'generic';

function detectCardBrand(digitsOnly: string): CardBrand {
  if (digitsOnly.startsWith('4')) return 'visa';
  if (/^(5[1-5]|2[2-7])/.test(digitsOnly)) return 'mastercard';
  if (/^3[47]/.test(digitsOnly)) return 'amex';
  if (/^6(011|5)/.test(digitsOnly)) return 'discover';
  return 'generic';
}

export function PaymentModal({
  isOpen,
  onClose,
  bookingId,
  accommodation,
  checkInDate,
  checkOutDate,
  numberOfGuests,
  adults,
  children,
  infants,
  pets,
  nonRefundable = false,
  couponCode,
  nights,
}: PaymentModalProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user, isAuthenticated } = useAuth();

  // Build a return URL that preserves booking progress for login redirect
  const buildLoginRedirect = () => {
    const params = new URLSearchParams();
    if (checkInDate) params.set('checkIn', checkInDate);
    if (checkOutDate) params.set('checkOut', checkOutDate);
    if (numberOfGuests > 1) params.set('guests', String(numberOfGuests));
    const returnUrl = params.toString()
      ? `/accommodations/${accommodation.id}?${params.toString()}`
      : `/accommodations/${accommodation.id}`;
    return `/login?redirect=${encodeURIComponent(returnUrl)}`;
  };

  // Form State
  const [cardNumber, setCardNumber] = useState('');
  const [cardholderName, setCardholderName] = useState('');
  const [expiry, setExpiry] = useState('');
  const [cvv, setCvv] = useState('');

  // Backend / Flow State
  const [intentData, setIntentData] = useState<PaymentIntentResponse | null>(null);
  const [isLoadingIntent, setIsLoadingIntent] = useState(false);
  const [initError, setInitError] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [paymentSuccess, setPaymentSuccess] = useState(false);

  // Is current user the host?
  const isHost = Boolean(user?.id && accommodation.hostId && user.id === accommodation.hostId);

  // Initialize or reset form when modal opens
  useEffect(() => {
    if (!isOpen) {
      setIntentData(null);
      setInitError(null);
      setFormError(null);
      setIsProcessing(false);
      setPaymentSuccess(false);
      return;
    }

    // Set initial cardholder name if user is logged in
    if (user && !cardholderName) {
      const name = [user.firstName, user.lastName].filter(Boolean).join(' ');
      if (name) setCardholderName(name.toUpperCase());
    }

    if (!isAuthenticated) {
      return;
    }

    if (isHost) {
      setInitError('You are the host of this property. Hosts cannot book their own accommodations.');
      return;
    }

    let isMounted = true;
    setIsLoadingIntent(true);
    setInitError(null);

    const effectiveAdults = adults ?? Math.max(1, numberOfGuests);

    paymentsApi
      .createIntent({
        bookingId,
        accommodationId: accommodation.id,
        checkInDate,
        checkOutDate,
        numberOfGuests,
        adults: effectiveAdults,
        children: children ?? 0,
        infants: infants ?? 0,
        pets: pets ?? 0,
        nonRefundable,
        couponCode,
      })
      .then((data) => {
        if (!isMounted) return;
        setIntentData(data);
      })
      .catch((err) => {
        if (!isMounted) return;
        const msg = getErrorMessage(err);
        if (msg.includes('403') || msg.includes('401')) {
          setInitError(
            'Unable to initialize payment session. Please verify that your Spring Boot backend is running and that your guest session is active.'
          );
        } else {
          setInitError(msg || 'Failed to initialize payment.');
        }
      })
      .finally(() => {
        if (isMounted) setIsLoadingIntent(false);
      });

    return () => {
      isMounted = false;
    };
  }, [isOpen, bookingId, accommodation.id, accommodation.hostId, checkInDate, checkOutDate, numberOfGuests, nonRefundable, couponCode, isAuthenticated, isHost, user]);

  // Card formatting helpers
  const handleCardNumberChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value.replace(/\D/g, '').slice(0, 16);
    const formatted = raw.replace(/(\d{4})(?=\d)/g, '$1 ');
    setCardNumber(formatted);
    if (formError) setFormError(null);
  };

  const handleExpiryChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let raw = e.target.value.replace(/\D/g, '').slice(0, 4);
    if (raw.length >= 2) {
      const month = parseInt(raw.slice(0, 2), 10);
      if (month > 12) raw = '12' + raw.slice(2);
      if (month === 0) raw = '01' + raw.slice(2);
      raw = raw.slice(0, 2) + '/' + raw.slice(2);
    }
    setExpiry(raw);
    if (formError) setFormError(null);
  };

  const handleCvvChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value.replace(/\D/g, '').slice(0, 4);
    setCvv(raw);
    if (formError) setFormError(null);
  };

  // Card brand detection
  const cleanDigits = cardNumber.replace(/\D/g, '');
  const brand = useMemo(() => detectCardBrand(cleanDigits), [cleanDigits]);

  // Pricing calculations
  const subtotalAmount = accommodation.pricePerNight * nights;
  const discountAmount = nonRefundable ? subtotalAmount * 0.1 : 0;
  const afterNonRef = subtotalAmount - discountAmount;
  const effectiveCouponCode = intentData?.couponCode || couponCode;
  const couponDiscountAmount =
    intentData?.discountAmount != null
      ? Number(intentData.discountAmount)
      : effectiveCouponCode
      ? afterNonRef * 0.1
      : 0;
  const totalAmount = intentData?.amount ?? (afterNonRef - couponDiscountAmount);
  const formattedTotal = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(totalAmount);

  const formattedSubtotal = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(subtotalAmount);

  const formattedDiscount = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(discountAmount);

  const formattedCouponDiscount = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(couponDiscountAmount);

  // Form submission & payment confirmation
  const handlePaymentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!isAuthenticated) {
      router.push(buildLoginRedirect());
      return;
    }

    if (cleanDigits.length < 15) {
      setFormError('Please enter a valid 16-digit card number.');
      return;
    }

    if (expiry.length < 5) {
      setFormError('Please enter a valid expiration date (MM/YY).');
      return;
    }

    if (cvv.length < 3) {
      setFormError('Please enter a valid 3 or 4-digit CVV.');
      return;
    }

    if (!cardholderName.trim()) {
      setFormError('Please enter the cardholder name.');
      return;
    }

    setIsProcessing(true);

    try {
      const effectiveAdults = adults ?? Math.max(1, numberOfGuests);

      // 1. Ensure we have an active intent ID
      let intentId = intentData?.paymentIntentId;
      if (!intentId) {
        const freshIntent = await paymentsApi.createIntent({
          bookingId,
          accommodationId: accommodation.id,
          checkInDate,
          checkOutDate,
          numberOfGuests,
          adults: effectiveAdults,
          children: children ?? 0,
          infants: infants ?? 0,
          pets: pets ?? 0,
          nonRefundable,
          couponCode,
        });
        intentId = freshIntent.paymentIntentId;
      }

      // 2. Realistic short processing delay for Stripe auth simulation
      await new Promise((resolve) => setTimeout(resolve, 1200));

      // 3. Confirm booking & record validated payment on backend
      const cardLast4 = cleanDigits.slice(-4) || '4242';
      await paymentsApi.confirm({
        bookingId,
        accommodationId: accommodation.id,
        checkInDate,
        checkOutDate,
        numberOfGuests,
        adults: effectiveAdults,
        children: children ?? 0,
        infants: infants ?? 0,
        pets: pets ?? 0,
        nonRefundable,
        couponCode,
        paymentIntentId: intentId,
        cardLast4,
      });

      // 4. Invalidate relevant queries so UI refreshes
      queryClient.invalidateQueries({ queryKey: ['my-bookings'] });
      queryClient.invalidateQueries({ queryKey: ['my-active-coupons'] });
      queryClient.invalidateQueries({ queryKey: ['accommodation-calendar', accommodation.id] });

      setPaymentSuccess(true);
      toast.success(
        bookingId
          ? '🎉 Payment successful! Your trip is ready.'
          : accommodation.instantBook
            ? '🎉 Payment validated! Your reservation is confirmed.'
            : '📋 Reservation request sent to host.'
      );

      // Brief celebration then redirect
      setTimeout(() => {
        onClose();
        router.push('/bookings');
      }, 1500);
    } catch (err) {
      setFormError(getErrorMessage(err) || 'Payment failed. Please verify card details and retry.');
    } finally {
      setIsProcessing(false);
    }
  };

  if (!isOpen) return null;

  if (!isOpen || typeof document === 'undefined') return null;

  const photo =
    accommodation.photoUrls && accommodation.photoUrls.length > 0
      ? accommodation.photoUrls[0]
      : 'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?w=600&h=400&fit=crop';

  return createPortal(
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-3 sm:p-4 animate-in fade-in duration-200 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-4xl max-h-[92vh] overflow-y-auto bg-white rounded-3xl shadow-2xl border border-[#E8E4DE] my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between px-5 sm:px-6 py-3.5 border-b border-[#EFECE6] bg-[#FAF8F5]">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#6E1E2A] text-white flex items-center justify-center shadow-sm">
              <CreditCard size={18} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2
                  className="text-[17px] sm:text-[18px] font-black text-[#1E1E1E]"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  Confirm and Pay
                </h2>
              </div>
              <p className="text-[11px] text-[#777]">
                Complete your reservation securely • Instant confirmation
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-[#888] hover:text-[#1E1E1E] hover:bg-white transition-colors cursor-pointer border border-transparent hover:border-[#E8E4DE]"
            aria-label="Close checkout"
          >
            <X size={20} />
          </button>
        </div>

        {/* Modal Body: Unauthenticated Guard */}
        {!isAuthenticated ? (
          <div className="p-10 text-center space-y-4 max-w-md mx-auto">
            <div className="w-16 h-16 rounded-3xl bg-amber-50 text-amber-700 flex items-center justify-center mx-auto border border-amber-200">
              <Users size={28} />
            </div>
            <h3
              className="text-[18px] font-bold text-[#1E1E1E]"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Sign in to complete payment
            </h3>
            <p className="text-[13px] text-[#666] leading-relaxed">
              You must be signed in with a guest account to complete this booking and secure your
              reservation with Stripe.
            </p>
            <div className="flex gap-3 justify-center pt-2">
              <button
                onClick={onClose}
                className="px-5 py-2.5 rounded-xl border border-[#D5D0C9] text-[13px] font-semibold text-[#555] hover:bg-[#F5F3F0] transition"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  onClose();
                  router.push(buildLoginRedirect());
                }}
                className="px-6 py-2.5 rounded-xl bg-[#6E1E2A] text-white text-[13px] font-bold hover:bg-[#581822] transition shadow-sm flex items-center gap-2"
              >
                <span>Go to Login</span>
                <ArrowRight size={14} />
              </button>
            </div>
          </div>
        ) : initError ? (
          /* Modal Body: Init Error Guard */
          <div className="p-10 text-center space-y-4 max-w-lg mx-auto">
            <div className="w-16 h-16 rounded-3xl bg-red-50 text-red-600 flex items-center justify-center mx-auto border border-red-200">
              <AlertCircle size={28} />
            </div>
            <h3
              className="text-[18px] font-bold text-[#1E1E1E]"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Unable to proceed with payment
            </h3>
            <p className="text-[13px] text-red-600 bg-red-50/60 p-3.5 rounded-xl border border-red-200/60 leading-relaxed">
              {initError}
            </p>
            <div className="flex justify-center pt-2">
              <button
                onClick={onClose}
                className="px-6 py-2.5 rounded-xl bg-[#1E1E1E] text-white text-[13px] font-bold hover:bg-black transition"
              >
                Close
              </button>
            </div>
          </div>
        ) : paymentSuccess ? (
          /* Modal Body: Success Screen */
          <div className="p-12 text-center space-y-4 max-w-md mx-auto animate-in zoom-in-95 duration-200">
            <div className="w-20 h-20 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto border-4 border-emerald-50">
              <CheckCircle2 size={40} />
            </div>
            <h3
              className="text-[22px] font-black text-[#1E1E1E]"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Payment Confirmed!
            </h3>
            <p className="text-[13px] text-[#555] leading-relaxed">
              Your transaction was approved and your official invoice has been generated. Redirecting to your trips…
            </p>
            <div className="pt-2">
              <Loader2 size={24} className="animate-spin text-[#6E1E2A] mx-auto" />
            </div>
          </div>
        ) : (
          /* Main 2-Column Checkout Layout */
          <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-[#EFECE6]">
            {/* Left Column: Interactive Payment & Card Details (7 cols) */}
            <div className="lg:col-span-7 p-5 sm:p-6 space-y-4">
              {/* Realistic Virtual Card Preview */}
              <div
                className="relative w-full max-w-[330px] mx-auto h-[168px] rounded-2xl p-4 text-white shadow-xl overflow-hidden transition-transform duration-300 select-none"
                style={{
                  background:
                    'linear-gradient(135deg, #18090C 0%, #46111C 45%, #6E1E2A 85%, #240B10 100%)',
                  boxShadow: '0 15px 35px -5px rgba(110, 30, 42, 0.4), 0 5px 15px rgba(0,0,0,0.2)',
                }}
              >
                {/* Subtle Card Ambient Accents */}
                <div className="absolute -right-12 -top-12 w-40 h-40 rounded-full bg-white/5 blur-2xl pointer-events-none" />
                <div className="absolute -left-12 -bottom-12 w-40 h-40 rounded-full bg-[#E8A838]/10 blur-2xl pointer-events-none" />

                {/* Card Top Row: Chip + Brand */}
                <div className="flex items-center justify-between mb-3">
                  {/* EMV Chip & Contactless */}
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-7 rounded-md bg-gradient-to-tr from-amber-200 via-amber-300 to-amber-100 border border-amber-400/50 shadow-inner flex items-center justify-center p-1 relative overflow-hidden">
                      <div className="w-full h-full border border-amber-700/20 rounded-xs flex flex-col justify-between py-0.5">
                        <div className="w-full h-[1px] bg-amber-700/30" />
                        <div className="w-full h-[1px] bg-amber-700/30" />
                      </div>
                    </div>
                    {/* Contactless waves SVG */}
                    <svg
                      className="w-5 h-5 text-amber-200/70"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                    >
                      <path d="M8.5 7.5a6 6 0 0 1 0 9" />
                      <path d="M12 4.5a10 10 0 0 1 0 15" />
                      <path d="M15.5 1.5a14 14 0 0 1 0 21" />
                    </svg>
                  </div>

                  {/* Brand Logo */}
                  <div className="text-right">
                    {brand === 'visa' && (
                      <span className="font-black italic text-[20px] tracking-wider text-white drop-shadow">
                        VISA
                      </span>
                    )}
                    {brand === 'mastercard' && (
                      <div className="flex items-center -space-x-2">
                        <div className="w-6 h-6 rounded-full bg-red-500 opacity-90" />
                        <div className="w-6 h-6 rounded-full bg-amber-400 opacity-90" />
                      </div>
                    )}
                    {brand === 'amex' && (
                      <span className="font-black text-[13px] tracking-tight bg-blue-600 px-2 py-0.5 rounded text-white font-mono">
                        AMEX
                      </span>
                    )}
                    {brand === 'discover' && (
                      <span className="font-black text-[14px] text-orange-400 font-mono">
                        DISCOVER
                      </span>
                    )}
                    {brand === 'generic' && (
                      <span className="text-[12px] font-extrabold tracking-widest text-amber-300/80 uppercase">
                        STAYZ LUXURY
                      </span>
                    )}
                  </div>
                </div>

                {/* Card Number Embossed */}
                <div className="my-2">
                  <div className="font-mono text-[15px] sm:text-[17px] tracking-[0.15em] font-bold text-white drop-shadow-sm whitespace-nowrap">
                    {cardNumber || '••••  ••••  ••••  ••••'}
                  </div>
                </div>

                {/* Card Bottom Row: Holder Name + Expiry */}
                <div className="flex items-end justify-between pt-1">
                  <div className="min-w-0 pr-4">
                    <div className="text-[8px] uppercase tracking-[0.18em] text-white/60 font-semibold mb-0.5">
                      Cardholder
                    </div>
                    <div className="text-[12px] font-bold uppercase tracking-wider text-white truncate max-w-[190px]">
                      {cardholderName || 'YOUR NAME'}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-[8px] uppercase tracking-[0.18em] text-white/60 font-semibold mb-0.5">
                      Expires
                    </div>
                    <div className="font-mono text-[12px] font-bold tracking-wider text-white">
                      {expiry || 'MM/YY'}
                    </div>
                  </div>
                </div>
              </div>

              {/* Interactive Card Inputs Form */}
              <form onSubmit={handlePaymentSubmit} className="space-y-3">
                {/* Cardholder Name Input */}
                <div>
                  <label className="block text-[11px] font-extrabold uppercase tracking-wider text-[#555] mb-1">
                    Cardholder Name
                  </label>
                  <input
                    type="text"
                    required
                    autoComplete="off"
                    value={cardholderName}
                    onChange={(e) => {
                      setCardholderName(e.target.value.toUpperCase());
                      if (formError) setFormError(null);
                    }}
                    placeholder="e.g. JANE DOE"
                    className="w-full h-10 px-4 rounded-xl border border-[#D5D0C9] bg-white text-[14px] text-[#1E1E1E] placeholder:text-[#BBB] focus:outline-none focus:ring-2 focus:ring-[#6E1E2A] focus:border-transparent transition uppercase tracking-wide font-medium [&:-webkit-autofill]:shadow-[inset_0_0_0_1000px_#ffffff] [&:-webkit-autofill]:[-webkit-text-fill-color:#1E1E1E]"
                  />
                </div>

                {/* Card Number Input */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-[11px] font-extrabold uppercase tracking-wider text-[#555]">
                      Card Number
                    </label>
                    <span className="text-[11px] text-[#888] font-medium">16 digits</span>
                  </div>
                  <div className="relative">
                    <input
                      type="text"
                      inputMode="numeric"
                      autoComplete="off"
                      required
                      value={cardNumber}
                      onChange={handleCardNumberChange}
                      placeholder="1234 1234 1234 1234"
                      className="w-full h-10 pl-4 pr-12 rounded-xl border border-[#D5D0C9] bg-white text-[14px] font-mono font-medium text-[#1E1E1E] placeholder:text-[#BBB] focus:outline-none focus:ring-2 focus:ring-[#6E1E2A] focus:border-transparent transition tracking-wider [&:-webkit-autofill]:shadow-[inset_0_0_0_1000px_#ffffff] [&:-webkit-autofill]:[-webkit-text-fill-color:#1E1E1E]"
                    />
                    <div className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#888] pointer-events-none">
                      <CreditCard size={17} className="text-[#6E1E2A]" />
                    </div>
                  </div>
                </div>

                {/* Expiry + CVV in 2 columns */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-extrabold uppercase tracking-wider text-[#555] mb-1">
                      Expiry Date
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      autoComplete="off"
                      required
                      value={expiry}
                      onChange={handleExpiryChange}
                      placeholder="MM/YY"
                      className="w-full h-10 px-3 text-center rounded-xl border border-[#D5D0C9] bg-white text-[14px] font-mono font-medium text-[#1E1E1E] placeholder:text-[#BBB] focus:outline-none focus:ring-2 focus:ring-[#6E1E2A] focus:border-transparent transition [&:-webkit-autofill]:shadow-[inset_0_0_0_1000px_#ffffff] [&:-webkit-autofill]:[-webkit-text-fill-color:#1E1E1E]"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-[11px] font-extrabold uppercase tracking-wider text-[#555]">
                        CVV / CVC
                      </label>
                    </div>
                    <div className="relative">
                      <input
                        type="password"
                        inputMode="numeric"
                        autoComplete="new-password"
                        maxLength={4}
                        required
                        value={cvv}
                        onChange={handleCvvChange}
                        placeholder="123"
                        className="w-full h-10 pl-3 pr-7 text-center rounded-xl border border-[#D5D0C9] bg-white text-[14px] font-mono font-medium text-[#1E1E1E] placeholder:text-[#BBB] focus:outline-none focus:ring-2 focus:ring-[#6E1E2A] focus:border-transparent transition tracking-widest [&:-webkit-autofill]:shadow-[inset_0_0_0_1000px_#ffffff] [&:-webkit-autofill]:[-webkit-text-fill-color:#1E1E1E]"
                      />
                      <Lock size={12} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#aaa]" />
                    </div>
                  </div>
                </div>

                {/* Error Banner */}
                {formError && (
                  <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-[12px] flex items-center gap-2">
                    <AlertCircle size={15} className="shrink-0" />
                    <span>{formError}</span>
                  </div>
                )}

                {/* Submit CTA */}
                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={isProcessing || isLoadingIntent}
                    className="w-full h-12 rounded-xl bg-[#6E1E2A] hover:bg-[#581822] text-white text-[14px] font-bold transition-all shadow-[3px_3px_0_#E8A838] active:translate-x-0.5 active:translate-y-0.5 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 cursor-pointer"
                  >
                    {isProcessing ? (
                      <>
                        <Loader2 size={18} className="animate-spin" />
                        <span>Processing Payment with Stripe…</span>
                      </>
                    ) : (
                      <>
                        <Lock size={15} />
                        <span>Authorize and Pay {formattedTotal}</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>

            {/* Right Column: Order Summary & Guarantee (5 cols) */}
            <div className="lg:col-span-5 p-5 sm:p-6 bg-[#FAF8F5] flex flex-col justify-between space-y-4">
              <div className="space-y-3.5">
                <span className="text-[11px] font-extrabold uppercase tracking-widest text-[#777] block">
                  Reservation Summary
                </span>

                {/* Accommodation Card */}
                <div className="flex gap-3 items-start bg-white p-3 rounded-2xl border border-[#E8E4DE] shadow-2xs">
                  <img
                    src={photo}
                    alt={accommodation.title || 'Accommodation'}
                    className="w-16 h-16 rounded-xl object-cover shrink-0 border border-[#E8E4DE]"
                  />
                  <div className="min-w-0 flex-1">
                    <h4 className="text-[13px] font-bold text-[#1E1E1E] leading-snug line-clamp-2">
                      {accommodation.title}
                    </h4>
                    <p className="text-[11px] text-[#777] mt-0.5 truncate">
                      {accommodation.city}, {accommodation.country}
                    </p>
                    <div className="flex items-center gap-2 mt-1.5">
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#6E1E2A] bg-[#6E1E2A]/10 px-2 py-0.5 rounded-md">
                        {accommodation.instantBook ? '⚡ Instant Book' : '📋 Request Approval'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Stay Details */}
                <div className="bg-white rounded-2xl border border-[#E8E4DE] p-3 space-y-2 text-[12px] shadow-2xs">
                  <div className="flex items-center justify-between text-[#555]">
                    <span className="flex items-center gap-1.5 font-medium">
                      <Calendar size={13} className="text-[#6E1E2A]" />
                      Dates
                    </span>
                    <span className="font-bold text-[#1E1E1E]">
                      {checkInDate} → {checkOutDate}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[#555]">
                    <span className="flex items-center gap-1.5 font-medium">
                      <Building2 size={13} className="text-[#6E1E2A]" />
                      Duration
                    </span>
                    <span className="font-bold text-[#1E1E1E]">
                      {nights} night{nights !== 1 ? 's' : ''}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[#555]">
                    <span className="flex items-center gap-1.5 font-medium">
                      <Users size={13} className="text-[#6E1E2A]" />
                      Guests
                    </span>
                    <span className="font-bold text-[#1E1E1E] text-right">
                      {formatGuestBreakdown({ adults, children, infants, pets, numberOfGuests })}
                    </span>
                  </div>
                </div>

                {/* Price Breakdown */}
                <div className="bg-white rounded-2xl border border-[#E8E4DE] p-3 space-y-2 text-[12px] shadow-2xs">
                  <div className="flex items-center justify-between text-[#555]">
                    <span>
                      ${Math.round(accommodation.pricePerNight)} × {nights} nights
                    </span>
                    <span className="font-medium text-[#1E1E1E]">{formattedSubtotal}</span>
                  </div>
                  {nonRefundable && (
                    <div className="flex items-center justify-between text-[#555]">
                      <span>Non-refundable discount (10%)</span>
                      <span className="font-semibold text-[#6E1E2A]">−{formattedDiscount}</span>
                    </div>
                  )}
                  {couponDiscountAmount > 0 && (
                    <div className="flex items-center justify-between text-emerald-800 bg-emerald-50/70 px-2 py-1 rounded-lg">
                      <span className="font-semibold">
                        Apology Promo{effectiveCouponCode ? ` (${effectiveCouponCode})` : ''} (-10%)
                      </span>
                      <span className="font-bold">−{formattedCouponDiscount}</span>
                    </div>
                  )}
                  <div className="flex items-center justify-between text-[#555]">
                    <span>Stayz Service Fee</span>
                    <span className="font-medium bg-[#FAFAF9] px-1.5 py-0.5 rounded">
                      Free
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[#555]">
                    <span>Occupancy taxes &amp; fees</span>
                    <span className="font-medium text-[#1E1E1E]">Included</span>
                  </div>
                  <div className="pt-2 border-t border-[#EFECE6] flex items-center justify-between">
                    <span className="text-[13px] font-black text-[#1E1E1E]">Total Due</span>
                    <span
                      className="text-[18px] font-black text-[#6E1E2A]"
                      style={{ fontFamily: 'var(--font-display)' }}
                    >
                      {formattedTotal}
                    </span>
                  </div>
                </div>
              </div>

              {/* Cancellation policy footer */}
              <div className="pt-2 border-t border-[#EFECE6]">
                <div className="flex items-start gap-2 text-[11px] text-[#666]">
                  <BadgeCheck size={14} className="text-[#6E1E2A] shrink-0 mt-0.5" />
                  <span>
                    {nonRefundable ? (
                      <>
                        <strong className="text-[#1E1E1E]">Non-refundable (-10%):</strong> No refund if cancelled.
                      </>
                    ) : (
                      <>
                        <strong className="text-[#1E1E1E]">
                          {CANCELLATION_POLICY_META[accommodation.cancellationPolicy || 'FLEXIBLE'].label} policy:
                        </strong>{' '}
                        {CANCELLATION_POLICY_META[accommodation.cancellationPolicy || 'FLEXIBLE'].shortDesc}
                      </>
                    )}
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}
