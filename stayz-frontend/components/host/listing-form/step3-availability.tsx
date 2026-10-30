'use client';

import { AvailabilityWindow } from '@/types';
import { Calendar, CalendarOff, Info, Clock } from 'lucide-react';

interface Step3AvailabilityProps {
  formData: {
    advanceNoticeDays: number;
    availabilityWindow: AvailabilityWindow;
  };
  onChange: (updates: Partial<Step3AvailabilityProps['formData']>) => void;
}

const AVAILABILITY_WINDOWS: { value: AvailabilityWindow; label: string; desc: string }[] = [
  { value: 'MONTHS_3', label: '3 Months Ahead', desc: 'Guests can book up to 90 days in advance' },
  { value: 'MONTHS_6', label: '6 Months Ahead', desc: 'Guests can book up to 180 days in advance' },
  { value: 'MONTHS_9', label: '9 Months Ahead', desc: 'Guests can book up to 270 days in advance' },
  { value: 'MONTHS_12', label: '12 Months Ahead', desc: 'Full year calendar open for reservations' },
  {
    value: 'UNAVAILABLE_BY_DEFAULT',
    label: 'Unavailable by default',
    desc: 'All dates are blocked by default. You manually choose and open specific dates for booking',
  },
];

export function Step3Availability({ formData, onChange }: Step3AvailabilityProps) {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-display font-bold text-charcoal">Availability & Calendar Rules</h2>
        <p className="text-xs text-stone-500 mt-0.5">
          Configure how far in advance travellers can find and reserve your property
        </p>
      </div>

      {/* Availability Window Selection */}
      <div>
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

      {/* Info Callout */}
      <div className="p-4 rounded-2xl bg-stone-50 border border-stone-200 flex items-start gap-3">
        <Info className="w-5 h-5 text-burgundy shrink-0 mt-0.5" />
        <div className="text-xs text-stone-600 leading-relaxed">
          <strong className="text-charcoal block mb-0.5">
            {formData.availabilityWindow === 'UNAVAILABLE_BY_DEFAULT'
              ? 'Unavailable by default mode:'
              : 'Rolling availability mode:'}
          </strong>
          {formData.availabilityWindow === 'UNAVAILABLE_BY_DEFAULT'
            ? 'All dates on your calendar will start blocked. You will be able to manually open specific dates or seasons for booking in your Calendar management page.'
            : 'Your calendar automatically opens for bookings within your selected horizon. You can block out specific dates or custom periods anytime in your Calendar management page.'}
        </div>
      </div>
    </div>
  );
}
