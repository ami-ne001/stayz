'use client';

import { AvailabilityWindow } from '@/types';
import { Calendar, CalendarOff, Zap, DollarSign, Clock, PawPrint } from 'lucide-react';

interface Step5PricingAvailabilityProps {
  formData: {
    pricePerNight: number;
    minNights: number;
    maxNights: number;
    instantBook: boolean;
    petsAllowed: boolean;
    advanceNoticeDays: number;
    availabilityWindow: AvailabilityWindow;
  };
  onChange: (updates: Partial<Step5PricingAvailabilityProps['formData']>) => void;
}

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

      {/* Pets Allowed Toggle */}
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

