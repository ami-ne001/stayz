'use client';

import { useState, useEffect, useRef, useMemo, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import {
  SlidersHorizontal,
  X,
  Zap,
  PawPrint,
  Star,
  Users,
  Search,
  Building2,
  Home,
  Palmtree,
  Hotel,
  Grid3X3,
  RotateCcw,
  ChevronDown,
  ArrowDownWideNarrow,
  ArrowUpNarrowWide,
  Clock,
  Sparkles,
  Map,
  MapPin,
  Maximize2,
  Minimize2,
  Ticket,
} from 'lucide-react';
import { accommodationsApi } from '@/lib/api';
import { PropertyCard, PropertyCardSkeleton } from '@/components/property/property-card';
import { SearchMapView } from '@/components/map/search-map-view';
import { SPACE_TYPE_LABELS, type PropertyType, type SpaceType } from '@/types';

// ── Types & Constants ─────────────────────────────────────────────────────────
type SortOption = 'rating' | 'price_asc' | 'price_desc' | 'capacity_desc' | 'newest';

interface SortItem {
  id: SortOption;
  label: string;
  icon: typeof Star;
}

const SORT_OPTIONS: SortItem[] = [
  { id: 'rating', label: 'Top rated', icon: Star },
  { id: 'price_asc', label: 'Price: Low to high', icon: ArrowUpNarrowWide },
  { id: 'price_desc', label: 'Price: High to low', icon: ArrowDownWideNarrow },
  { id: 'capacity_desc', label: 'Capacity: Most guests', icon: Users },
  { id: 'newest', label: 'Recently added', icon: Clock },
];

interface PropertyTypeItem {
  label: string;
  value: PropertyType;
  icon: typeof Home;
  description: string;
}

const PROPERTY_TYPES: PropertyTypeItem[] = [
  { label: 'Apartments', value: 'APARTMENT', icon: Building2, description: 'Flats & serviced lofts in the city' },
  { label: 'Houses', value: 'HOUSE', icon: Home, description: 'Standalone residential homes' },
  { label: 'Villas', value: 'VILLA', icon: Palmtree, description: 'Luxury estates with pools & gardens' },
  { label: 'Studios', value: 'STUDIO', icon: Hotel, description: 'Compact & cozy personal spaces' },
];

const PRICE_PRESETS = [
  { label: 'Under $100', min: 0, max: 100 },
  { label: '$100–$250', min: 100, max: 250 },
  { label: '$250–$500', min: 250, max: 500 },
  { label: '$500+', min: 500, max: 99999 },
];

const POPULAR_AMENITIES = [
  'Wifi',
  'Pool',
  'Air conditioning',
  'Kitchen',
  'Free parking',
  'Dedicated workspace',
  'Washer',
  'Hot tub',
  'Patio or balcony',
];

// ── Main Search Page Inner Component ──────────────────────────────────────────
function SearchInner() {
  const router = useRouter();
  const searchParams = useSearchParams();

  // Search parameters from URL (e.g. from the top search bar)
  const city = searchParams.get('city') ?? '';
  const checkIn = searchParams.get('checkIn') ?? '';
  const checkOut = searchParams.get('checkOut') ?? '';
  const initialGuests = Number(searchParams.get('guests')) || 0;
  const initialPets = Number(searchParams.get('pets')) || 0;
  const coupon = searchParams.get('coupon') ?? '';

  // Filter States
  const [selectedTypes, setSelectedTypes] = useState<PropertyType[]>([]);
  const [selectedSpaceTypes, setSelectedSpaceTypes] = useState<SpaceType[]>([]);
  const [minBedrooms, setMinBedrooms] = useState<number>(0);
  const [minBeds, setMinBeds] = useState<number>(0);
  const [minBathrooms, setMinBathrooms] = useState<number>(0);
  const [minPriceInput, setMinPriceInput] = useState<string>('');
  const [maxPriceInput, setMaxPriceInput] = useState<string>('');
  const [appliedPriceRange, setAppliedPriceRange] = useState<{ min?: number; max?: number } | null>(null);
  const [instantBookOnly, setInstantBookOnly] = useState(false);
  const [petsAllowedOnly, setPetsAllowedOnly] = useState(initialPets > 0);
  const [guestsCount, setGuestsCount] = useState<number>(initialGuests);
  const [selectedAmenities, setSelectedAmenities] = useState<string[]>([]);
  const [sortOption, setSortOption] = useState<SortOption>('rating');

  // Modals & Popovers
  const [isFilterModalOpen, setIsFilterModalOpen] = useState(false);
  const [isSortDropdownOpen, setIsSortDropdownOpen] = useState(false);
  const [isPricePopoverOpen, setIsPricePopoverOpen] = useState(false);
  const [isTypePopoverOpen, setIsTypePopoverOpen] = useState(false);
  const sortRef = useRef<HTMLDivElement>(null);
  const pricePopoverRef = useRef<HTMLDivElement>(null);
  const typePopoverRef = useRef<HTMLDivElement>(null);

  // Map & Hover States (Split view enabled by default)
  const [showMap, setShowMap] = useState(true);
  const [isMapFullscreen, setIsMapFullscreen] = useState(false);
  const [hoveredStayId, setHoveredStayId] = useState<number | null>(null);

  // Sync guests count when URL changes
  useEffect(() => {
    if (initialGuests > 0) {
      setGuestsCount(initialGuests);
    }
  }, [initialGuests]);

  // Close dropdowns on outside click
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (sortRef.current && !sortRef.current.contains(e.target as Node)) {
        setIsSortDropdownOpen(false);
      }
      if (pricePopoverRef.current && !pricePopoverRef.current.contains(e.target as Node)) {
        setIsPricePopoverOpen(false);
      }
      if (typePopoverRef.current && !typePopoverRef.current.contains(e.target as Node)) {
        setIsTypePopoverOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Close modal on Escape
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setIsFilterModalOpen(false);
        setIsSortDropdownOpen(false);
        setIsPricePopoverOpen(false);
        setIsTypePopoverOpen(false);
      }
    }
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, []);

  // ── Query: ALWAYS fetches! Whether city is specified or not ────────────────
  const { data: results = [], isLoading, isFetching } = useQuery({
    queryKey: [
      'accommodations-search',
      {
        city: city.trim() || undefined,
        guests: guestsCount > 0 ? guestsCount : undefined,
        checkIn: checkIn || undefined,
        checkOut: checkOut || undefined,
        minPrice: appliedPriceRange?.min,
        maxPrice: appliedPriceRange?.max,
        instantBook: instantBookOnly ? true : undefined,
        petsAllowed: petsAllowedOnly ? true : undefined,
      },
    ],
    queryFn: () =>
      accommodationsApi.search({
        city: city.trim() || undefined,
        guests: guestsCount > 0 ? guestsCount : undefined,
        checkIn: checkIn || undefined,
        checkOut: checkOut || undefined,
        minPrice: appliedPriceRange?.min,
        maxPrice: appliedPriceRange?.max === 99999 ? undefined : appliedPriceRange?.max,
        instantBook: instantBookOnly ? true : undefined,
        petsAllowed: petsAllowedOnly ? true : undefined,
      }),
  });

  // Client-side filtering (Property Types, Amenities) and Sorting
  const filteredAccommodations = useMemo(() => {
    return results
      .filter((item) => {
        // Property Type filter
        if (selectedTypes.length > 0 && !selectedTypes.includes(item.propertyType)) {
          return false;
        }
        // Space Type filter
        if (
          selectedSpaceTypes.length > 0 &&
          !selectedSpaceTypes.includes(item.spaceType || 'ENTIRE_PLACE')
        ) {
          return false;
        }
        // Rooms & Beds filters
        if (minBedrooms > 0 && (item.bedrooms ?? 1) < minBedrooms) return false;
        if (minBeds > 0 && (item.beds ?? 1) < minBeds) return false;
        if (minBathrooms > 0 && (item.bathrooms ?? 1) < minBathrooms) return false;
        // Amenities filter
        if (selectedAmenities.length > 0) {
          const itemAmenitiesLower = (item.amenityNames || []).map((a) => a.toLowerCase());
          const hasAllSelected = selectedAmenities.every((amenity) =>
            itemAmenitiesLower.some((ia) => ia.includes(amenity.toLowerCase()))
          );
          if (!hasAllSelected) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortOption === 'price_asc') return a.pricePerNight - b.pricePerNight;
        if (sortOption === 'price_desc') return b.pricePerNight - a.pricePerNight;
        if (sortOption === 'capacity_desc') return b.maxCapacity - a.maxCapacity;
        if (sortOption === 'newest') {
          return new Date(b.creationDate || 0).getTime() - new Date(a.creationDate || 0).getTime();
        }
        // Default: rating
        return (b.averageRating ?? 0) - (a.averageRating ?? 0);
      });
  }, [results, selectedTypes, selectedSpaceTypes, minBedrooms, minBeds, minBathrooms, selectedAmenities, sortOption]);

  // Handlers
  const handleToggleType = (type: PropertyType) => {
    setSelectedTypes((prev) =>
      prev.includes(type) ? prev.filter((t) => t !== type) : [...prev, type]
    );
  };

  const handleToggleSpaceType = (spaceType: SpaceType) => {
    setSelectedSpaceTypes((prev) =>
      prev.includes(spaceType) ? prev.filter((s) => s !== spaceType) : [...prev, spaceType]
    );
  };

  const handleApplyPrice = (min?: number, max?: number) => {
    if (min === undefined && max === undefined) {
      setAppliedPriceRange(null);
      setMinPriceInput('');
      setMaxPriceInput('');
    } else {
      setAppliedPriceRange({ min, max });
      setMinPriceInput(min != null ? String(min) : '');
      setMaxPriceInput(max != null && max < 99999 ? String(max) : '');
    }
    setIsPricePopoverOpen(false);
  };

  const handleApplyCustomPrice = (e: React.FormEvent) => {
    e.preventDefault();
    const minVal = minPriceInput ? parseFloat(minPriceInput) : undefined;
    const maxVal = maxPriceInput ? parseFloat(maxPriceInput) : undefined;
    handleApplyPrice(minVal, maxVal);
  };

  const handleToggleAmenity = (name: string) => {
    setSelectedAmenities((prev) =>
      prev.includes(name) ? prev.filter((a) => a !== name) : [...prev, name]
    );
  };

  const handleClearAllFilters = () => {
    setSelectedTypes([]);
    setSelectedSpaceTypes([]);
    setMinBedrooms(0);
    setMinBeds(0);
    setMinBathrooms(0);
    setAppliedPriceRange(null);
    setMinPriceInput('');
    setMaxPriceInput('');
    setInstantBookOnly(false);
    setPetsAllowedOnly(false);
    setSelectedAmenities([]);
    setGuestsCount(0);
    // If user wants to reset city, navigate back to /search cleanly
    if (city || checkIn || checkOut) {
      router.push('/search');
    }
  };

  // Active filter count for badge
  const activeFiltersCount =
    (selectedTypes.length > 0 ? 1 : 0) +
    (selectedSpaceTypes.length > 0 ? 1 : 0) +
    (minBedrooms > 0 ? 1 : 0) +
    (minBeds > 0 ? 1 : 0) +
    (minBathrooms > 0 ? 1 : 0) +
    (appliedPriceRange ? 1 : 0) +
    (instantBookOnly ? 1 : 0) +
    (petsAllowedOnly ? 1 : 0) +
    (guestsCount > 0 ? 1 : 0) +
    (selectedAmenities.length > 0 ? 1 : 0);

  const activeSortLabel = SORT_OPTIONS.find((s) => s.id === sortOption)?.label ?? 'Top rated';

  const stayQueryString = useMemo(() => {
    const params = new URLSearchParams();
    if (checkIn) params.set('checkIn', checkIn);
    if (checkOut) params.set('checkOut', checkOut);
    const urlAdults = Number(searchParams.get('adults')) || 0;
    const urlChildren = Number(searchParams.get('children')) || 0;
    const urlInfants = Number(searchParams.get('infants')) || 0;
    const urlPets = Number(searchParams.get('pets')) || 0;
    if (urlAdults > 0) params.set('adults', String(urlAdults));
    if (urlChildren > 0) params.set('children', String(urlChildren));
    if (urlInfants > 0) params.set('infants', String(urlInfants));
    if (urlPets > 0) params.set('pets', String(urlPets));
    if (guestsCount > 0) params.set('guests', String(guestsCount));
    if (coupon) params.set('coupon', coupon);
    return params.toString();
  }, [checkIn, checkOut, guestsCount, coupon, searchParams]);

  return (
    <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-7 space-y-6">
      {coupon && (
        <div className="p-3.5 rounded-2xl bg-gradient-to-r from-[#FDF8EE] to-[#FAF3E3] border border-[#E8A838]/50 flex items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2.5 text-charcoal">
            <div className="w-8 h-8 rounded-xl bg-[#6E1E2A] text-white flex items-center justify-center shrink-0">
              <Ticket size={15} />
            </div>
            <div>
              <span className="font-bold">10% Stayz Apology Coupon ({coupon}) active</span>
              <span className="text-stone-600 block sm:inline sm:ml-2">
                Choose any accommodation below to automatically apply your 10% discount.
              </span>
            </div>
          </div>
        </div>
      )}
      {/* ═══════════════════════════════════════════════════════════════════════
          TOOLBAR: Quick Filters (Property Type, Price Range, Instant Book), All Filters & Sort
         ═══════════════════════════════════════════════════════════════════════ */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        {/* Left: Quick Filter Pills */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Quick Property Type Popover */}
          <div ref={typePopoverRef} className="relative">
            <button
              type="button"
              onClick={() => setIsTypePopoverOpen((v) => !v)}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${selectedTypes.length > 0
                  ? 'border-burgundy bg-burgundy/5 text-burgundy shadow-xs'
                  : 'border-stone-200 bg-white text-stone-700 hover:border-stone-300'
                }`}
            >
              <span>
                {selectedTypes.length === 0
                  ? 'Property Type'
                  : selectedTypes.length === 1
                    ? PROPERTY_TYPES.find((p) => p.value === selectedTypes[0])?.label ?? 'Property Type'
                    : `${selectedTypes.length} Types`}
              </span>
              <ChevronDown className="w-3 h-3 text-stone-400" />
            </button>

            {isTypePopoverOpen && (
              <div className="absolute left-0 top-full mt-2 w-72 bg-white rounded-2xl shadow-xl border border-stone-200 p-4 z-40 animate-in fade-in zoom-in-95 duration-150">
                <div className="flex items-center justify-between mb-3 pb-2 border-b border-stone-100">
                  <span className="text-xs font-bold text-charcoal uppercase tracking-wider">Property Type</span>
                  {selectedTypes.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setSelectedTypes([])}
                      className="text-[11px] font-semibold text-stone-400 hover:text-stone-600 hover:underline cursor-pointer"
                    >
                      Reset
                    </button>
                  )}
                </div>

                <div className="space-y-1.5">
                  {PROPERTY_TYPES.map(({ label, value, icon: Icon, description }) => {
                    const isSelected = selectedTypes.includes(value);
                    return (
                      <button
                        key={value}
                        type="button"
                        onClick={() => handleToggleType(value)}
                        className={`w-full flex items-center justify-between p-2.5 rounded-xl border text-left transition-all cursor-pointer ${isSelected
                            ? 'border-burgundy bg-burgundy/5 text-burgundy font-semibold'
                            : 'border-stone-200 hover:bg-stone-50 text-stone-700'
                          }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <Icon className={`w-4 h-4 ${isSelected ? 'text-burgundy' : 'text-stone-400'}`} />
                          <div>
                            <div className="text-xs font-semibold">{label}</div>
                            <div className="text-[10px] text-stone-400 font-normal">{description}</div>
                          </div>
                        </div>
                        <div
                          className={`w-4 h-4 rounded-md border flex items-center justify-center shrink-0 transition-colors ${isSelected
                              ? 'bg-burgundy border-burgundy text-white'
                              : 'border-stone-300 bg-white'
                            }`}
                        >
                          {isSelected && <span className="text-[10px] font-bold">✓</span>}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Quick Price Filter Popover */}
          <div ref={pricePopoverRef} className="relative">
            <button
              type="button"
              onClick={() => setIsPricePopoverOpen((v) => !v)}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${appliedPriceRange
                  ? 'border-burgundy bg-burgundy/5 text-burgundy shadow-xs'
                  : 'border-stone-200 bg-white text-stone-700 hover:border-stone-300'
                }`}
            >
              <span>
                {appliedPriceRange
                  ? `$${appliedPriceRange.min ?? 0} – ${appliedPriceRange.max && appliedPriceRange.max < 99999
                    ? `$${appliedPriceRange.max}`
                    : 'Any'
                  }`
                  : 'Price Range'}
              </span>
              <ChevronDown className="w-3 h-3 text-stone-400" />
            </button>

            {isPricePopoverOpen && (
              <div className="absolute left-0 top-full mt-2 w-72 bg-white rounded-2xl shadow-xl border border-stone-200 p-4 z-40 animate-in fade-in zoom-in-95 duration-150">
                <div className="flex items-center justify-between mb-3 pb-2 border-b border-stone-100">
                  <span className="text-xs font-bold text-charcoal uppercase tracking-wider">Price per night</span>
                  {appliedPriceRange && (
                    <button
                      type="button"
                      onClick={() => handleApplyPrice(undefined, undefined)}
                      className="text-[11px] font-semibold text-stone-400 hover:text-stone-600 hover:underline cursor-pointer"
                    >
                      Reset
                    </button>
                  )}
                </div>

                {/* Quick Presets */}
                <div className="grid grid-cols-2 gap-1.5 mb-3">
                  {PRICE_PRESETS.map((p) => {
                    const isCurrent =
                      appliedPriceRange?.min === p.min && appliedPriceRange?.max === p.max;
                    return (
                      <button
                        key={p.label}
                        type="button"
                        onClick={() => handleApplyPrice(p.min, p.max)}
                        className={`px-2.5 py-1.5 rounded-lg text-xs font-medium text-left border transition-all ${isCurrent
                            ? 'border-burgundy bg-burgundy text-white font-semibold'
                            : 'border-stone-200 hover:bg-stone-50 text-stone-700'
                          }`}
                      >
                        {p.label}
                      </button>
                    );
                  })}
                </div>

                {/* Custom inputs */}
                <form onSubmit={handleApplyCustomPrice} className="space-y-3">
                  <div className="flex items-center gap-2">
                    <div className="flex-1">
                      <label className="block text-[10px] uppercase font-bold text-stone-400 mb-1">Min ($)</label>
                      <input
                        type="number"
                        min={0}
                        placeholder="0"
                        value={minPriceInput}
                        onChange={(e) => setMinPriceInput(e.target.value)}
                        className="w-full px-3 py-1.5 rounded-lg border border-stone-200 text-xs focus:outline-none focus:ring-1 focus:ring-burgundy"
                      />
                    </div>
                    <span className="text-stone-300 mt-4">–</span>
                    <div className="flex-1">
                      <label className="block text-[10px] uppercase font-bold text-stone-400 mb-1">Max ($)</label>
                      <input
                        type="number"
                        min={0}
                        placeholder="1000"
                        value={maxPriceInput}
                        onChange={(e) => setMaxPriceInput(e.target.value)}
                        className="w-full px-3 py-1.5 rounded-lg border border-stone-200 text-xs focus:outline-none focus:ring-1 focus:ring-burgundy"
                      />
                    </div>
                  </div>
                  <button
                    type="submit"
                    className="w-full py-2 bg-burgundy text-white rounded-lg text-xs font-semibold hover:bg-burgundy/90 transition-colors cursor-pointer"
                  >
                    Apply Price
                  </button>
                </form>
              </div>
            )}
          </div>

          {/* Quick Instant Book Toggle Pill */}
          <button
            type="button"
            onClick={() => setInstantBookOnly((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${instantBookOnly
                ? 'border-[#E8A838] bg-amber-50 text-amber-900 shadow-xs'
                : 'border-stone-200 bg-white text-stone-700 hover:border-stone-300'
              }`}
          >
            <Zap className={`w-3.5 h-3.5 ${instantBookOnly ? 'fill-[#E8A838] text-[#E8A838]' : 'text-stone-400'}`} />
            <span>Instant Book</span>
          </button>

          {/* Quick Pets Allowed Toggle Pill */}
          <button
            type="button"
            onClick={() => setPetsAllowedOnly((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${petsAllowedOnly
                ? 'border-burgundy bg-burgundy/5 text-burgundy shadow-xs'
                : 'border-stone-200 bg-white text-stone-700 hover:border-stone-300'
              }`}
          >
            <PawPrint className={`w-3.5 h-3.5 ${petsAllowedOnly ? 'text-burgundy' : 'text-stone-400'}`} />
            <span>Pets Allowed</span>
          </button>

          {/* All Filters Button with Badge */}
          <button
            type="button"
            onClick={() => setIsFilterModalOpen(true)}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${activeFiltersCount > 0
                ? 'border-burgundy text-burgundy bg-burgundy/5'
                : 'border-stone-200 bg-white text-charcoal hover:border-stone-300'
              }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>All Filters</span>
            {activeFiltersCount > 0 && (
              <span className="w-4 h-4 rounded-full bg-burgundy text-white text-[10px] font-bold flex items-center justify-center">
                {activeFiltersCount}
              </span>
            )}
          </button>

          {/* Reset Filters Shortcut (if any active) */}
          {(activeFiltersCount > 0 || city) && (
            <button
              type="button"
              onClick={handleClearAllFilters}
              className="inline-flex items-center gap-1 text-xs text-stone-400 hover:text-burgundy px-2 py-1 transition-colors cursor-pointer"
              title="Reset all active filters"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset</span>
            </button>
          )}
        </div>

        {/* Right: Map Toggle & Custom Sort */}
        <div className="flex items-center gap-2">
          {/* Map View Toggle Button */}
          <button
            type="button"
            onClick={() => {
              setShowMap((v) => !v);
              if (isMapFullscreen) setIsMapFullscreen(false);
            }}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold border transition-all cursor-pointer shadow-xs ${showMap
                ? 'border-burgundy bg-burgundy text-white'
                : 'border-stone-200 bg-white text-stone-700 hover:border-stone-300'
              }`}
          >
            {showMap ? (
              <>
                <Grid3X3 className="w-3.5 h-3.5" />
                <span>Show List Only</span>
              </>
            ) : (
              <>
                <Map className="w-3.5 h-3.5 text-stone-500" />
                <span>Show Map</span>
              </>
            )}
          </button>

          {/* Custom Sort Menu */}
          <div ref={sortRef} className="relative">
            <button
              type="button"
              onClick={() => setIsSortDropdownOpen((v) => !v)}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-stone-200 bg-white text-charcoal text-xs font-semibold hover:border-stone-300 transition-colors cursor-pointer shadow-xs"
            >
              <span className="text-stone-400 font-normal">Sort:</span>
              <span>{activeSortLabel}</span>
              <ChevronDown className="w-3.5 h-3.5 text-stone-400" />
            </button>

            {isSortDropdownOpen && (
              <div className="absolute right-0 top-full mt-2 w-56 bg-white rounded-2xl shadow-xl border border-stone-200 p-2 z-40 animate-in fade-in zoom-in-95 duration-150">
                <div className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-stone-400">
                  Sort Stays By
                </div>
                <div className="space-y-0.5">
                  {SORT_OPTIONS.map(({ id, label, icon: Icon }) => {
                    const isCurrent = sortOption === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => {
                          setSortOption(id);
                          setIsSortDropdownOpen(false);
                        }}
                        className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium transition-colors cursor-pointer ${isCurrent
                            ? 'bg-burgundy/10 text-burgundy font-semibold'
                            : 'text-stone-700 hover:bg-stone-50'
                          }`}
                      >
                        <span className="flex items-center gap-2">
                          <Icon className={`w-3.5 h-3.5 ${isCurrent ? 'text-burgundy' : 'text-stone-400'}`} />
                          {label}
                        </span>
                        {isCurrent && <div className="w-1.5 h-1.5 rounded-full bg-burgundy" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ═══════════════════════════════════════════════════════════════════════
          SECTION 3: Active Filter Badges Bar
         ═══════════════════════════════════════════════════════════════════════ */}
      {(activeFiltersCount > 0 || city) && (
        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          <span className="text-xs text-stone-400 font-medium mr-1">Active filters:</span>

          {city && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-stone-100 text-charcoal text-xs font-medium">
              City: {city}
              <button
                type="button"
                onClick={() => router.push('/search')}
                className="hover:text-rose-600 transition-colors"
                title="Remove city filter"
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          )}

          {selectedTypes.map((type) => (
            <span
              key={type}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-burgundy/10 text-burgundy text-xs font-medium"
            >
              {type.charAt(0) + type.slice(1).toLowerCase()}
              <button
                type="button"
                onClick={() => handleToggleType(type)}
                className="hover:text-rose-600 transition-colors"
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          ))}

          {appliedPriceRange && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-stone-100 text-charcoal text-xs font-medium">
              ${appliedPriceRange.min ?? 0} –{' '}
              {appliedPriceRange.max && appliedPriceRange.max < 99999
                ? `$${appliedPriceRange.max}`
                : 'Any'}
              <button
                type="button"
                onClick={() => handleApplyPrice(undefined, undefined)}
                className="hover:text-rose-600 transition-colors"
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          )}

          {instantBookOnly && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-100 text-amber-900 text-xs font-medium">
              <Zap className="w-3 h-3 fill-amber-500 text-amber-500" />
              Instant Book
              <button
                type="button"
                onClick={() => setInstantBookOnly(false)}
                className="hover:text-rose-600 transition-colors"
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          )}

          {petsAllowedOnly && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-burgundy/10 text-burgundy text-xs font-medium">
              <PawPrint className="w-3 h-3" />
              Pets Allowed
              <button
                type="button"
                onClick={() => setPetsAllowedOnly(false)}
                className="hover:text-rose-600 transition-colors"
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          )}

          {guestsCount > 0 && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-stone-100 text-charcoal text-xs font-medium">
              {guestsCount} guest{guestsCount !== 1 ? 's' : ''}
              <button
                type="button"
                onClick={() => setGuestsCount(0)}
                className="hover:text-rose-600 transition-colors"
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          )}

          {selectedAmenities.map((amenity) => (
            <span
              key={amenity}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-stone-100 text-charcoal text-xs font-medium"
            >
              {amenity}
              <button
                type="button"
                onClick={() => handleToggleAmenity(amenity)}
                className="hover:text-rose-600 transition-colors"
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          ))}
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════════════
          SECTION 4: Results Header
         ═══════════════════════════════════════════════════════════════════════ */}
      <div className="flex items-baseline justify-between pt-2">
        <div>
          <h1 className="text-2xl font-display font-black text-charcoal">
            {city ? `Stays in ${city}` : 'All available stays'}
          </h1>
          <p className="text-xs text-stone-500 mt-1">
            {isLoading || isFetching
              ? 'Searching verified stays…'
              : `${filteredAccommodations.length} accommodation${filteredAccommodations.length !== 1 ? 's' : ''
              } available`}
          </p>
        </div>
      </div>

      {/* ═══════════════════════════════════════════════════════════════════════
          SECTION 5: Accommodations Results (List Only / Split View / Full Map)
         ═══════════════════════════════════════════════════════════════════════ */}
      {(() => {
        const emptyState = (
          <div className="col-span-full py-20 px-6 text-center bg-stone-50 border border-dashed border-stone-200 rounded-3xl">
            <div className="w-14 h-14 rounded-2xl bg-burgundy/10 text-burgundy flex items-center justify-center mx-auto mb-4">
              <Search className="w-7 h-7" />
            </div>
            <h3 className="text-base font-bold text-charcoal font-display">No stays match your criteria</h3>
            <p className="text-xs text-stone-500 mt-1 max-w-sm mx-auto">
              {city
                ? `We couldn't find any stays in "${city}" matching your selected filters. Try broadening your criteria.`
                : 'No accommodations currently match the filters you have selected. Try adjusting them to see more listings.'}
            </p>
            <div className="mt-5">
              <button
                type="button"
                onClick={handleClearAllFilters}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-burgundy text-white text-xs font-semibold shadow-[2px_2px_0_#E8A838] hover:shadow-[1px_1px_0_#E8A838] hover:translate-x-[2px] hover:translate-y-[2px] transition-all cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Clear All Filters
              </button>
            </div>
          </div>
        );

        // MODE 1: Full Map View (100% width, stays list hidden)
        if (showMap && isMapFullscreen) {
          return (
            <div className="pt-2">
              <div className="w-full h-[calc(100vh-140px)] rounded-3xl overflow-hidden border border-stone-200 shadow-sm relative isolate">
                <SearchMapView
                  results={filteredAccommodations}
                  city={city}
                  hoveredId={hoveredStayId}
                  onHoverStay={setHoveredStayId}
                  isFullscreen={true}
                  queryString={stayQueryString}
                  onToggleFullscreen={() => setIsMapFullscreen(false)}
                  onCloseMap={() => {
                    setShowMap(false);
                    setIsMapFullscreen(false);
                  }}
                />
              </div>
            </div>
          );
        }

        // MODE 2: Split View (Half-and-Half: Left 50% 2 cards/row, Right 50% sticky map)
        if (showMap && !isMapFullscreen) {
          return (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start pt-2">
              {/* Left Column: Stays list strictly 2 cards per row */}
              <div className="lg:col-span-6 xl:col-span-6 space-y-4">
                {/* Mobile-only map view */}
                <div className="block lg:hidden w-full h-[380px] rounded-2xl overflow-hidden border border-stone-200 shadow-sm mb-4 relative isolate">
                  <SearchMapView
                    results={filteredAccommodations}
                    city={city}
                    hoveredId={hoveredStayId}
                    onHoverStay={setHoveredStayId}
                    isFullscreen={false}
                    queryString={stayQueryString}
                    onToggleFullscreen={() => setIsMapFullscreen(true)}
                    onCloseMap={() => setShowMap(false)}
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {isLoading || isFetching ? (
                    Array.from({ length: 6 }).map((_, i) => <PropertyCardSkeleton key={i} />)
                  ) : filteredAccommodations.length > 0 ? (
                    filteredAccommodations.map((item) => (
                      <PropertyCard
                        key={item.id}
                        item={item}
                        queryString={stayQueryString}
                        isHovered={hoveredStayId === item.id}
                        onMouseEnter={() => setHoveredStayId(item.id)}
                        onMouseLeave={() => setHoveredStayId(null)}
                      />
                    ))
                  ) : (
                    emptyState
                  )}
                </div>
              </div>

              {/* Right Column: Sticky Interactive Map */}
              <div className="hidden lg:block lg:col-span-6 xl:col-span-6 sticky top-24 h-[calc(100vh-130px)] rounded-3xl overflow-hidden border border-stone-200 shadow-sm relative isolate">
                <SearchMapView
                  results={filteredAccommodations}
                  city={city}
                  hoveredId={hoveredStayId}
                  onHoverStay={setHoveredStayId}
                  isFullscreen={false}
                  queryString={stayQueryString}
                  onToggleFullscreen={() => setIsMapFullscreen(true)}
                  onCloseMap={() => setShowMap(false)}
                />
              </div>
            </div>
          );
        }

        // MODE 3: List Only (Full Grid: 3–4 cards per row)
        return (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 pt-2">
            {isLoading || isFetching ? (
              Array.from({ length: 8 }).map((_, i) => <PropertyCardSkeleton key={i} />)
            ) : filteredAccommodations.length > 0 ? (
              filteredAccommodations.map((item) => (
                <PropertyCard
                  key={item.id}
                  item={item}
                  queryString={stayQueryString}
                  isHovered={hoveredStayId === item.id}
                  onMouseEnter={() => setHoveredStayId(item.id)}
                  onMouseLeave={() => setHoveredStayId(null)}
                />
              ))
            ) : (
              emptyState
            )}
          </div>
        );
      })()}

      {/* ═══════════════════════════════════════════════════════════════════════
          MODAL: All Filters Dialog (Airbnb inspired)
         ═══════════════════════════════════════════════════════════════════════ */}
      {isFilterModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 animate-in fade-in duration-200">
          {/* Backdrop */}
          <div
            className="absolute inset-0"
            onClick={() => setIsFilterModalOpen(false)}
          />

          {/* Modal Card */}
          <div
            className="relative w-full max-w-2xl bg-white rounded-3xl shadow-2xl border border-stone-200 max-h-[90vh] flex flex-col overflow-hidden z-10 animate-in zoom-in-95 duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-stone-100">
              <button
                type="button"
                onClick={() => setIsFilterModalOpen(false)}
                className="w-8 h-8 rounded-full flex items-center justify-center text-stone-400 hover:text-stone-700 hover:bg-stone-100 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
              <h2 className="text-base font-display font-bold text-charcoal">Filters</h2>
              <div className="w-8" />
            </div>

            {/* Modal Body */}
            <div className="flex-1 overflow-y-auto px-6 py-6 space-y-7">
              {/* 1. Property Type */}
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-stone-500 mb-3">
                  Property Type
                </h3>
                <div className="grid grid-cols-2 gap-3">
                  {PROPERTY_TYPES.map(({ label, value, icon: Icon, description }) => {
                    const isSelected = selectedTypes.includes(value);
                    return (
                      <button
                        key={value}
                        type="button"
                        onClick={() => handleToggleType(value)}
                        className={`p-4 rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-between ${isSelected
                            ? 'border-burgundy bg-burgundy/5 ring-1 ring-burgundy'
                            : 'border-stone-200 hover:border-stone-300'
                          }`}
                      >
                        <div className="flex items-center justify-between mb-2">
                          <Icon className={`w-5 h-5 ${isSelected ? 'text-burgundy' : 'text-stone-400'}`} />
                          <div
                            className={`w-4 h-4 rounded-md border flex items-center justify-center transition-colors ${isSelected
                                ? 'bg-burgundy border-burgundy text-white'
                                : 'border-stone-300 bg-white'
                              }`}
                          >
                            {isSelected && <span className="text-[10px] font-bold">✓</span>}
                          </div>
                        </div>
                        <div>
                          <span className="block text-sm font-semibold text-charcoal">{label}</span>
                          <span className="block text-[11px] text-stone-400 mt-0.5 line-clamp-1">
                            {description}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 2. Price Range */}
              <div className="pt-5 border-t border-stone-100">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-stone-500">
                    Price Range (per night)
                  </h3>
                  {appliedPriceRange && (
                    <button
                      type="button"
                      onClick={() => handleApplyPrice(undefined, undefined)}
                      className="text-xs font-medium text-rose-600 hover:underline"
                    >
                      Clear
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-3 mt-3">
                  <div className="flex-1">
                    <label className="block text-[10px] uppercase font-bold text-stone-400 mb-1">
                      Minimum
                    </label>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-stone-400">
                        $
                      </span>
                      <input
                        type="number"
                        min={0}
                        placeholder="0"
                        value={minPriceInput}
                        onChange={(e) => setMinPriceInput(e.target.value)}
                        className="w-full pl-7 pr-3 py-2 rounded-xl border border-stone-200 text-xs focus:outline-none focus:ring-1 focus:ring-burgundy"
                      />
                    </div>
                  </div>

                  <span className="text-stone-300 mt-5 font-bold">–</span>

                  <div className="flex-1">
                    <label className="block text-[10px] uppercase font-bold text-stone-400 mb-1">
                      Maximum
                    </label>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-stone-400">
                        $
                      </span>
                      <input
                        type="number"
                        min={0}
                        placeholder="1000"
                        value={maxPriceInput}
                        onChange={(e) => setMaxPriceInput(e.target.value)}
                        className="w-full pl-7 pr-3 py-2 rounded-xl border border-stone-200 text-xs focus:outline-none focus:ring-1 focus:ring-burgundy"
                      />
                    </div>
                  </div>
                </div>

                {/* Quick Presets */}
                <div className="flex flex-wrap gap-2 mt-3">
                  {PRICE_PRESETS.map((p) => {
                    const isCurrent =
                      appliedPriceRange?.min === p.min && appliedPriceRange?.max === p.max;
                    return (
                      <button
                        key={p.label}
                        type="button"
                        onClick={() => handleApplyPrice(p.min, p.max)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-all ${isCurrent
                            ? 'border-burgundy bg-burgundy text-white font-semibold'
                            : 'border-stone-200 hover:bg-stone-50 text-stone-700'
                          }`}
                      >
                        {p.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 3. Guests & Rooms Steppers */}
              <div className="pt-5 border-t border-stone-100 space-y-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-stone-500">
                  Rooms &amp; Capacity
                </h3>

                {/* Guests */}
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-sm font-semibold text-charcoal">Minimum Guests</div>
                    <div className="text-xs text-stone-400">Show stays accommodating at least this many guests</div>
                  </div>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      disabled={guestsCount <= 0}
                      onClick={() => setGuestsCount((g) => Math.max(0, g - 1))}
                      className="w-8 h-8 rounded-full border border-stone-300 flex items-center justify-center text-stone-700 hover:border-charcoal disabled:opacity-30 disabled:cursor-not-allowed transition-colors text-sm font-semibold cursor-pointer"
                    >
                      −
                    </button>
                    <span className="text-sm font-bold text-charcoal w-8 text-center">
                      {guestsCount > 0 ? guestsCount : 'Any'}
                    </span>
                    <button
                      type="button"
                      disabled={guestsCount >= 20}
                      onClick={() => setGuestsCount((g) => Math.min(20, g + 1))}
                      className="w-8 h-8 rounded-full border border-stone-300 flex items-center justify-center text-stone-700 hover:border-charcoal disabled:opacity-30 disabled:cursor-not-allowed transition-colors text-sm font-semibold cursor-pointer"
                    >
                      +
                    </button>
                  </div>
                </div>

                {/* Bedrooms */}
                <div className="flex items-center justify-between">
                  <div className="text-sm font-semibold text-charcoal">Minimum Bedrooms</div>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      disabled={minBedrooms <= 0}
                      onClick={() => setMinBedrooms((b) => Math.max(0, b - 1))}
                      className="w-8 h-8 rounded-full border border-stone-300 flex items-center justify-center text-stone-700 hover:border-charcoal disabled:opacity-30 disabled:cursor-not-allowed transition-colors text-sm font-semibold cursor-pointer"
                    >
                      −
                    </button>
                    <span className="text-sm font-bold text-charcoal w-8 text-center">
                      {minBedrooms > 0 ? minBedrooms : 'Any'}
                    </span>
                    <button
                      type="button"
                      disabled={minBedrooms >= 10}
                      onClick={() => setMinBedrooms((b) => Math.min(10, b + 1))}
                      className="w-8 h-8 rounded-full border border-stone-300 flex items-center justify-center text-stone-700 hover:border-charcoal disabled:opacity-30 disabled:cursor-not-allowed transition-colors text-sm font-semibold cursor-pointer"
                    >
                      +
                    </button>
                  </div>
                </div>

                {/* Beds */}
                <div className="flex items-center justify-between">
                  <div className="text-sm font-semibold text-charcoal">Minimum Beds</div>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      disabled={minBeds <= 0}
                      onClick={() => setMinBeds((b) => Math.max(0, b - 1))}
                      className="w-8 h-8 rounded-full border border-stone-300 flex items-center justify-center text-stone-700 hover:border-charcoal disabled:opacity-30 disabled:cursor-not-allowed transition-colors text-sm font-semibold cursor-pointer"
                    >
                      −
                    </button>
                    <span className="text-sm font-bold text-charcoal w-8 text-center">
                      {minBeds > 0 ? minBeds : 'Any'}
                    </span>
                    <button
                      type="button"
                      disabled={minBeds >= 15}
                      onClick={() => setMinBeds((b) => Math.min(15, b + 1))}
                      className="w-8 h-8 rounded-full border border-stone-300 flex items-center justify-center text-stone-700 hover:border-charcoal disabled:opacity-30 disabled:cursor-not-allowed transition-colors text-sm font-semibold cursor-pointer"
                    >
                      +
                    </button>
                  </div>
                </div>

                {/* Bathrooms */}
                <div className="flex items-center justify-between">
                  <div className="text-sm font-semibold text-charcoal">Minimum Bathrooms</div>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      disabled={minBathrooms <= 0}
                      onClick={() => setMinBathrooms((b) => Math.max(0, b - 1))}
                      className="w-8 h-8 rounded-full border border-stone-300 flex items-center justify-center text-stone-700 hover:border-charcoal disabled:opacity-30 disabled:cursor-not-allowed transition-colors text-sm font-semibold cursor-pointer"
                    >
                      −
                    </button>
                    <span className="text-sm font-bold text-charcoal w-8 text-center">
                      {minBathrooms > 0 ? minBathrooms : 'Any'}
                    </span>
                    <button
                      type="button"
                      disabled={minBathrooms >= 10}
                      onClick={() => setMinBathrooms((b) => Math.min(10, b + 1))}
                      className="w-8 h-8 rounded-full border border-stone-300 flex items-center justify-center text-stone-700 hover:border-charcoal disabled:opacity-30 disabled:cursor-not-allowed transition-colors text-sm font-semibold cursor-pointer"
                    >
                      +
                    </button>
                  </div>
                </div>

                {/* Space Type */}
                <div className="pt-2">
                  <div className="text-xs font-semibold text-stone-600 mb-2">Type of place</div>
                  <div className="grid grid-cols-3 gap-2">
                    {(['ENTIRE_PLACE', 'PRIVATE_ROOM', 'SHARED_ROOM'] as SpaceType[]).map((st) => {
                      const isSelected = selectedSpaceTypes.includes(st);
                      return (
                        <button
                          key={st}
                          type="button"
                          onClick={() => handleToggleSpaceType(st)}
                          className={`px-3 py-2 rounded-xl border text-xs font-medium transition-all cursor-pointer ${
                            isSelected
                              ? 'border-burgundy bg-burgundy/5 text-burgundy font-semibold'
                              : 'border-stone-200 text-stone-700 hover:border-stone-300'
                          }`}
                        >
                          {SPACE_TYPE_LABELS[st]}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* 4. Booking Options (Instant Book) */}
              <div className="pt-5 border-t border-stone-100 flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-1.5 text-sm font-bold text-charcoal">
                    <Zap className="w-4 h-4 fill-[#E8A838] text-[#E8A838]" />
                    Instant Book
                  </div>
                  <p className="text-xs text-stone-400 mt-0.5">
                    Listings you can book without waiting for host approval
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setInstantBookOnly((v) => !v)}
                  className={`relative w-12 h-6 rounded-full transition-colors cursor-pointer ${instantBookOnly ? 'bg-burgundy' : 'bg-stone-300'
                    }`}
                >
                  <span
                    className={`block w-5 h-5 rounded-full bg-white shadow-sm transform transition-transform ${instantBookOnly ? 'translate-x-6' : 'translate-x-0.5'
                      }`}
                  />
                </button>
              </div>

              {/* 5. Amenities */}
              <div className="pt-5 border-t border-stone-100">
                <h3 className="text-xs font-bold uppercase tracking-wider text-stone-500 mb-3">
                  Amenities
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {POPULAR_AMENITIES.map((name) => {
                    const isSelected = selectedAmenities.includes(name);
                    return (
                      <button
                        key={name}
                        type="button"
                        onClick={() => handleToggleAmenity(name)}
                        className={`p-3 rounded-xl border text-left text-xs font-medium transition-all cursor-pointer flex items-center justify-between ${isSelected
                            ? 'border-burgundy bg-burgundy/5 text-burgundy font-semibold'
                            : 'border-stone-200 text-stone-700 hover:bg-stone-50'
                          }`}
                      >
                        <span>{name}</span>
                        {isSelected && <span className="text-burgundy text-xs font-bold">✓</span>}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="flex items-center justify-between px-6 py-4 border-t border-stone-100 bg-stone-50">
              <button
                type="button"
                onClick={handleClearAllFilters}
                className="text-xs font-semibold text-stone-600 hover:text-charcoal underline cursor-pointer"
              >
                Clear all
              </button>
              <button
                type="button"
                onClick={() => {
                  // Apply any pending custom price from inputs
                  if (minPriceInput || maxPriceInput) {
                    const minVal = minPriceInput ? parseFloat(minPriceInput) : undefined;
                    const maxVal = maxPriceInput ? parseFloat(maxPriceInput) : undefined;
                    setAppliedPriceRange({ min: minVal, max: maxVal });
                  }
                  setIsFilterModalOpen(false);
                }}
                className="px-6 py-2.5 rounded-xl bg-burgundy text-white text-xs font-semibold shadow-[2px_2px_0_#E8A838] hover:shadow-[1px_1px_0_#E8A838] hover:translate-x-[2px] hover:translate-y-[2px] transition-all cursor-pointer"
              >
                Show {filteredAccommodations.length} Stays
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ── Page Export with Suspense Boundary ─────────────────────────────────────────
export default function SearchPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-[1360px] mx-auto px-6 py-12">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {Array.from({ length: 8 }).map((_, i) => (
              <PropertyCardSkeleton key={i} />
            ))}
          </div>
        </div>
      }
    >
      <SearchInner />
    </Suspense>
  );
}
