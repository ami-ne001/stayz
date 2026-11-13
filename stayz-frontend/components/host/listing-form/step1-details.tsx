'use client';

import { PropertyType } from '@/types';
import { Home, Building2, Palmtree, Hotel, Users } from 'lucide-react';

interface Step1DetailsProps {
  formData: {
    title: string;
    description: string;
    propertyType: PropertyType;
    maxCapacity: number;
  };
  onChange: (updates: Partial<Step1DetailsProps['formData']>) => void;
}

const PROPERTY_TYPES: { type: PropertyType; label: string; icon: any }[] = [
  { type: 'APARTMENT', label: 'Apartment', icon: Building2 },
  { type: 'HOUSE', label: 'House', icon: Home },
  { type: 'VILLA', label: 'Villa', icon: Palmtree },
  { type: 'STUDIO', label: 'Studio', icon: Hotel },
];

export function Step1Details({ formData, onChange }: Step1DetailsProps) {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-display font-bold text-charcoal">Property Details</h2>
        <p className="text-xs text-stone-500 mt-0.5">
          Provide basic details and the type of stay you offer
        </p>
      </div>

      {/* Title */}
      <div>
        <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-1.5">
          Listing Title <span className="text-rose-500">*</span>
        </label>
        <input
          type="text"
          required
          value={formData.title}
          onChange={(e) => onChange({ title: e.target.value })}
          placeholder="e.g. Modern Sunset Luxury Villa in Palmeraie"
          className="w-full px-4 py-3 rounded-xl border border-stone-200 focus:outline-none focus:ring-2 focus:ring-burgundy/30 focus:border-burgundy text-sm"
        />
      </div>

      {/* Property Type Radio Chips */}
      <div>
        <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-2">
          Property Type <span className="text-rose-500">*</span>
        </label>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {PROPERTY_TYPES.map(({ type, label, icon: Icon }) => {
            const isSelected = formData.propertyType === type;
            return (
              <button
                key={type}
                type="button"
                onClick={() => onChange({ propertyType: type })}
                className={`p-3.5 rounded-2xl border flex flex-col items-center justify-center gap-2 transition-all cursor-pointer ${
                  isSelected
                    ? 'border-burgundy bg-burgundy/5 text-burgundy font-semibold shadow-sm'
                    : 'border-stone-200 bg-white text-stone-600 hover:border-stone-300'
                }`}
              >
                <Icon className={`w-5 h-5 ${isSelected ? 'text-burgundy' : 'text-stone-400'}`} />
                <span className="text-xs">{label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Description */}
      <div>
        <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-1.5">
          Description
        </label>
        <textarea
          rows={4}
          value={formData.description}
          onChange={(e) => onChange({ description: e.target.value })}
          placeholder="Describe what makes your space special, the ambience, surroundings, and amenities..."
          className="w-full px-4 py-3 rounded-xl border border-stone-200 focus:outline-none focus:ring-2 focus:ring-burgundy/30 focus:border-burgundy text-sm leading-relaxed"
        />
      </div>

      {/* Max Capacity */}
      <div className="pt-2 border-t border-stone-100">
        <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-1.5">
          Max Guests Capacity <span className="text-rose-500">*</span>
        </label>
        <div className="relative max-w-xs">
          <span className="absolute left-4 top-1/2 -translate-y-1/2 text-stone-400">
            <Users className="w-4 h-4 text-[#6E1E2A]" />
          </span>
          <input
            type="number"
            min={1}
            max={30}
            required
            value={formData.maxCapacity}
            onChange={(e) => onChange({ maxCapacity: Number(e.target.value) || 1 })}
            className="w-full pl-11 pr-4 py-3 rounded-xl border border-stone-200 focus:outline-none focus:ring-2 focus:ring-burgundy/30 focus:border-burgundy text-sm font-medium"
          />
        </div>
        <p className="text-xs text-stone-500 mt-1.5">
          Specify the maximum number of guests who can comfortably stay.
        </p>
      </div>
    </div>
  );
}
