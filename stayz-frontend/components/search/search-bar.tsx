'use client';

import { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { useRouter, useSearchParams, usePathname } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { Search, MapPin, ChevronLeft, ChevronRight, X, Calendar, Loader2, Plus, Minus } from 'lucide-react';
import { nominatimSearchDestinations, extractCity, type NominatimPlace } from '@/lib/nominatim';
import { accommodationsApi } from '@/lib/api';
import { formatGuestSummary } from '@/types';

// ── Helpers ───────────────────────────────────────────────────────────────────
function formatToYMD(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function parseYMD(str: string): Date {
  const [y, m, d] = str.split('-').map(Number);
  return new Date(y, m - 1, d);
}

function formatDisplayDate(str: string): string {
  if (!str) return '';
  const date = parseYMD(str);
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function debounce<T extends (...args: any[]) => void>(fn: T, ms: number) {
  let timer: ReturnType<typeof setTimeout>;
  return (...args: Parameters<T>) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), ms);
  };
}

// Fallback destinations matching Nominatim English (Accept-Language: en) city names
const FALLBACK_DESTINATIONS = [
  { city: 'Marrakesh', country: 'Morocco' },
  { city: 'Rabat', country: 'Morocco' },
  { city: 'Casablanca', country: 'Morocco' },
  { city: 'Fes', country: 'Morocco' },
  { city: 'Tangier', country: 'Morocco' },
  { city: 'Paris', country: 'France' },
];

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const DAY_LABELS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

type ActiveTab = 'where' | 'when' | 'who' | null;

// ── SearchBar Component ───────────────────────────────────────────────────────
export function SearchBar() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const containerRef = useRef<HTMLDivElement>(null);
  const whereInputRef = useRef<HTMLInputElement>(null);

  const [activeTab, setActiveTab] = useState<ActiveTab>(null);
  const [city, setCity] = useState('');
  const [checkIn, setCheckIn] = useState('');
  const [checkOut, setCheckOut] = useState('');
  const [hoverDate, setHoverDate] = useState<string | null>(null);
  const [adults, setAdults] = useState(0);
  const [children, setChildren] = useState(0);
  const [infants, setInfants] = useState(0);
  const [pets, setPets] = useState(0);

  // Live published accommodations (cached with HomePage) for accurate city suggestions
  const { data: publishedStays = [] } = useQuery({
    queryKey: ['accommodations'],
    queryFn: accommodationsApi.getPublished,
    staleTime: 5 * 60 * 1000,
  });

  const suggestedDestinations = useMemo(() => {
    const cityMap = new Map<string, { city: string; country: string; count: number }>();

    for (const stay of publishedStays) {
      const c = stay.city?.trim();
      const country = stay.country?.trim() || '';
      if (!c) continue;
      const key = `${c.toLowerCase()}|${country.toLowerCase()}`;
      const existing = cityMap.get(key);
      if (existing) {
        existing.count += 1;
      } else {
        cityMap.set(key, { city: c, country, count: 1 });
      }
    }

    const list = Array.from(cityMap.values()).sort((a, b) => b.count - a.count);
    for (const fb of FALLBACK_DESTINATIONS) {
      if (list.length >= 6) break;
      const alreadyHas = list.some(
        (d) => d.city.toLowerCase() === fb.city.toLowerCase()
      );
      if (!alreadyHas) {
        list.push({ ...fb, count: 0 });
      }
    }

    return list.slice(0, 6);
  }, [publishedStays]);

  // Nominatim suggestions
  const [suggestions, setSuggestions] = useState<NominatimPlace[]>([]);
  const [suggestionsLoading, setSuggestionsLoading] = useState(false);
  const searchReqIdRef = useRef(0);

  // Sync state with URL search params
  useEffect(() => {
    if (pathname === '/') {
      setCity(''); setCheckIn(''); setCheckOut('');
      setAdults(0); setChildren(0); setInfants(0); setPets(0);
      setActiveTab(null);
    } else if (pathname.startsWith('/search')) {
      setCity(searchParams?.get('city') ?? '');
      setCheckIn(searchParams?.get('checkIn') ?? '');
      setCheckOut(searchParams?.get('checkOut') ?? '');
      const paramAdults = Number(searchParams?.get('adults')) || 0;
      const paramChildren = Number(searchParams?.get('children')) || 0;
      const paramInfants = Number(searchParams?.get('infants')) || 0;
      const paramPets = Number(searchParams?.get('pets')) || 0;
      const paramGuests = Number(searchParams?.get('guests')) || 0;
      if (paramAdults > 0 || paramChildren > 0 || paramInfants > 0 || paramPets > 0) {
        setAdults(paramAdults);
        setChildren(paramChildren);
        setInfants(paramInfants);
        setPets(paramPets);
      } else {
        setAdults(paramGuests);
        setChildren(0);
        setInfants(0);
        setPets(0);
      }
    }
  }, [pathname, searchParams]);

  // Listen for reset events
  useEffect(() => {
    const handleReset = () => {
      setCity(''); setCheckIn(''); setCheckOut('');
      setAdults(0); setChildren(0); setInfants(0); setPets(0);
      setActiveTab(null);
    };
    window.addEventListener('reset-search-bar', handleReset);
    return () => window.removeEventListener('reset-search-bar', handleReset);
  }, []);

  // Calendar month view
  const today = new Date();
  const [viewDate, setViewDate] = useState(new Date(today.getFullYear(), today.getMonth(), 1));
  const todayStr = formatToYMD(today);

  useEffect(() => {
    if (activeTab === 'where') setTimeout(() => whereInputRef.current?.focus(), 50);
  }, [activeTab]);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setActiveTab(null);
      }
    }
    if (activeTab) document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [activeTab]);

  // ── Nominatim autocomplete (debounced 350ms) ──────────────────────────────
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const fetchSuggestions = useCallback(
    debounce(async (q: string, reqId: number) => {
      if (q.trim().length < 2) {
        if (searchReqIdRef.current === reqId) {
          setSuggestions([]);
          setSuggestionsLoading(false);
        }
        return;
      }
      try {
        const results = await nominatimSearchDestinations(q, 6);
        if (searchReqIdRef.current === reqId) {
          setSuggestions(results);
        }
      } catch {
        if (searchReqIdRef.current === reqId) {
          setSuggestions([]);
        }
      }
      if (searchReqIdRef.current === reqId) {
        setSuggestionsLoading(false);
      }
    }, 350),
    []
  );

  useEffect(() => {
    const reqId = ++searchReqIdRef.current;
    if (activeTab === 'where' && city.trim().length >= 2) {
      setSuggestionsLoading(true);
      fetchSuggestions(city, reqId);
    } else {
      setSuggestions([]);
      setSuggestionsLoading(false);
    }
  }, [city, activeTab, fetchSuggestions]);

  const handleSearch = () => {
    const params = new URLSearchParams();
    if (city.trim()) params.set('city', city.trim());
    if (checkIn) params.set('checkIn', checkIn);
    if (checkOut) params.set('checkOut', checkOut);
    const countedGuests = adults + children;
    if (countedGuests > 0) params.set('guests', String(countedGuests));
    if (adults > 0) params.set('adults', String(adults));
    if (children > 0) params.set('children', String(children));
    if (infants > 0) params.set('infants', String(infants));
    if (pets > 0) params.set('pets', String(pets));
    router.push(`/search?${params.toString()}`);
    setActiveTab(null);
  };

  const handleDayClick = (dateStr: string) => {
    if (!checkIn || (checkIn && checkOut)) {
      setCheckIn(dateStr); setCheckOut('');
    } else if (checkIn && !checkOut) {
      if (dateStr >= checkIn) setCheckOut(dateStr);
      else { setCheckIn(dateStr); setCheckOut(''); }
    }
  };

  const prevMonth = () => setViewDate(new Date(viewDate.getFullYear(), viewDate.getMonth() - 1, 1));
  const nextMonth = () => setViewDate(new Date(viewDate.getFullYear(), viewDate.getMonth() + 1, 1));
  const canGoPrev =
    viewDate.getFullYear() > today.getFullYear() ||
    (viewDate.getFullYear() === today.getFullYear() && viewDate.getMonth() > today.getMonth());

  const getMonthDays = (year: number, month: number) => {
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const days: ({ dateStr: string; dayNum: number; isPast: boolean } | null)[] = [];
    for (let i = 0; i < firstDay; i++) days.push(null);
    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = formatToYMD(new Date(year, month, d));
      days.push({ dateStr, dayNum: d, isPast: dateStr < todayStr });
    }
    return days;
  };

  const secondMonthDate = new Date(viewDate.getFullYear(), viewDate.getMonth() + 1, 1);

  const hasQuery = city.trim().length >= 2;

  return (
    <>
      {activeTab && (
        <div
          className="fixed top-16 inset-x-0 bottom-0 bg-black/20 z-40 transition-opacity duration-200"
          onClick={() => setActiveTab(null)}
        />
      )}

      <div className="flex-1 flex justify-center z-50">
        <div ref={containerRef} className="relative max-w-[620px] w-full">
          {/* Main Search Bar Shell */}
          <div
            className={`grid grid-cols-3 items-stretch w-full border rounded-xl transition-all duration-200 ${
              activeTab
                ? 'bg-[#EAE6DF] border-[#D8D2C7] shadow-lg'
                : 'bg-white border-[#E0DBD4] shadow-xs hover:shadow-md'
            }`}
          >
            {/* 1. WHERE */}
            <div
              onClick={() => setActiveTab('where')}
              className={`relative min-w-0 px-4 py-2 cursor-pointer transition-all flex flex-col justify-center ${
                activeTab === 'where'
                  ? 'bg-white shadow-[0_2px_10px_rgba(0,0,0,0.12)] rounded-lg z-10'
                  : 'hover:bg-[#F7F5F2] rounded-l-xl'
              }`}
            >
              <div className="text-[9px] font-bold tracking-[0.12em] uppercase text-[#999]">Where</div>
              {activeTab === 'where' ? (
                <div className="flex items-center gap-1 mt-0.5">
                  <input
                    ref={whereInputRef}
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="Search destinations"
                    className="w-full text-[13px] font-semibold text-[#1E1E1E] placeholder:text-[#aaa] focus:outline-none bg-transparent"
                  />
                  {city && (
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); setCity(''); setSuggestions([]); }}
                      className="w-4 h-4 rounded-full bg-[#E0DBD4] hover:bg-[#bbb] flex items-center justify-center text-[#555] shrink-0"
                    >
                      <X size={10} />
                    </button>
                  )}
                </div>
              ) : (
                <div className="text-[13px] font-semibold text-[#1E1E1E] mt-0.5 truncate">
                  {city || 'Search destinations'}
                </div>
              )}
              {!activeTab && <div className="absolute right-0 top-2 bottom-2 w-[1px] bg-[#E0DBD4]" />}
            </div>

            {/* 2. WHEN */}
            <div
              onClick={() => setActiveTab('when')}
              className={`relative min-w-0 px-4 py-2 cursor-pointer transition-all flex flex-col justify-center ${
                activeTab === 'when'
                  ? 'bg-white shadow-[0_2px_10px_rgba(0,0,0,0.12)] rounded-lg z-10'
                  : 'hover:bg-[#F7F5F2]'
              }`}
            >
              <div className="text-[9px] font-bold tracking-[0.12em] uppercase text-[#999]">When</div>
              <div className="text-[13px] font-semibold text-[#1E1E1E] mt-0.5 truncate">
                {checkIn && checkOut
                  ? `${formatDisplayDate(checkIn)} – ${formatDisplayDate(checkOut)}`
                  : checkIn
                  ? `${formatDisplayDate(checkIn)} – ...`
                  : 'Add dates'}
              </div>
              {!activeTab && <div className="absolute right-0 top-2 bottom-2 w-[1px] bg-[#E0DBD4]" />}
            </div>

            {/* 3. WHO */}
            <div
              onClick={() => setActiveTab('who')}
              className={`relative min-w-0 pl-4 pr-1.5 py-1.5 cursor-pointer transition-all flex items-center justify-between gap-1.5 ${
                activeTab === 'who'
                  ? 'bg-white shadow-[0_2px_10px_rgba(0,0,0,0.12)] rounded-lg z-10'
                  : 'hover:bg-[#F7F5F2] rounded-r-xl'
              }`}
            >
              <div className="min-w-0 flex-1">
                <div className="text-[9px] font-bold tracking-[0.12em] uppercase text-[#999]">Who</div>
                <div className="text-[13px] font-semibold text-[#1E1E1E] mt-0.5 truncate">
                  {formatGuestSummary({ adults, children, infants, pets })}
                </div>
              </div>
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); handleSearch(); }}
                className={`bg-[#6E1E2A] text-white h-9 rounded-lg flex items-center justify-center transition-all shrink-0 font-semibold text-[13px] shadow-xs hover:bg-[#5a1822] ${
                  activeTab ? 'px-3.5 gap-1.5' : 'w-9'
                }`}
              >
                <Search size={14} strokeWidth={2.5} />
                {activeTab && <span className="hidden md:inline">Search</span>}
              </button>
            </div>
          </div>

          {/* ── DROPDOWN: WHERE ── */}
          {activeTab === 'where' && (
            <div className="absolute top-[calc(100%+8px)] left-0 w-80 bg-white border border-[#E0DBD4] rounded-2xl shadow-xl p-3 z-50 animate-in fade-in zoom-in-95 duration-150">
              {!hasQuery ? (
                <>
                  <div className="px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.08em] text-[#999]">
                    Suggested destinations
                  </div>
                  <div className="space-y-0.5">
                    {suggestedDestinations
                      .filter(
                        (d) =>
                          !city.trim() ||
                          d.city.toLowerCase().includes(city.trim().toLowerCase()) ||
                          d.country.toLowerCase().includes(city.trim().toLowerCase())
                      )
                      .map((dest) => (
                        <button
                          key={`${dest.city}-${dest.country}`}
                          type="button"
                          onClick={() => {
                            setCity(dest.city);
                            setSuggestions([]);
                            setActiveTab('when');
                          }}
                          className="w-full flex items-center gap-3 px-3 py-2 rounded-xl hover:bg-[#F5F4F2] text-left transition-colors cursor-pointer"
                        >
                          <div className="w-8 h-8 rounded-lg bg-[#EDE9E4] flex items-center justify-center shrink-0 text-[#6E1E2A]">
                            <MapPin size={16} />
                          </div>
                          <div>
                            <div className="text-[13px] font-bold text-[#1E1E1E]">{dest.city}</div>
                            <div className="text-[11px] text-[#888]">{dest.country}</div>
                          </div>
                        </button>
                      ))}
                  </div>
                </>
              ) : suggestionsLoading ? (
                <div className="px-3 py-4 flex items-center gap-2.5 text-[12px] text-[#777]">
                  <Loader2 className="w-4 h-4 animate-spin text-[#6E1E2A]" />
                  <span>Searching locations...</span>
                </div>
              ) : suggestions.length > 0 ? (
                <>
                  <div className="px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.08em] text-[#999]">
                    Suggestions
                  </div>
                  <div className="space-y-0.5">
                    {suggestions.slice(0, 6).map((place) => {
                      const cityName = extractCity(place);
                      const country = place.address.country || '';
                      const primaryTitle = cityName || place.display_name.split(',')[0];
                      return (
                        <button
                          key={place.place_id}
                          type="button"
                          onClick={() => {
                            setCity(primaryTitle);
                            setSuggestions([]);
                            setActiveTab('when');
                          }}
                          className="w-full flex items-center gap-3 px-3 py-2 rounded-xl hover:bg-[#F5F4F2] text-left transition-colors cursor-pointer"
                        >
                          <div className="w-8 h-8 rounded-lg bg-[#EDE9E4] flex items-center justify-center shrink-0 text-[#6E1E2A]">
                            <MapPin size={16} />
                          </div>
                          <div>
                            <div className="text-[13px] font-bold text-[#1E1E1E]">{primaryTitle}</div>
                            <div className="text-[11px] text-[#888]">
                              {[cityName && cityName !== primaryTitle ? cityName : '', country].filter(Boolean).join(', ')}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => setActiveTab('when')}
                  className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-[#F5F4F2] text-left transition-colors cursor-pointer"
                >
                  <div className="w-8 h-8 rounded-lg bg-[#6E1E2A]/10 flex items-center justify-center shrink-0 text-[#6E1E2A]">
                    <Search size={15} />
                  </div>
                  <div>
                    <div className="text-[13px] font-bold text-[#1E1E1E]">Search &quot;{city.trim()}&quot;</div>
                    <div className="text-[11px] text-[#888]">No location suggestions found</div>
                  </div>
                </button>
              )}
            </div>
          )}

          {/* ── DROPDOWN: WHEN ── */}
          {activeTab === 'when' && (
            <div className="absolute top-[calc(100%+8px)] left-1/2 -translate-x-1/2 w-[95vw] max-w-[680px] bg-white border border-[#E0DBD4] rounded-2xl shadow-xl p-5 z-50 animate-in fade-in zoom-in-95 duration-150">
              <div className="flex items-center justify-between pb-3 mb-4 border-b border-[#F0EDE9]">
                <div className="flex items-center gap-2">
                  <Calendar size={16} className="text-[#6E1E2A]" />
                  <span className="text-[13px] font-bold text-[#1E1E1E]">
                    {checkIn && checkOut
                      ? `${formatDisplayDate(checkIn)} – ${formatDisplayDate(checkOut)}`
                      : checkIn ? 'Select check-out date' : 'Select check-in date'}
                  </span>
                </div>
                {(checkIn || checkOut) && (
                  <button
                    onClick={() => { setCheckIn(''); setCheckOut(''); }}
                    className="text-[12px] font-semibold text-[#6E1E2A] hover:underline"
                  >
                    Clear dates
                  </button>
                )}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-8 relative">
                <button
                  disabled={!canGoPrev}
                  onClick={prevMonth}
                  className="absolute -top-1 left-0 w-8 h-8 rounded-full border border-[#E0DBD4] flex items-center justify-center hover:bg-[#F5F4F2] disabled:opacity-30 disabled:cursor-not-allowed transition-colors z-10"
                >
                  <ChevronLeft size={16} />
                </button>
                <button
                  onClick={nextMonth}
                  className="absolute -top-1 right-0 w-8 h-8 rounded-full border border-[#E0DBD4] flex items-center justify-center hover:bg-[#F5F4F2] transition-colors z-10"
                >
                  <ChevronRight size={16} />
                </button>
                <MonthGrid
                  year={viewDate.getFullYear()} month={viewDate.getMonth()}
                  checkIn={checkIn} checkOut={checkOut} hoverDate={hoverDate}
                  onDayClick={handleDayClick} onDayHover={setHoverDate} getMonthDays={getMonthDays}
                />
                <MonthGrid
                  year={secondMonthDate.getFullYear()} month={secondMonthDate.getMonth()}
                  checkIn={checkIn} checkOut={checkOut} hoverDate={hoverDate}
                  onDayClick={handleDayClick} onDayHover={setHoverDate} getMonthDays={getMonthDays}
                />
              </div>
            </div>
          )}

          {/* ── DROPDOWN: WHO ── */}
          {activeTab === 'who' && (
            <div className="absolute top-[calc(100%+8px)] right-0 w-80 bg-white border border-[#E0DBD4] rounded-2xl shadow-xl p-4 z-50 animate-in fade-in zoom-in-95 duration-150 divide-y divide-[#F0EDE9]">
              {/* Adults */}
              <div className="flex items-center justify-between py-3 first:pt-1">
                <div>
                  <div className="text-[14px] font-bold text-[#1E1E1E]">Adults</div>
                  <div className="text-[11px] text-[#888]">Ages 13 or above</div>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    disabled={adults <= 0 || (adults === 1 && (children > 0 || infants > 0 || pets > 0))}
                    onClick={() => setAdults((a) => Math.max(0, a - 1))}
                    className="w-8 h-8 rounded-full border border-[#D5D0C7] flex items-center justify-center text-[#555] hover:border-[#1E1E1E] hover:text-[#1E1E1E] disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
                  ><Minus size={14} strokeWidth={2.2} /></button>
                  <span className="text-[14px] font-bold text-[#1E1E1E] w-5 text-center tabular-nums">{adults}</span>
                  <button
                    type="button"
                    disabled={adults + children >= 16}
                    onClick={() => setAdults((a) => a + 1)}
                    className="w-8 h-8 rounded-full border border-[#D5D0C7] flex items-center justify-center text-[#555] hover:border-[#1E1E1E] hover:text-[#1E1E1E] disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
                  ><Plus size={14} strokeWidth={2.2} /></button>
                </div>
              </div>

              {/* Children */}
              <div className="flex items-center justify-between py-3">
                <div>
                  <div className="text-[14px] font-bold text-[#1E1E1E]">Children</div>
                  <div className="text-[11px] text-[#888]">Ages 2–12</div>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    disabled={children <= 0}
                    onClick={() => setChildren((c) => Math.max(0, c - 1))}
                    className="w-8 h-8 rounded-full border border-[#D5D0C7] flex items-center justify-center text-[#555] hover:border-[#1E1E1E] hover:text-[#1E1E1E] disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
                  ><Minus size={14} strokeWidth={2.2} /></button>
                  <span className="text-[14px] font-bold text-[#1E1E1E] w-5 text-center tabular-nums">{children}</span>
                  <button
                    type="button"
                    disabled={adults + children >= 16}
                    onClick={() => {
                      if (adults === 0) setAdults(1);
                      setChildren((c) => c + 1);
                    }}
                    className="w-8 h-8 rounded-full border border-[#D5D0C7] flex items-center justify-center text-[#555] hover:border-[#1E1E1E] hover:text-[#1E1E1E] disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
                  ><Plus size={14} strokeWidth={2.2} /></button>
                </div>
              </div>

              {/* Infants */}
              <div className="flex items-center justify-between py-3">
                <div>
                  <div className="text-[14px] font-bold text-[#1E1E1E]">Infants</div>
                  <div className="text-[11px] text-[#888]">Under 2</div>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    disabled={infants <= 0}
                    onClick={() => setInfants((i) => Math.max(0, i - 1))}
                    className="w-8 h-8 rounded-full border border-[#D5D0C7] flex items-center justify-center text-[#555] hover:border-[#1E1E1E] hover:text-[#1E1E1E] disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
                  ><Minus size={14} strokeWidth={2.2} /></button>
                  <span className="text-[14px] font-bold text-[#1E1E1E] w-5 text-center tabular-nums">{infants}</span>
                  <button
                    type="button"
                    disabled={infants >= 5}
                    onClick={() => {
                      if (adults === 0) setAdults(1);
                      setInfants((i) => Math.min(5, i + 1));
                    }}
                    className="w-8 h-8 rounded-full border border-[#D5D0C7] flex items-center justify-center text-[#555] hover:border-[#1E1E1E] hover:text-[#1E1E1E] disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
                  ><Plus size={14} strokeWidth={2.2} /></button>
                </div>
              </div>

              {/* Pets */}
              <div className="flex items-center justify-between py-3 last:pb-1">
                <div>
                  <div className="text-[14px] font-bold text-[#1E1E1E]">Pets</div>
                  <div className="text-[11px] text-[#888]">Bringing a service or pet animal?</div>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    disabled={pets <= 0}
                    onClick={() => setPets((p) => Math.max(0, p - 1))}
                    className="w-8 h-8 rounded-full border border-[#D5D0C7] flex items-center justify-center text-[#555] hover:border-[#1E1E1E] hover:text-[#1E1E1E] disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
                  ><Minus size={14} strokeWidth={2.2} /></button>
                  <span className="text-[14px] font-bold text-[#1E1E1E] w-5 text-center tabular-nums">{pets}</span>
                  <button
                    type="button"
                    disabled={pets >= 5}
                    onClick={() => {
                      if (adults === 0) setAdults(1);
                      setPets((p) => Math.min(5, p + 1));
                    }}
                    className="w-8 h-8 rounded-full border border-[#D5D0C7] flex items-center justify-center text-[#555] hover:border-[#1E1E1E] hover:text-[#1E1E1E] disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
                  ><Plus size={14} strokeWidth={2.2} /></button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
}

// ── Subcomponent: Month Grid ──────────────────────────────────────────────────
function MonthGrid({
  year, month, checkIn, checkOut, hoverDate, onDayClick, onDayHover, getMonthDays,
}: {
  year: number; month: number; checkIn: string; checkOut: string; hoverDate: string | null;
  onDayClick: (d: string) => void; onDayHover: (d: string | null) => void;
  getMonthDays: (y: number, m: number) => ({ dateStr: string; dayNum: number; isPast: boolean } | null)[];
}) {
  const days = getMonthDays(year, month);
  return (
    <div>
      <div className="text-center font-bold text-[14px] text-[#1E1E1E] mb-3">
        {MONTH_NAMES[month]} {year}
      </div>
      <div className="grid grid-cols-7 text-center mb-1">
        {DAY_LABELS.map((d, i) => (
          <span key={i} className="text-[11px] font-semibold text-[#aaa] py-1">{d}</span>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-y-1">
        {days.map((day, idx) => {
          if (!day) return <div key={`empty-${idx}`} className="h-9 w-9" />;
          const isCheckIn = day.dateStr === checkIn;
          const isCheckOut = day.dateStr === checkOut;
          const isHoverEnd = Boolean(checkIn && !checkOut && hoverDate && day.dateStr === hoverDate && hoverDate > checkIn);
          const isExactEndpoint = isCheckIn || isCheckOut || isHoverEnd;
          const inRange = Boolean(checkIn && checkOut && day.dateStr > checkIn && day.dateStr < checkOut);
          const inHoverRange = Boolean(checkIn && !checkOut && hoverDate && day.dateStr > checkIn && day.dateStr < hoverDate);
          const isMiddleDay = inRange || inHoverRange;
          return (
            <div key={day.dateStr} onMouseEnter={() => onDayHover(day.dateStr)} onMouseLeave={() => onDayHover(null)} className="h-9 flex items-center justify-center relative">
              {isMiddleDay && (
                <div className={`absolute inset-y-0 inset-x-0 bg-[#6E1E2A]/10 ${idx % 7 === 0 ? 'rounded-l-full' : ''} ${idx % 7 === 6 ? 'rounded-r-full' : ''}`} />
              )}
              {isCheckIn && (checkOut || (hoverDate && hoverDate > checkIn)) && (
                <div className="absolute inset-y-0 left-1/2 right-0 bg-[#6E1E2A]/10" />
              )}
              {((isCheckOut && checkIn && checkIn !== checkOut) || isHoverEnd) && (
                <div className="absolute inset-y-0 left-0 right-1/2 bg-[#6E1E2A]/10" />
              )}
              <button
                type="button" disabled={day.isPast}
                onClick={() => onDayClick(day.dateStr)}
                className={`relative z-10 h-9 w-9 flex items-center justify-center rounded-full text-[12px] font-semibold transition-all ${
                  isExactEndpoint ? 'bg-[#6E1E2A] text-white shadow-xs font-bold'
                  : inRange || inHoverRange ? 'text-[#6E1E2A] font-bold hover:bg-[#6E1E2A] hover:text-white'
                  : day.isPast ? 'text-[#ccc] cursor-not-allowed'
                  : 'text-[#1E1E1E] hover:bg-[#F2ECE4]'
                }`}
              >
                {day.dayNum}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
