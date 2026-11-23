'use client';

import { useState, useCallback } from 'react';
import dynamic from 'next/dynamic';
import {
  MapPin,
  Lock,
  Loader2,
  CheckCircle2,
  LocateFixed,
} from 'lucide-react';
import {
  nominatimReverse,
  extractCity,
  extractStreetAddress,
} from '@/lib/nominatim';
import { toast } from 'sonner';

const LocationPickerMap = dynamic(
  () => import('@/components/map/location-picker-map').then((m) => m.LocationPickerMap),
  {
    ssr: false,
    loading: () => (
      <div className="w-full h-80 sm:h-96 rounded-2xl bg-stone-100 animate-pulse flex flex-col items-center justify-center text-stone-400 gap-2 border border-stone-200">
        <Loader2 className="w-6 h-6 animate-spin text-burgundy" />
        <span className="text-xs font-medium">Loading interactive map...</span>
      </div>
    ),
  }
);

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
  const [isLocating, setIsLocating] = useState(false);
  const [isGeocoding, setIsGeocoding] = useState(false);
  const [flyTrigger, setFlyTrigger] = useState(0);

  const hasPin = formData.latitude != null && formData.longitude != null;

  // Handle coordinates selection from map click or drag
  const handleLocationSelect = useCallback(
    async ({ lat, lon }: { lat: number; lon: number }) => {
      // Immediately save coords
      onChange({ latitude: lat, longitude: lon });
      setIsGeocoding(true);

      try {
        const place = await nominatimReverse(lat, lon);
        if (place) {
          const resolvedCity = extractCity(place);
          const resolvedCountry = place.address.country || '';
          const resolvedStreet = extractStreetAddress(place);
          const resolvedPostalCode = place.address.postcode || '';

          onChange({
            latitude: lat,
            longitude: lon,
            city: resolvedCity || formData.city,
            country: resolvedCountry || formData.country,
            postalCode: resolvedPostalCode || formData.postalCode,
            // Prefill street address if currently empty
            address: formData.address.trim() ? formData.address : resolvedStreet,
          });
        }
      } catch (err) {
        console.error('Reverse geocoding error:', err);
      } finally {
        setIsGeocoding(false);
      }
    },
    [formData.address, formData.city, formData.country, formData.postalCode, onChange]
  );

  // Browser Geolocation (Use my location)
  const handleLocateMe = () => {
    if (!navigator.geolocation) {
      toast.error('Geolocation is not supported by your browser.');
      return;
    }

    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setIsLocating(false);
        const lat = pos.coords.latitude;
        const lon = pos.coords.longitude;
        handleLocationSelect({ lat, lon });
        setFlyTrigger((prev) => prev + 1);
        toast.success('Found your location and redirected the map!');
      },
      (err) => {
        setIsLocating(false);
        if (err.code === 1) {
          toast.error('Location permission denied. Please enable location access.');
        } else {
          toast.error('Unable to retrieve your current location.');
        }
      },
      { timeout: 10000, enableHighAccuracy: true }
    );
  };

  return (
    <div className="space-y-6">
      {/* Title & Description */}
      <div>
        <h2 className="text-xl font-display font-bold text-charcoal">Property Location</h2>
        <p className="text-xs text-stone-500 mt-0.5">
          Choose your exact location on the map. City and Country are verified from your pin to guarantee search integrity.
        </p>
      </div>

      {/* ── Interactive Map Box ── */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-3">
          <div>
            <label className="text-xs font-semibold text-stone-700 uppercase tracking-wider flex items-center gap-1.5">
              <span>Pin Location on Map</span>
              <span className="text-rose-500">*</span>
            </label>
            <p className="text-[11px] text-stone-400 mt-0.5">
              Click anywhere on the map or drag the pin to place
            </p>
          </div>

          <button
            type="button"
            disabled={isLocating}
            onClick={handleLocateMe}
            className="px-3.5 py-2 rounded-xl border border-stone-200 hover:border-stone-300 hover:bg-stone-50 text-stone-700 text-xs font-semibold transition-colors flex items-center justify-center gap-1.5 cursor-pointer shrink-0 shadow-2xs"
            title="Use my current GPS location"
          >
            {isLocating ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin text-burgundy" />
            ) : (
              <LocateFixed className="w-3.5 h-3.5 text-burgundy" />
            )}
            <span>Use my location</span>
          </button>
        </div>

        {/* Map Container */}
        <div className="overflow-hidden rounded-2xl border border-stone-200 shadow-xs relative">
          <LocationPickerMap
            latitude={formData.latitude}
            longitude={formData.longitude}
            onLocationSelect={handleLocationSelect}
            flyTrigger={flyTrigger}
            className="w-full h-80 sm:h-96"
          />

          {/* Map Guide Pill (Bottom Left Corner) */}
          <div className="absolute bottom-3 left-3 z-[400] max-w-[calc(100%-24px)] pointer-events-none">
            {hasPin ? (
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/95 backdrop-blur-xs border border-emerald-200 text-emerald-800 text-xs font-semibold shadow-sm">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span className="truncate">
                  {isGeocoding
                    ? 'Updating address from pin...'
                    : `Pin set at ${formData.city || 'Coordinates'} (${formData.latitude?.toFixed(4)}, ${formData.longitude?.toFixed(4)})`}
                </span>
              </div>
            ) : (
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/95 backdrop-blur-xs border border-amber-200 text-amber-900 text-xs font-semibold shadow-sm">
                <MapPin className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                <span>Click anywhere on the map to drop your pin</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ── Address Fields (City & Country Locked) ── */}
      <div className="pt-4 border-t border-stone-100 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-bold text-stone-700 uppercase tracking-wider">
            Address Details
          </h3>
          <span className="text-[11px] text-stone-400">
            City & Country are locked to your map pin
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Street Address — Fully Editable */}
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-1.5">
              Street / Building Address <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400">
                <MapPin className="w-4 h-4 text-[#6E1E2A]" />
              </span>
              <input
                type="text"
                required
                value={formData.address}
                onChange={(e) => onChange({ address: e.target.value })}
                placeholder="e.g. 14 Boulevard Mohammed VI, Apt 4B or Villa 12"
                className="w-full pl-10 pr-4 py-3 rounded-xl border border-stone-200 focus:outline-none focus:ring-2 focus:ring-burgundy/30 focus:border-burgundy text-sm bg-white"
              />
            </div>
            <p className="text-[11px] text-stone-400 mt-1">
              Building name, street, apartment or villa number. Only shared with confirmed guests.
            </p>
          </div>

          {/* City — Locked to Map Pin */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-semibold text-stone-700 uppercase tracking-wider">
                City <span className="text-rose-500">*</span>
              </label>
              <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-stone-400">
                <Lock className="w-2.5 h-2.5 text-stone-400" /> Locked to map
              </span>
            </div>
            <div className="relative">
              <input
                type="text"
                readOnly
                disabled
                value={
                  isGeocoding
                    ? 'Detecting city...'
                    : formData.city || 'Drop pin on map to detect'
                }
                className="w-full px-4 py-3 rounded-xl border border-stone-200 bg-stone-50/90 text-stone-700 font-semibold text-sm cursor-not-allowed select-none"
              />
              <Lock className="absolute right-3.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-stone-400" />
            </div>
            <p className="text-[11px] text-stone-400 mt-1">
              Automatically determined by where your pin sits on the map.
            </p>
          </div>

          {/* Country — Locked to Map Pin */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-semibold text-stone-700 uppercase tracking-wider">
                Country <span className="text-rose-500">*</span>
              </label>
              <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-stone-400">
                <Lock className="w-2.5 h-2.5 text-stone-400" /> Locked to map
              </span>
            </div>
            <div className="relative">
              <input
                type="text"
                readOnly
                disabled
                value={
                  isGeocoding
                    ? 'Detecting country...'
                    : formData.country || 'Drop pin on map to detect'
                }
                className="w-full px-4 py-3 rounded-xl border border-stone-200 bg-stone-50/90 text-stone-700 font-semibold text-sm cursor-not-allowed select-none"
              />
              <Lock className="absolute right-3.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-stone-400" />
            </div>
            <p className="text-[11px] text-stone-400 mt-1">
              Guarantees accurate currency and regional search filters.
            </p>
          </div>

          {/* Postal Code — Optional Editable */}
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-1.5">
              Postal Code <span className="text-stone-400 font-normal lowercase">(optional)</span>
            </label>
            <input
              type="text"
              value={formData.postalCode}
              onChange={(e) => onChange({ postalCode: e.target.value })}
              placeholder="e.g. 40000"
              className="w-full px-4 py-3 rounded-xl border border-stone-200 focus:outline-none focus:ring-2 focus:ring-burgundy/30 focus:border-burgundy text-sm bg-white"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
