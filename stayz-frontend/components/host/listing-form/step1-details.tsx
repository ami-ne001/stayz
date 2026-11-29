'use client';

import { PropertyType, SpaceType } from '@/types';
import {
  Home,
  Building2,
  Palmtree,
  Hotel,
  Users,
  DoorOpen,
  BedDouble,
  Bath,
  Plus,
  Minus,
} from 'lucide-react';

interface Step1DetailsProps {
  formData: {
    title: string;
    description: string;
    propertyType: PropertyType;
    spaceType: SpaceType;
    maxCapacity: number;
    bedrooms: number;
    beds: number;
    bathrooms: number;
  };
  onChange: (updates: Partial<Step1DetailsProps['formData']>) => void;
}

const PROPERTY_TYPES: { type: PropertyType; label: string; icon: typeof Home }[] = [
  { type: 'APARTMENT', label: 'Apartment', icon: Building2 },
  { type: 'HOUSE', label: 'House', icon: Home },
  { type: 'VILLA', label: 'Villa', icon: Palmtree },
  { type: 'STUDIO', label: 'Studio', icon: Hotel },
];

const SPACE_TYPES: { type: SpaceType; label: string; desc: string; icon: typeof Home }[] = [
  {
    type: 'ENTIRE_PLACE',
    label: 'Entire place',
    desc: 'Guests have the whole place to themselves',
    icon: Home,
  },
  {
    type: 'PRIVATE_ROOM',
    label: 'Private room',
    desc: 'A private room with shared common areas',
    icon: DoorOpen,
  },
  {
    type: 'SHARED_ROOM',
    label: 'Shared room',
    desc: 'A sleeping space shared with others',
    icon: Users,
  },
];

export function Step1Details({ formData, onChange }: Step1DetailsProps) {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-display font-bold text-charcoal">Property Details</h2>
        <p className="text-xs text-stone-500 mt-0.5">
          Provide basic details, space privacy, and room layout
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
                onClick={() =>
                  onChange({
                    propertyType: type,
                    ...(type === 'STUDIO' ? { bedrooms: 0 } : {}),
                  })
                }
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

      {/* Space / Privacy Type */}
      <div>
        <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-2">
          What kind of space will guests have? <span className="text-rose-500">*</span>
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {SPACE_TYPES.map(({ type, label, desc, icon: Icon }) => {
            const isSelected = formData.spaceType === type;
            return (
              <button
                key={type}
                type="button"
                onClick={() => onChange({ spaceType: type })}
                className={`p-3.5 rounded-2xl border text-left flex items-start gap-3 transition-all cursor-pointer ${
                  isSelected
                    ? 'border-burgundy bg-burgundy/5 text-burgundy shadow-sm'
                    : 'border-stone-200 bg-white text-stone-700 hover:border-stone-300'
                }`}
              >
                <div
                  className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                    isSelected ? 'bg-burgundy/10 text-burgundy' : 'bg-stone-100 text-stone-400'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-bold">{label}</div>
                  <div className="text-[11px] text-stone-500 mt-0.5 leading-snug">{desc}</div>
                </div>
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

      {/* Capacity & Room Layout */}
      <div className="pt-2 border-t border-stone-100">
        <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-3">
          Capacity &amp; Rooms <span className="text-rose-500">*</span>
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {/* Max Guests */}
          <div className="flex items-center justify-between p-3.5 rounded-2xl border border-stone-200 bg-stone-50/60">
            <div className="flex items-center gap-2.5">
              <Users className="w-4 h-4 text-burgundy shrink-0" />
              <div>
                <div className="text-xs font-bold text-charcoal">Guests</div>
                <div className="text-[11px] text-stone-500">Max capacity</div>
              </div>
            </div>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                disabled={formData.maxCapacity <= 1}
                onClick={() => onChange({ maxCapacity: Math.max(1, formData.maxCapacity - 1) })}
                className="w-7 h-7 rounded-full border border-stone-300 bg-white flex items-center justify-center text-stone-600 hover:border-burgundy hover:text-burgundy disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <span className="text-sm font-bold text-charcoal w-7 text-center tabular-nums">
                {formData.maxCapacity}
              </span>
              <button
                type="button"
                disabled={formData.maxCapacity >= 30}
                onClick={() => onChange({ maxCapacity: Math.min(30, formData.maxCapacity + 1) })}
                className="w-7 h-7 rounded-full border border-stone-300 bg-white flex items-center justify-center text-stone-600 hover:border-burgundy hover:text-burgundy disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Bedrooms */}
          <div className="flex items-center justify-between p-3.5 rounded-2xl border border-stone-200 bg-stone-50/60">
            <div className="flex items-center gap-2.5">
              <DoorOpen className="w-4 h-4 text-burgundy shrink-0" />
              <div>
                <div className="text-xs font-bold text-charcoal">Bedrooms</div>
                <div className="text-[11px] text-stone-500">0 for Studio</div>
              </div>
            </div>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                disabled={formData.bedrooms <= 0}
                onClick={() => onChange({ bedrooms: Math.max(0, formData.bedrooms - 1) })}
                className="w-7 h-7 rounded-full border border-stone-300 bg-white flex items-center justify-center text-stone-600 hover:border-burgundy hover:text-burgundy disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <span className="text-sm font-bold text-charcoal w-7 text-center tabular-nums">
                {formData.bedrooms}
              </span>
              <button
                type="button"
                disabled={formData.bedrooms >= 20}
                onClick={() => onChange({ bedrooms: Math.min(20, formData.bedrooms + 1) })}
                className="w-7 h-7 rounded-full border border-stone-300 bg-white flex items-center justify-center text-stone-600 hover:border-burgundy hover:text-burgundy disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Beds */}
          <div className="flex items-center justify-between p-3.5 rounded-2xl border border-stone-200 bg-stone-50/60">
            <div className="flex items-center gap-2.5">
              <BedDouble className="w-4 h-4 text-burgundy shrink-0" />
              <div>
                <div className="text-xs font-bold text-charcoal">Beds</div>
                <div className="text-[11px] text-stone-500">Total sleeping beds</div>
              </div>
            </div>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                disabled={formData.beds <= 1}
                onClick={() => onChange({ beds: Math.max(1, formData.beds - 1) })}
                className="w-7 h-7 rounded-full border border-stone-300 bg-white flex items-center justify-center text-stone-600 hover:border-burgundy hover:text-burgundy disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <span className="text-sm font-bold text-charcoal w-7 text-center tabular-nums">
                {formData.beds}
              </span>
              <button
                type="button"
                disabled={formData.beds >= 30}
                onClick={() => onChange({ beds: Math.min(30, formData.beds + 1) })}
                className="w-7 h-7 rounded-full border border-stone-300 bg-white flex items-center justify-center text-stone-600 hover:border-burgundy hover:text-burgundy disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Bathrooms */}
          <div className="flex items-center justify-between p-3.5 rounded-2xl border border-stone-200 bg-stone-50/60">
            <div className="flex items-center gap-2.5">
              <Bath className="w-4 h-4 text-burgundy shrink-0" />
              <div>
                <div className="text-xs font-bold text-charcoal">Bathrooms</div>
                <div className="text-[11px] text-stone-500">0.5 for half-bath</div>
              </div>
            </div>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                disabled={formData.bathrooms <= 0.5}
                onClick={() =>
                  onChange({ bathrooms: Math.max(0.5, Number((formData.bathrooms - 0.5).toFixed(1))) })
                }
                className="w-7 h-7 rounded-full border border-stone-300 bg-white flex items-center justify-center text-stone-600 hover:border-burgundy hover:text-burgundy disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <span className="text-sm font-bold text-charcoal w-7 text-center tabular-nums">
                {formData.bathrooms}
              </span>
              <button
                type="button"
                disabled={formData.bathrooms >= 20}
                onClick={() =>
                  onChange({ bathrooms: Math.min(20, Number((formData.bathrooms + 0.5).toFixed(1))) })
                }
                className="w-7 h-7 rounded-full border border-stone-300 bg-white flex items-center justify-center text-stone-600 hover:border-burgundy hover:text-burgundy disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
