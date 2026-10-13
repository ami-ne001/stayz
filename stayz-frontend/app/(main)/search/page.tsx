'use client';

import { useState, useEffect, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { Search, SlidersHorizontal, X, Zap } from 'lucide-react';
import { accommodationsApi } from '@/lib/api';
import { PropertyCard, PropertyCardSkeleton } from '@/components/property/property-card';
import type { PropertyType } from '@/types';

// ── Types & constants ─────────────────────────────────────────────────────────
type SortOption = 'price_asc' | 'price_desc' | 'rating';

const PROPERTY_TYPES: { label: string; value: PropertyType }[] = [
  { label: 'Apartment', value: 'APARTMENT' },
  { label: 'House', value: 'HOUSE' },
  { label: 'Villa', value: 'VILLA' },
  { label: 'Studio', value: 'STUDIO' },
];

const PRICE_RANGES = [
  { label: 'Under $150', min: 0, max: 150 },
  { label: '$150–300', min: 150, max: 300 },
  { label: '$300–500', min: 300, max: 500 },
  { label: '$500+', min: 500, max: 99999 },
];

// ── Filter panel ──────────────────────────────────────────────────────────────
function FilterPanel({
  open,
  onClose,
  selectedTypes,
  onToggleType,
  priceRange,
  onPriceRange,
  instantBookOnly,
  onInstantBook,
  onApply,
}: {
  open: boolean;
  onClose: () => void;
  selectedTypes: PropertyType[];
  onToggleType: (t: PropertyType) => void;
  priceRange: { min: number; max: number } | null;
  onPriceRange: (r: { min: number; max: number } | null) => void;
  instantBookOnly: boolean;
  onInstantBook: (v: boolean) => void;
  onApply: () => void;
}) {
  if (!open) return null;
  return (
    <>
      {/* Backdrop */}
      <div className="fixed inset-0 z-30" onClick={onClose} />
      {/* Panel */}
      <div className="absolute right-0 top-full mt-1.5 z-40 bg-white border border-[#E0DBD4] rounded-xl shadow-xl p-5 w-72">
        {/* Types */}
        <p className="text-[12px] font-bold text-[#1E1E1E] mb-2.5">Property type</p>
        <div className="flex flex-wrap gap-2 mb-4">
          {PROPERTY_TYPES.map((t) => (
            <button
              key={t.value}
              onClick={() => onToggleType(t.value)}
              className={`text-[11px] font-semibold px-3 py-1.5 rounded-full border transition-all ${
                selectedTypes.includes(t.value)
                  ? 'border-[#6E1E2A] text-[#6E1E2A] bg-[#FBF5F0]'
                  : 'border-[#E0DBD4] text-[#555] hover:border-[#ccc]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Price */}
        <p className="text-[12px] font-bold text-[#1E1E1E] mb-2.5">Price per night</p>
        <div className="grid grid-cols-2 gap-2 mb-4">
          {PRICE_RANGES.map((r) => (
            <button
              key={r.label}
              onClick={() =>
                onPriceRange(priceRange?.min === r.min ? null : { min: r.min, max: r.max })
              }
              className={`text-[11px] font-semibold px-2 py-2 rounded-lg border transition-all ${
                priceRange?.min === r.min
                  ? 'border-[#6E1E2A] text-[#6E1E2A] bg-[#FBF5F0]'
                  : 'border-[#E0DBD4] text-[#555] hover:border-[#ccc]'
              }`}
            >
              {r.label}
            </button>
          ))}
        </div>

        {/* Instant book */}
        <button
          onClick={() => onInstantBook(!instantBookOnly)}
          className={`w-full flex items-center gap-2 px-3 py-2.5 rounded-lg border-[1.5px] mb-4 transition-all text-[12px] font-semibold ${
            instantBookOnly
              ? 'border-[#6E1E2A] text-[#6E1E2A] bg-[#FBF5F0]'
              : 'border-[#E0DBD4] text-[#555]'
          }`}
        >
          <Zap size={13} className={instantBookOnly ? 'fill-[#E8A838] text-[#E8A838]' : 'text-[#bbb]'} />
          Instant Book only
        </button>

        <button
          onClick={onApply}
          className="w-full py-2.5 bg-[#6E1E2A] text-white text-[13px] font-bold rounded-lg shadow-[3px_3px_0_#E8A838] hover:shadow-[1px_1px_0_#E8A838] hover:translate-x-[2px] hover:translate-y-[2px] transition-all"
        >
          Apply filters
        </button>
      </div>
    </>
  );
}

// ── Inner search component (uses useSearchParams) ─────────────────────────────
function SearchInner() {
  const searchParams = useSearchParams();
  const router = useRouter();

  // Form state
  const [city, setCity] = useState(searchParams.get('city') ?? '');
  const [checkIn, setCheckIn] = useState(searchParams.get('checkIn') ?? '');
  const [checkOut, setCheckOut] = useState(searchParams.get('checkOut') ?? '');
  const [guests, setGuests] = useState(Number(searchParams.get('guests') ?? 1));

  // Filter state
  const [filterOpen, setFilterOpen] = useState(false);
  const [selectedTypes, setSelectedTypes] = useState<PropertyType[]>([]);
  const [priceRange, setPriceRange] = useState<{ min: number; max: number } | null>(null);
  const [instantBookOnly, setInstantBookOnly] = useState(false);
  const [sort, setSort] = useState<SortOption>('rating');

  // Query — only fires when city is entered (backend requires city)
  const { data: results = [], isLoading, isFetching } = useQuery({
    queryKey: ['search', { city, checkIn, checkOut, guests, priceRange, instantBookOnly }],
    queryFn: () =>
      accommodationsApi.search({
        city,
        guests,
        checkIn: checkIn || undefined,
        checkOut: checkOut || undefined,
        minPrice: priceRange?.min,
        maxPrice: priceRange?.max === 99999 ? undefined : priceRange?.max,
        instantBook: instantBookOnly || undefined,
      }),
    enabled: city.trim().length >= 2,
  });

  // Client-side type filter + sort
  const filtered = results
    .filter((a) => selectedTypes.length === 0 || selectedTypes.includes(a.propertyType))
    .sort((a, b) => {
      if (sort === 'price_asc') return a.pricePerNight - b.pricePerNight;
      if (sort === 'price_desc') return b.pricePerNight - a.pricePerNight;
      return (b.averageRating ?? 0) - (a.averageRating ?? 0);
    });

  const toggleType = (t: PropertyType) =>
    setSelectedTypes((prev) =>
      prev.includes(t) ? prev.filter((x) => x !== t) : [...prev, t]
    );

  const handleSearch = () => {
    const params = new URLSearchParams();
    if (city) params.set('city', city);
    if (checkIn) params.set('checkIn', checkIn);
    if (checkOut) params.set('checkOut', checkOut);
    if (guests > 1) params.set('guests', String(guests));
    router.push(`/search?${params.toString()}`);
  };

  const activeFilterCount =
    selectedTypes.length + (priceRange ? 1 : 0) + (instantBookOnly ? 1 : 0);

  return (
    <div className="max-w-[1360px] mx-auto px-6 py-8">
      {/* ── Search bar ── */}
      <div className="bg-white border border-[#E0DBD4] rounded-xl shadow-sm p-4 mb-6 grid grid-cols-1 md:grid-cols-[1fr_1fr_1fr_auto] gap-3">
        {/* City */}
        <div>
          <label className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#999] block mb-1">Where</label>
          <input
            value={city}
            onChange={(e) => setCity(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
            placeholder="City or destination"
            className="w-full text-[14px] font-semibold text-[#1E1E1E] placeholder:text-[#bbb] focus:outline-none"
          />
        </div>
        {/* Check-in */}
        <div>
          <label className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#999] block mb-1">Check-in</label>
          <input
            type="date"
            value={checkIn}
            onChange={(e) => setCheckIn(e.target.value)}
            className="w-full text-[14px] font-semibold text-[#1E1E1E] focus:outline-none"
          />
        </div>
        {/* Check-out */}
        <div>
          <label className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#999] block mb-1">Check-out</label>
          <input
            type="date"
            value={checkOut}
            onChange={(e) => setCheckOut(e.target.value)}
            className="w-full text-[14px] font-semibold text-[#1E1E1E] focus:outline-none"
          />
        </div>
        {/* Search btn */}
        <button
          onClick={handleSearch}
          className="flex items-center gap-2 bg-[#6E1E2A] text-white px-5 py-2.5 rounded-lg text-[13px] font-bold hover:bg-[#5a1822] transition-colors shadow-[2px_2px_0_#E8A838] hover:shadow-[1px_1px_0_#E8A838] hover:translate-x-[1px] hover:translate-y-[1px] self-end"
        >
          <Search size={14} strokeWidth={2.5} />
          Search
        </button>
      </div>

      {/* ── Toolbar: type tabs + sort + filters ── */}
      <div className="relative flex items-center gap-3 mb-6 flex-wrap">
        {/* Type chips */}
        <div className="flex gap-2 flex-wrap flex-1">
          {PROPERTY_TYPES.map((t) => (
            <button
              key={t.value}
              onClick={() => toggleType(t.value)}
              className={`text-[12px] font-semibold px-3.5 py-1.5 rounded-full border transition-all ${
                selectedTypes.includes(t.value)
                  ? 'bg-[#1E1E1E] text-white border-[#1E1E1E]'
                  : 'border-[#E0DBD4] text-[#555] hover:border-[#999]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Sort */}
        <select
          value={sort}
          onChange={(e) => setSort(e.target.value as SortOption)}
          className="text-[12px] font-medium text-[#555] border border-[#E0DBD4] rounded-lg px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-[#6E1E2A] bg-white"
        >
          <option value="rating">Top rated</option>
          <option value="price_asc">Price: Low to high</option>
          <option value="price_desc">Price: High to low</option>
        </select>

        {/* Filter btn */}
        <div className="relative">
          <button
            onClick={() => setFilterOpen((v) => !v)}
            className={`flex items-center gap-1.5 text-[12px] font-semibold px-3.5 py-1.5 rounded-lg border-[1.5px] transition-all ${
              filterOpen || activeFilterCount > 0
                ? 'border-[#6E1E2A] text-[#6E1E2A] bg-[#FBF5F0]'
                : 'border-[#E0DBD4] text-[#1E1E1E] hover:border-[#6E1E2A] hover:text-[#6E1E2A]'
            }`}
          >
            <SlidersHorizontal size={13} />
            Filters
            {activeFilterCount > 0 && (
              <span className="ml-0.5 bg-[#6E1E2A] text-white text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center">
                {activeFilterCount}
              </span>
            )}
          </button>
          <FilterPanel
            open={filterOpen}
            onClose={() => setFilterOpen(false)}
            selectedTypes={selectedTypes}
            onToggleType={toggleType}
            priceRange={priceRange}
            onPriceRange={setPriceRange}
            instantBookOnly={instantBookOnly}
            onInstantBook={setInstantBookOnly}
            onApply={() => setFilterOpen(false)}
          />
        </div>

        {/* Clear filters */}
        {activeFilterCount > 0 && (
          <button
            onClick={() => { setSelectedTypes([]); setPriceRange(null); setInstantBookOnly(false); }}
            className="flex items-center gap-1 text-[12px] text-[#999] hover:text-[#6E1E2A] transition-colors"
          >
            <X size={12} />
            Clear
          </button>
        )}
      </div>

      {/* ── Results header ── */}
      <div className="flex items-baseline justify-between mb-5">
        <h1 className="text-[20px] font-black text-[#1E1E1E]" style={{ fontFamily: 'var(--font-display)' }}>
          {city ? `Stays in ${city}` : 'Explore all stays'}
        </h1>
        <span className="text-[13px] text-[#999]">
          {isLoading || isFetching
            ? 'Searching…'
            : city
            ? `${filtered.length} result${filtered.length !== 1 ? 's' : ''}`
            : ''}
        </span>
      </div>

      {/* ── Grid ── */}
      {!city.trim() ? (
        <div className="py-24 flex flex-col items-center text-center">
          <div className="w-14 h-14 rounded-full bg-[#FBF5F0] flex items-center justify-center mb-4">
            <Search size={24} className="text-[#6E1E2A]" />
          </div>
          <p className="text-[16px] font-semibold text-[#1E1E1E]">Where are you going?</p>
          <p className="text-[13px] text-[#999] mt-1">Enter a city to start exploring stays.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {isLoading || isFetching
            ? Array.from({ length: 8 }).map((_, i) => <PropertyCardSkeleton key={i} />)
            : filtered.length > 0
            ? filtered.map((item) => <PropertyCard key={item.id} item={item} />)
            : (
              <div className="col-span-full py-20 text-center">
                <p className="text-[15px] font-medium text-[#1E1E1E]">No stays found.</p>
                <p className="text-[13px] text-[#999] mt-1">Try adjusting your filters or a different city.</p>
              </div>
            )}
        </div>
      )}
    </div>
  );
}

// ── Page export (Suspense for useSearchParams) ────────────────────────────────
export default function SearchPage() {
  return (
    <Suspense>
      <SearchInner />
    </Suspense>
  );
}
