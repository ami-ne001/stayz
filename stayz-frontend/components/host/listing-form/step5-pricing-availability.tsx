'use client';

import { AvailabilityWindow, CancellationPolicy, CANCELLATION_POLICY_META } from '@/types';
import { Calendar, CalendarOff, Zap, DollarSign, Clock, PawPrint, CigaretteOff, PartyPopper, Shield, Tag } from 'lucide-react';

interface Step5PricingAvailabilityProps {
  formData: {
    pricePerNight: number;
    minNights: number;
    maxNights: number;
    instantBook: boolean;
    petsAllowed: boolean;
    smokingAllowed: boolean;
    eventsAllowed: boolean;
    checkInTime: string;
    checkOutTime: string;
    additionalRules: string;
    cancellationPolicy: CancellationPolicy;
    nonRefundableOptionEnabled: boolean;
    advanceNoticeDays: number;
    availabilityWindow: AvailabilityWindow;
  };
  onChange: (updates: Partial<Step5PricingAvailabilityProps['formData']>) => void;
}

const TIME_OPTIONS = [
  '08:00', '09:00', '10:00', '11:00', '12:00', '13:00', '14:00',
  '15:00', '16:00', '17:00', '18:00', '19:00', '20:00', '21:00', '22:00',
];

const AVAILABILITY_WINDOWS: { value: AvailabilityWindow; label: string; desc: string }[] = [
  { value: 'MONTHS_3', label: '3 Months Ahead', desc: 'Guests can book up to 90 days in advance' },
  { value: 'MONTHS_6', label: '6 Months Ahead', desc: 'Guests can book up to 180 days in advance' },
  { value: 'MONTHS_9', label: '9 Months Ahead', desc: 'Guests can book up to 270 days in advance' },
  { value: 'MONTHS_12', label: '12 Months Ahead', desc: 'Full year calendar open for reservations' },
  {
    value: 'UNAVAILABLE_BY_DEFAULT',
    label: 'Unavailable by default',
    desc: 'All dates blocked by default. You manually open specific dates for booking',
  },
];

export function Step5PricingAvailability({ formData, onChange }: Step5PricingAvailabilityProps) {
  const nightlyRate = Math.max(0, formData.pricePerNight || 0);
  const platformFee = nightlyRate * 0.1;
  const hostPayout = nightlyRate - platformFee;
  const discountedGuestRate = nightlyRate * 0.9;
  const discountedHostPayout = discountedGuestRate * 0.9;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-display font-bold text-charcoal">Pricing & Availability</h2>
        <p className="text-xs text-stone-500 mt-0.5">
          Set your nightly rates, stay limits, and calendar booking window
        </p>
      </div>

      {/* Nightly Price & Stay Limits */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
          <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-1.5">
            Price per Night ($) <span className="text-rose-500">*</span>
          </label>
          <div className="relative">
            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-stone-400 font-semibold">$</span>
            <input
              type="number"
              min={1}
              step={1}
              required
              value={formData.pricePerNight}
              onChange={(e) => onChange({ pricePerNight: Number(e.target.value) || 0 })}
              className="w-full pl-8 pr-4 py-3 rounded-xl border border-stone-200 focus:outline-none focus:ring-2 focus:ring-burgundy/30 focus:border-burgundy text-sm font-semibold"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-1.5">
            Minimum Nights
          </label>
          <input
            type="number"
            min={1}
            value={formData.minNights}
            onChange={(e) => onChange({ minNights: Number(e.target.value) || 1 })}
            className="w-full px-4 py-3 rounded-xl border border-stone-200 focus:outline-none focus:ring-2 focus:ring-burgundy/30 focus:border-burgundy text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-1.5">
            Maximum Nights <span className="text-rose-500">*</span>
          </label>
          <input
            type="number"
            min={1}
            required
            value={formData.maxNights}
            onChange={(e) => onChange({ maxNights: Number(e.target.value) || 30 })}
            className="w-full px-4 py-3 rounded-xl border border-stone-200 focus:outline-none focus:ring-2 focus:ring-burgundy/30 focus:border-burgundy text-sm"
          />
        </div>
      </div>

      {/* Host Earnings Preview (Minimalist) */}
      <div className="p-4 rounded-2xl bg-stone-50/70 border border-stone-200 space-y-2.5">
        <div className="flex items-center justify-between text-xs">
          <span className="font-semibold text-charcoal">Host Payout Breakdown</span>
          <span className="text-[11px] text-stone-400">Per night · 10% Stayz fee</span>
        </div>
        <div className="grid grid-cols-3 gap-3 text-xs">
          <div className="bg-white rounded-xl px-3 py-2 border border-stone-200/80">
            <span className="text-[10px] uppercase tracking-wider text-stone-400 font-medium block">
              Guest Pays
            </span>
            <span className="text-sm font-semibold text-charcoal tabular-nums">
              ${nightlyRate.toFixed(2)}
            </span>
          </div>
          <div className="bg-white rounded-xl px-3 py-2 border border-stone-200/80">
            <span className="text-[10px] uppercase tracking-wider text-stone-400 font-medium block">
              Stayz Fee (10%)
            </span>
            <span className="text-sm font-semibold text-stone-500 tabular-nums">
              −${platformFee.toFixed(2)}
            </span>
          </div>
          <div className="bg-white rounded-xl px-3 py-2 border border-stone-200/80">
            <span className="text-[10px] uppercase tracking-wider text-stone-500 font-semibold block">
              You Earn
            </span>
            <span className="text-sm font-display font-bold text-burgundy tabular-nums">
              ${hostPayout.toFixed(2)}
            </span>
          </div>
        </div>
        {formData.nonRefundableOptionEnabled && (
          <p className="text-[11px] text-stone-500">
            Non-refundable option (-10%): guest pays{' '}
            <strong className="text-charcoal">${discountedGuestRate.toFixed(2)}</strong> · you earn{' '}
            <strong className="text-charcoal">${discountedHostPayout.toFixed(2)}</strong>/night.
          </p>
        )}
      </div>

      {/* Instant Book Toggle */}
      <div className="flex items-center justify-between p-4 rounded-2xl bg-stone-50 border border-stone-200">
        <div>
          <div className="flex items-center gap-1.5 text-sm font-bold text-charcoal">
            <Zap className="w-4 h-4 text-gold fill-gold" />
            Instant Booking
          </div>
          <p className="text-xs text-stone-500 mt-0.5">
            Allow guests to book immediately without waiting for host confirmation
          </p>
        </div>
        <button
          type="button"
          onClick={() => onChange({ instantBook: !formData.instantBook })}
          className={`w-12 h-6 rounded-full p-1 transition-colors cursor-pointer ${
            formData.instantBook ? 'bg-burgundy' : 'bg-stone-300'
          }`}
        >
          <div
            className={`w-4 h-4 rounded-full bg-white transition-transform ${
              formData.instantBook ? 'translate-x-6' : 'translate-x-0'
            }`}
          />
        </button>
      </div>

      {/* Cancellation Policy & Non-Refundable Option */}
      <div className="space-y-3 pt-2 border-t border-stone-100">
        <label className="flex items-center gap-1.5 text-xs font-semibold text-stone-700 uppercase tracking-wider">
          <Shield className="w-3.5 h-3.5 text-burgundy" />
          Cancellation Policy
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {(['FLEXIBLE', 'MODERATE', 'STRICT'] as CancellationPolicy[]).map((policy) => {
            const meta = CANCELLATION_POLICY_META[policy];
            const isSelected = formData.cancellationPolicy === policy;
            return (
              <button
                key={policy}
                type="button"
                onClick={() => onChange({ cancellationPolicy: policy })}
                className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
                  isSelected
                    ? 'border-burgundy bg-burgundy/5 shadow-xs'
                    : 'border-stone-200 bg-white hover:border-stone-300'
                }`}
              >
                <div className={`text-xs font-bold ${isSelected ? 'text-burgundy' : 'text-charcoal'}`}>
                  {meta.label}
                </div>
                <div className="text-[11px] text-stone-500 mt-1 leading-snug">{meta.shortDesc}</div>
              </button>
            );
          })}
        </div>

        {/* Non-Refundable 10% Discount Option */}
        <div className="flex items-center justify-between p-4 rounded-2xl bg-stone-50 border border-stone-200">
          <div>
            <div className="flex items-center gap-1.5 text-sm font-bold text-charcoal">
              <Tag className="w-4 h-4 text-burgundy" />
              Offer Non-Refundable Option (10% Off)
            </div>
            <p className="text-xs text-stone-500 mt-0.5">
              Let guests book at 10% off in exchange for no refund if they cancel
            </p>
          </div>
          <button
            type="button"
            onClick={() => onChange({ nonRefundableOptionEnabled: !formData.nonRefundableOptionEnabled })}
            className={`w-12 h-6 rounded-full p-1 transition-colors cursor-pointer shrink-0 ${
              formData.nonRefundableOptionEnabled ? 'bg-burgundy' : 'bg-stone-300'
            }`}
          >
            <div
              className={`w-4 h-4 rounded-full bg-white transition-transform ${
                formData.nonRefundableOptionEnabled ? 'translate-x-6' : 'translate-x-0'
              }`}
            />
          </button>
        </div>
      </div>

      {/* Pets Allowed Toggle */}
      <div className="space-y-3 pt-2 border-t border-stone-100">
        <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider">
          Check-in, Check-out &amp; House Rules
        </label>

        {/* Check-in / Check-out Times */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-1.5">
              Check-in After
            </label>
            <select
              value={formData.checkInTime}
              onChange={(e) => onChange({ checkInTime: e.target.value })}
              className="w-full px-4 py-2.5 rounded-xl border border-stone-200 bg-white focus:outline-none focus:ring-2 focus:ring-burgundy/30 focus:border-burgundy text-sm font-medium cursor-pointer"
            >
              {TIME_OPTIONS.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-1.5">
              Check-out Before
            </label>
            <select
              value={formData.checkOutTime}
              onChange={(e) => onChange({ checkOutTime: e.target.value })}
              className="w-full px-4 py-2.5 rounded-xl border border-stone-200 bg-white focus:outline-none focus:ring-2 focus:ring-burgundy/30 focus:border-burgundy text-sm font-medium cursor-pointer"
            >
              {TIME_OPTIONS.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Pets Allowed */}
        <div className="flex items-center justify-between p-4 rounded-2xl bg-stone-50 border border-stone-200">
          <div>
            <div className="flex items-center gap-1.5 text-sm font-bold text-charcoal">
              <PawPrint className="w-4 h-4 text-burgundy" />
              Pets Allowed
            </div>
            <p className="text-xs text-stone-500 mt-0.5">
              Allow guests to bring pet animals to your property
            </p>
          </div>
          <button
            type="button"
            onClick={() => onChange({ petsAllowed: !formData.petsAllowed })}
            className={`w-12 h-6 rounded-full p-1 transition-colors cursor-pointer ${
              formData.petsAllowed ? 'bg-burgundy' : 'bg-stone-300'
            }`}
          >
            <div
              className={`w-4 h-4 rounded-full bg-white transition-transform ${
                formData.petsAllowed ? 'translate-x-6' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        {/* Smoking Allowed */}
        <div className="flex items-center justify-between p-4 rounded-2xl bg-stone-50 border border-stone-200">
          <div>
            <div className="flex items-center gap-1.5 text-sm font-bold text-charcoal">
              <CigaretteOff className="w-4 h-4 text-burgundy" />
              Smoking Allowed
            </div>
            <p className="text-xs text-stone-500 mt-0.5">
              Permit smoking inside or in designated areas
            </p>
          </div>
          <button
            type="button"
            onClick={() => onChange({ smokingAllowed: !formData.smokingAllowed })}
            className={`w-12 h-6 rounded-full p-1 transition-colors cursor-pointer ${
              formData.smokingAllowed ? 'bg-burgundy' : 'bg-stone-300'
            }`}
          >
            <div
              className={`w-4 h-4 rounded-full bg-white transition-transform ${
                formData.smokingAllowed ? 'translate-x-6' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        {/* Events / Parties Allowed */}
        <div className="flex items-center justify-between p-4 rounded-2xl bg-stone-50 border border-stone-200">
          <div>
            <div className="flex items-center gap-1.5 text-sm font-bold text-charcoal">
              <PartyPopper className="w-4 h-4 text-burgundy" />
              Events &amp; Parties Allowed
            </div>
            <p className="text-xs text-stone-500 mt-0.5">
              Allow gatherings, celebrations, or small events
            </p>
          </div>
          <button
            type="button"
            onClick={() => onChange({ eventsAllowed: !formData.eventsAllowed })}
            className={`w-12 h-6 rounded-full p-1 transition-colors cursor-pointer ${
              formData.eventsAllowed ? 'bg-burgundy' : 'bg-stone-300'
            }`}
          >
            <div
              className={`w-4 h-4 rounded-full bg-white transition-transform ${
                formData.eventsAllowed ? 'translate-x-6' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        {/* Additional House Rules */}
        <div>
          <label className="block text-xs font-semibold text-stone-600 mb-1.5">
            Additional House Rules (optional)
          </label>
          <textarea
            rows={2}
            value={formData.additionalRules}
            maxLength={500}
            onChange={(e) => onChange({ additionalRules: e.target.value })}
            placeholder="e.g. Quiet hours after 10 PM, please remove shoes indoors..."
            className="w-full px-4 py-2.5 rounded-xl border border-stone-200 focus:outline-none focus:ring-2 focus:ring-burgundy/30 focus:border-burgundy text-xs leading-relaxed"
          />
        </div>
      </div>

      {/* Booking Horizon (Availability Window) */}
      <div className="pt-2 border-t border-stone-100">
        <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-2">
          Booking Horizon (Availability Window) <span className="text-rose-500">*</span>
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {AVAILABILITY_WINDOWS.map(({ value, label, desc }) => {
            const isSelected = formData.availabilityWindow === value;
            const isFullWidth = value === 'UNAVAILABLE_BY_DEFAULT';
            return (
              <button
                key={value}
                type="button"
                onClick={() => onChange({ availabilityWindow: value })}
                className={`p-4 rounded-2xl border text-left transition-all cursor-pointer ${
                  isFullWidth ? 'sm:col-span-2' : ''
                } ${
                  isSelected
                    ? 'border-burgundy bg-burgundy/5 text-burgundy shadow-sm'
                    : 'border-stone-200 bg-white text-stone-700 hover:border-stone-300'
                }`}
              >
                <div className="flex items-center gap-2">
                  {value === 'UNAVAILABLE_BY_DEFAULT' ? (
                    <CalendarOff className={`w-4 h-4 ${isSelected ? 'text-burgundy' : 'text-stone-400'}`} />
                  ) : (
                    <Calendar className={`w-4 h-4 ${isSelected ? 'text-burgundy' : 'text-stone-400'}`} />
                  )}
                  <span className="font-semibold text-sm">{label}</span>
                </div>
                <p className="text-xs text-stone-500 mt-1 pl-6">{desc}</p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Advance Notice Days */}
      <div className="pt-2 border-t border-stone-100">
        <div className="flex items-center justify-between mb-2">
          <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider">
            Advance Notice Required (Days)
          </label>
          <span className="text-xs font-bold text-burgundy bg-burgundy/10 px-2.5 py-1 rounded-full">
            {formData.advanceNoticeDays === 0
              ? 'Same day booking allowed'
              : `${formData.advanceNoticeDays} day${formData.advanceNoticeDays > 1 ? 's' : ''} notice`}
          </span>
        </div>

        <input
          type="range"
          min={0}
          max={14}
          step={1}
          value={formData.advanceNoticeDays}
          onChange={(e) => onChange({ advanceNoticeDays: Number(e.target.value) })}
          className="w-full accent-burgundy cursor-pointer"
        />

        <div className="flex justify-between text-[11px] text-stone-400 mt-1">
          <span>0 (Same day)</span>
          <span>3 days</span>
          <span>7 days</span>
          <span>14 days</span>
        </div>
      </div>
    </div>
  );
}

