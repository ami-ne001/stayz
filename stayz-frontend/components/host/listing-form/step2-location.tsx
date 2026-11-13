'use client';

import { MapPin, Navigation } from 'lucide-react';
import { AddressAutocomplete, type AddressResult } from '@/components/map/address-autocomplete';

interface Step2LocationProps {
  formData: {
    address: string;
    city: string;
    postalCode: string;
    country: string;
    latitude?: number;
    longitude?: number;
  };
  onChange: (updates: Partial<Step2LocationProps['formData']>) => void;
}

export function Step2Location({ formData, onChange }: Step2LocationProps) {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-display font-bold text-charcoal">Property Location</h2>
        <p className="text-xs text-stone-500 mt-0.5">
          Help travellers pinpoint your stay. Search for your address or enter it manually below.
        </p>
      </div>

      {/* Address Autocomplete & Map Pin Preview */}
      <div className="space-y-2.5">
        <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider">
          Search Address / Location <span className="text-rose-500">*</span>
        </label>
        <AddressAutocomplete
          placeholder="Search address, neighborhood, street, or city…"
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
          Selecting a search suggestion automatically sets your GPS map coordinates and location details.
        </p>
      </div>

      {/* Manual Input Fields */}
      <div className="pt-2 border-t border-stone-100">
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-bold text-stone-700 uppercase tracking-wider">
            Address Details
          </span>
          {formData.latitude != null && formData.longitude != null && (
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
              <Navigation className="w-3 h-3 text-emerald-600" />
              GPS Coords Verified ({formData.latitude.toFixed(4)}, {formData.longitude.toFixed(4)})
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-1.5">
              Street Address <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-stone-400">
                <MapPin className="w-4 h-4 text-[#6E1E2A]" />
              </span>
              <input
                type="text"
                required
                value={formData.address}
                onChange={(e) => onChange({ address: e.target.value })}
                placeholder="e.g. 14 Boulevard Mohammed VI"
                className="w-full pl-11 pr-4 py-3 rounded-xl border border-stone-200 focus:outline-none focus:ring-2 focus:ring-burgundy/30 focus:border-burgundy text-sm"
              />
            </div>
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

          <div className="sm:col-span-2">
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
      </div>
    </div>
  );
}

