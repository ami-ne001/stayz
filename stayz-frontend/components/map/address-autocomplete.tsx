'use client';

import dynamic from 'next/dynamic';
import { useState, useRef, useEffect, useCallback } from 'react';
import { Search, MapPin, Loader2, X } from 'lucide-react';
import { nominatimSearch, extractCity, type NominatimPlace } from '@/lib/nominatim';

const LeafletMap = dynamic(
  () => import('@/components/map/leaflet-map').then((m) => m.LeafletMap),
  { ssr: false, loading: () => <div className="w-full h-48 rounded-xl bg-stone-100 animate-pulse" /> }
);

export interface AddressResult {
  address: string;
  city: string;
  postalCode: string;
  country: string;
  lat: number;
  lon: number;
}

interface AddressAutocompleteProps {
  onSelect: (result: AddressResult) => void;
  placeholder?: string;
}

function debounce<T extends (...args: any[]) => void>(fn: T, ms: number) {
  let timer: ReturnType<typeof setTimeout>;
  return (...args: Parameters<T>) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), ms);
  };
}

export function AddressAutocomplete({
  onSelect,
  placeholder = 'Search address or city…',
}: AddressAutocompleteProps) {
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState<NominatimPlace[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [selected, setSelected] = useState<AddressResult | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const fetchSuggestions = useCallback(
    debounce(async (q: string) => {
      if (q.trim().length < 3) {
        setSuggestions([]);
        setIsLoading(false);
        return;
      }
      setIsLoading(true);
      const results = await nominatimSearch(q, 6);
      setSuggestions(results);
      setIsLoading(false);
      setIsOpen(true);
    }, 350),
    []
  );

  useEffect(() => {
    fetchSuggestions(query);
  }, [query, fetchSuggestions]);

  // Close on outside click
  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  const handleSelect = (place: NominatimPlace) => {
    const a = place.address;
    const streetParts = [a.house_number, a.road].filter(Boolean);
    const result: AddressResult = {
      address: streetParts.join(' ') || place.display_name.split(',')[0],
      city: extractCity(place),
      postalCode: a.postcode || '',
      country: a.country || '',
      lat: parseFloat(place.lat),
      lon: parseFloat(place.lon),
    };
    setSelected(result);
    setQuery(place.display_name);
    setIsOpen(false);
    setSuggestions([]);
    onSelect(result);
  };

  const handleClear = () => {
    setQuery('');
    setSelected(null);
    setSuggestions([]);
    setIsOpen(false);
  };

  return (
    <div className="space-y-3">
      <div ref={containerRef} className="relative">
        {/* Input */}
        <div className="relative flex items-center">
          <Search className="absolute left-3.5 w-4 h-4 text-stone-400 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelected(null);
            }}
            onFocus={() => suggestions.length > 0 && setIsOpen(true)}
            placeholder={placeholder}
            className="w-full pl-10 pr-9 py-3 rounded-xl border border-stone-200 focus:outline-none focus:ring-2 focus:ring-burgundy/30 focus:border-burgundy text-sm"
          />
          {isLoading ? (
            <Loader2 className="absolute right-3.5 w-4 h-4 text-stone-400 animate-spin" />
          ) : query ? (
            <button
              type="button"
              onClick={handleClear}
              className="absolute right-3.5 w-4 h-4 text-stone-400 hover:text-stone-600 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          ) : null}
        </div>

        {/* Dropdown */}
        {isOpen && suggestions.length > 0 && (
          <div className="absolute top-[calc(100%+6px)] left-0 right-0 bg-white border border-stone-200 rounded-xl shadow-xl z-50 overflow-hidden">
            {suggestions.map((place) => {
              const city = extractCity(place);
              const country = place.address.country || '';
              const label = place.display_name.split(',')[0];
              return (
                <button
                  key={place.place_id}
                  type="button"
                  onClick={() => handleSelect(place)}
                  className="w-full flex items-start gap-3 px-4 py-3 hover:bg-stone-50 text-left transition-colors border-b border-stone-100 last:border-0"
                >
                  <MapPin className="w-4 h-4 text-[#6E1E2A] shrink-0 mt-0.5" />
                  <div>
                    <div className="text-sm font-semibold text-stone-800">{label}</div>
                    <div className="text-xs text-stone-500">
                      {[city, country].filter(Boolean).join(', ')}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Mini confirmation map */}
      {selected && (
        <div className="rounded-xl overflow-hidden border border-stone-200">
          <LeafletMap
            center={[selected.lat, selected.lon]}
            zoom={15}
            markers={[{ lat: selected.lat, lon: selected.lon }]}
            className="w-full h-48"
            scrollWheelZoom={false}
          />
          <div className="px-3 py-2 bg-stone-50 text-xs text-stone-500 flex items-center gap-1.5">
            <MapPin className="w-3 h-3 text-[#6E1E2A] shrink-0" />
            <span>{selected.address}, {selected.city}, {selected.country}</span>
          </div>
        </div>
      )}
    </div>
  );
}

