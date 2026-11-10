'use client';

import { PropertyType, AvailabilityWindow } from '@/types';
import { Home, Building2, Palmtree, Hotel, Sparkles } from 'lucide-react';
import { AddressAutocomplete, type AddressResult } from '@/components/map/address-autocomplete';

interface Step1DetailsProps {
  formData: {
    title: string;
    description: string;
    propertyType: PropertyType;
    address: string;
    city: string;
    postalCode: string;
    country: string;
    latitude?: number;
    longitude?: number;
    maxCapacity: number;
    pricePerNight: number;
    instantBook: boolean;
    minNights: number;
    maxNights: number;
    availabilityWindow: AvailabilityWindow;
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
          rows={3}
          value={formData.description}
          onChange={(e) => onChange({ description: e.target.value })}
          placeholder="Describe what makes your space special, the ambience, surroundings, and amenities..."
          className="w-full px-4 py-3 rounded-xl border border-stone-200 focus:outline-none focus:ring-2 focus:ring-burgundy/30 focus:border-burgundy text-sm"
        />
      </div>

      {/* Location fields */}
      <div className="space-y-3">
        <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider">
          Location <span className="text-rose-500">*</span>
        </label>
        {/* Address autocomplete */}
        <AddressAutocomplete
          placeholder="Search address, street, or city…"
          onSelect={(result: AddressResult) => {
            onChange({
              address: result.address,
              city: result.city,
              postalCode: result.postalCode,
              country: result.country,
              latitude: result.lat,
              longitude: result.lon,
            });
          }}
        />
        <p className="text-[11px] text-stone-400">
          Or fill in the fields manually below if the autocomplete doesn&apos;t find your address.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-1.5">
            Street Address <span className="text-rose-500">*</span>
          </label>
          <input
            type="text"
            required
            value={formData.address}
            onChange={(e) => onChange({ address: e.target.value })}
            placeholder="e.g. 14 Boulevard Mohammed VI"
            className="w-full px-4 py-3 rounded-xl border border-stone-200 focus:outline-none focus:ring-2 focus:ring-burgundy/30 focus:border-burgundy text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-1.5">
            City <span className="text-rose-500">*</span>
          </label>
          <input
            type="text"
            required
            value={formData.city}
            onChange={(e) => onChange({ city: e.target.value })}
            placeholder="e.g. Marrakech"
            className="w-full px-4 py-3 rounded-xl border border-stone-200 focus:outline-none focus:ring-2 focus:ring-burgundy/30 focus:border-burgundy text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-1.5">
            Postal Code
          </label>
          <input
            type="text"
            value={formData.postalCode}
            onChange={(e) => onChange({ postalCode: e.target.value })}
            placeholder="e.g. 40000"
            className="w-full px-4 py-3 rounded-xl border border-stone-200 focus:outline-none focus:ring-2 focus:ring-burgundy/30 focus:border-burgundy text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-1.5">
            Country <span className="text-rose-500">*</span>
          </label>
          <input
            type="text"
            required
            value={formData.country}
            onChange={(e) => onChange({ country: e.target.value })}
            placeholder="e.g. Morocco"
            className="w-full px-4 py-3 rounded-xl border border-stone-200 focus:outline-none focus:ring-2 focus:ring-burgundy/30 focus:border-burgundy text-sm"
          />
        </div>
      </div>

      {/* Capacity & Price */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-stone-100">
        <div>
          <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-1.5">
            Max Guests Capacity <span className="text-rose-500">*</span>
          </label>
          <input
            type="number"
            min={1}
            max={30}
            required
            value={formData.maxCapacity}
            onChange={(e) => onChange({ maxCapacity: Number(e.target.value) || 1 })}
            className="w-full px-4 py-3 rounded-xl border border-stone-200 focus:outline-none focus:ring-2 focus:ring-burgundy/30 focus:border-burgundy text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-1.5">
            Price per Night ($) <span className="text-rose-500">*</span>
          </label>
          <div className="relative">
            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-stone-400 font-semibold">$</span>
            <input
              type="number"
              min={1}
              step={0.01}
              required
              value={formData.pricePerNight}
              onChange={(e) => onChange({ pricePerNight: Number(e.target.value) || 0 })}
              className="w-full pl-8 pr-4 py-3 rounded-xl border border-stone-200 focus:outline-none focus:ring-2 focus:ring-burgundy/30 focus:border-burgundy text-sm"
            />
          </div>
        </div>
      </div>

      {/* Nights limits & Instant Book */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
            <Sparkles className="w-4 h-4 text-gold" />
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
    </div>
  );
}
