'use client';

import { useState, useRef, useEffect } from 'react';
import { useRouter, useSearchParams, usePathname } from 'next/navigation';
import { Search, MapPin, ChevronLeft, ChevronRight, X, Calendar } from 'lucide-react';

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

const POPULAR_DESTINATIONS = [
  { city: 'Rabat', country: 'Morocco' },
  { city: 'Marrakech', country: 'Morocco' },
  { city: 'Casablanca', country: 'Morocco' },
  { city: 'Paris', country: 'France' },
  { city: 'London', country: 'United Kingdom' },
  { city: 'New York', country: 'United States' },
  { city: 'Rome', country: 'Italy' },
  { city: 'Tokyo', country: 'Japan' },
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
  const [guests, setGuests] = useState(0);

  // Sync state with URL search params (or reset when navigating back to home '/')
  useEffect(() => {
    if (pathname === '/') {
      setCity('');
      setCheckIn('');
      setCheckOut('');
      setGuests(0);
      setActiveTab(null);
    } else if (pathname.startsWith('/search')) {
      const urlCity = searchParams?.get('city');
      const urlCheckIn = searchParams?.get('checkIn');
      const urlCheckOut = searchParams?.get('checkOut');
      const urlGuests = searchParams?.get('guests');

      setCity(urlCity ?? '');
      setCheckIn(urlCheckIn ?? '');
      setCheckOut(urlCheckOut ?? '');
      setGuests(Number(urlGuests) || 0);
    }
  }, [pathname, searchParams]);

  // Listen for reset events (e.g. clicking the Stayz logo)
  useEffect(() => {
    const handleReset = () => {
      setCity('');
      setCheckIn('');
      setCheckOut('');
      setGuests(0);
      setActiveTab(null);
    };
    window.addEventListener('reset-search-bar', handleReset);
    return () => window.removeEventListener('reset-search-bar', handleReset);
  }, []);

  // Calendar month view (starts at current month)
  const today = new Date();
  const [viewDate, setViewDate] = useState(new Date(today.getFullYear(), today.getMonth(), 1));

  const todayStr = formatToYMD(today);

  // Focus destination input when 'where' tab opens
  useEffect(() => {
    if (activeTab === 'where') {
      setTimeout(() => {
        whereInputRef.current?.focus();
      }, 50);
    }
  }, [activeTab]);

  // Click outside listener
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setActiveTab(null);
      }
    }
    if (activeTab) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [activeTab]);

  // Handle Search Submission
  const handleSearch = () => {
    const params = new URLSearchParams();
    if (city.trim()) params.set('city', city.trim());
    if (checkIn) params.set('checkIn', checkIn);
    if (checkOut) params.set('checkOut', checkOut);
    if (guests > 0) params.set('guests', String(guests));

    router.push(`/search?${params.toString()}`);
    setActiveTab(null);
  };

  // Calendar Day Click Logic — stays in 'when' tab without auto-switching
  const handleDayClick = (dateStr: string) => {
    if (!checkIn || (checkIn && checkOut)) {
      setCheckIn(dateStr);
      setCheckOut('');
    } else if (checkIn && !checkOut) {
      if (dateStr >= checkIn) {
        setCheckOut(dateStr);
      } else {
        setCheckIn(dateStr);
        setCheckOut('');
      }
    }
  };

  // Filtered destination suggestions
  const suggestions = city.trim()
    ? POPULAR_DESTINATIONS.filter(
        (d) =>
          d.city.toLowerCase().includes(city.toLowerCase()) ||
          d.country.toLowerCase().includes(city.toLowerCase())
      )
    : POPULAR_DESTINATIONS;

  // Calendar Navigation
  const prevMonth = () => {
    setViewDate(new Date(viewDate.getFullYear(), viewDate.getMonth() - 1, 1));
  };

  const nextMonth = () => {
    setViewDate(new Date(viewDate.getFullYear(), viewDate.getMonth() + 1, 1));
  };

  const canGoPrev =
    viewDate.getFullYear() > today.getFullYear() ||
    (viewDate.getFullYear() === today.getFullYear() && viewDate.getMonth() > today.getMonth());

  // Generate Month Days Helper
  const getMonthDays = (year: number, month: number) => {
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const days: ({ dateStr: string; dayNum: number; isPast: boolean } | null)[] = [];
    for (let i = 0; i < firstDay; i++) {
      days.push(null);
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = formatToYMD(new Date(year, month, d));
      days.push({
        dateStr,
        dayNum: d,
        isPast: dateStr < todayStr,
      });
    }
    return days;
  };

  // Second month for dual view
  const secondMonthDate = new Date(viewDate.getFullYear(), viewDate.getMonth() + 1, 1);

  return (
    <>
      {/* Background dimming overlay when active — below navbar with no blur */}
      {activeTab && (
        <div
          className="fixed top-16 inset-x-0 bottom-0 bg-black/20 z-40 transition-opacity duration-200"
          onClick={() => setActiveTab(null)}
        />
      )}

      <div className="flex-1 flex justify-center z-50">
        <div ref={containerRef} className="relative max-w-[620px] w-full">
          {/* Main Search Bar Shell — 3 strictly equal columns */}
          <div
            className={`grid grid-cols-3 items-stretch w-full border rounded-xl transition-all duration-200 ${
              activeTab
                ? 'bg-[#EAE6DF] border-[#D8D2C7] shadow-lg'
                : 'bg-white border-[#E0DBD4] shadow-xs hover:shadow-md'
            }`}
          >
          {/* 1. WHERE (1/3 of total width) */}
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
                    onClick={(e) => {
                      e.stopPropagation();
                      setCity('');
                    }}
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
            {/* Divider */}
            {!activeTab && <div className="absolute right-0 top-2 bottom-2 w-[1px] bg-[#E0DBD4]" />}
          </div>

          {/* 2. WHEN (1/3 of total width) */}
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
            {/* Divider */}
            {!activeTab && <div className="absolute right-0 top-2 bottom-2 w-[1px] bg-[#E0DBD4]" />}
          </div>

          {/* 3. WHO (1/3 of total width — contains Search button) */}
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
                {guests > 1 ? `${guests} guests` : guests === 1 ? '1 guest' : 'Add guests'}
              </div>
            </div>

            {/* SEARCH BUTTON inside WHO section */}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handleSearch();
              }}
              className={`bg-[#6E1E2A] text-white h-9 rounded-lg flex items-center justify-center transition-all shrink-0 font-semibold text-[13px] shadow-xs hover:bg-[#5a1822] ${
                activeTab ? 'px-3.5 gap-1.5' : 'w-9'
              }`}
            >
              <Search size={14} strokeWidth={2.5} />
              {activeTab && <span className="hidden md:inline">Search</span>}
            </button>
          </div>
        </div>

        {/* ── DROPDOWN POPOVER: WHERE ── */}
        {activeTab === 'where' && (
          <div className="absolute top-[calc(100%+8px)] left-0 w-80 bg-white border border-[#E0DBD4] rounded-2xl shadow-xl p-3 z-50 animate-in fade-in zoom-in-95 duration-150">
            <div className="px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.08em] text-[#999]">
              {city.trim() ? 'Matching destinations' : 'Popular destinations'}
            </div>

            {/* Custom search item if user typed something */}
            {city.trim() && (
              <div className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl bg-[#F5F4F2] text-left">
                <div className="w-8 h-8 rounded-lg bg-[#6E1E2A]/10 flex items-center justify-center shrink-0 text-[#6E1E2A]">
                  <Search size={15} />
                </div>
                <div>
                  <div className="text-[13px] font-bold text-[#1E1E1E]">Search &quot;{city.trim()}&quot;</div>
                  <div className="text-[11px] text-[#888]">Anywhere in {city.trim()}</div>
                </div>
              </div>
            )}

            <div className="space-y-0.5 mt-1">
              {suggestions.slice(0, 6).map((dest) => (
                <button
                  key={`${dest.city}-${dest.country}`}
                  onClick={() => {
                    setCity(dest.city);
                  }}
                  className="w-full flex items-center gap-3 px-3 py-2 rounded-xl hover:bg-[#F5F4F2] text-left transition-colors"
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
          </div>
        )}

        {/* ── DROPDOWN POPOVER: WHEN (CALENDAR RANGE) ── */}
        {activeTab === 'when' && (
          <div className="absolute top-[calc(100%+8px)] left-1/2 -translate-x-1/2 w-[95vw] max-w-[680px] bg-white border border-[#E0DBD4] rounded-2xl shadow-xl p-5 z-50 animate-in fade-in zoom-in-95 duration-150">
            {/* Header info bar */}
            <div className="flex items-center justify-between pb-3 mb-4 border-b border-[#F0EDE9]">
              <div className="flex items-center gap-2">
                <Calendar size={16} className="text-[#6E1E2A]" />
                <span className="text-[13px] font-bold text-[#1E1E1E]">
                  {checkIn && checkOut
                    ? `${formatDisplayDate(checkIn)} – ${formatDisplayDate(checkOut)}`
                    : checkIn
                    ? 'Select check-out date'
                    : 'Select check-in date'}
                </span>
              </div>
              {(checkIn || checkOut) && (
                <button
                  onClick={() => {
                    setCheckIn('');
                    setCheckOut('');
                  }}
                  className="text-[12px] font-semibold text-[#6E1E2A] hover:underline"
                >
                  Clear dates
                </button>
              )}
            </div>

            {/* Dual month grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-8 relative">
              {/* Prev / Next buttons */}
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

              {/* Month 1 */}
              <MonthGrid
                year={viewDate.getFullYear()}
                month={viewDate.getMonth()}
                checkIn={checkIn}
                checkOut={checkOut}
                hoverDate={hoverDate}
                onDayClick={handleDayClick}
                onDayHover={setHoverDate}
                getMonthDays={getMonthDays}
              />

              {/* Month 2 */}
              <MonthGrid
                year={secondMonthDate.getFullYear()}
                month={secondMonthDate.getMonth()}
                checkIn={checkIn}
                checkOut={checkOut}
                hoverDate={hoverDate}
                onDayClick={handleDayClick}
                onDayHover={setHoverDate}
                getMonthDays={getMonthDays}
              />
            </div>
          </div>
        )}

        {/* ── DROPDOWN POPOVER: WHO (GUESTS COUNTER) ── */}
        {activeTab === 'who' && (
          <div className="absolute top-[calc(100%+8px)] right-0 w-72 bg-white border border-[#E0DBD4] rounded-2xl shadow-xl p-4 z-50 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between py-1">
              <div>
                <div className="text-[14px] font-bold text-[#1E1E1E]">Guests</div>
                <div className="text-[11px] text-[#888]">Number of guests staying</div>
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  disabled={guests <= 0}
                  onClick={() => setGuests((g) => Math.max(0, g - 1))}
                  className="w-8 h-8 rounded-full border border-[#D5D0C7] flex items-center justify-center text-[#555] hover:border-[#1E1E1E] disabled:opacity-30 disabled:cursor-not-allowed transition-colors text-[16px] font-semibold"
                >
                  −
                </button>
                <span className="text-[14px] font-bold text-[#1E1E1E] w-4 text-center">
                  {guests}
                </span>
                <button
                  type="button"
                  disabled={guests >= 16}
                  onClick={() => setGuests((g) => Math.min(16, g + 1))}
                  className="w-8 h-8 rounded-full border border-[#D5D0C7] flex items-center justify-center text-[#555] hover:border-[#1E1E1E] disabled:opacity-30 disabled:cursor-not-allowed transition-colors text-[16px] font-semibold"
                >
                  +
                </button>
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
  year,
  month,
  checkIn,
  checkOut,
  hoverDate,
  onDayClick,
  onDayHover,
  getMonthDays,
}: {
  year: number;
  month: number;
  checkIn: string;
  checkOut: string;
  hoverDate: string | null;
  onDayClick: (d: string) => void;
  onDayHover: (d: string | null) => void;
  getMonthDays: (y: number, m: number) => ({ dateStr: string; dayNum: number; isPast: boolean } | null)[];
}) {
  const days = getMonthDays(year, month);

  return (
    <div>
      <div className="text-center font-bold text-[14px] text-[#1E1E1E] mb-3">
        {MONTH_NAMES[month]} {year}
      </div>

      {/* Weekday initials */}
      <div className="grid grid-cols-7 text-center mb-1">
        {DAY_LABELS.map((d, i) => (
          <span key={i} className="text-[11px] font-semibold text-[#aaa] py-1">
            {d}
          </span>
        ))}
      </div>

      {/* Days grid */}
      <div className="grid grid-cols-7 gap-y-1">
        {days.map((day, idx) => {
          if (!day) {
            return <div key={`empty-${idx}`} className="h-9 w-9" />;
          }

          const isCheckIn = day.dateStr === checkIn;
          const isCheckOut = day.dateStr === checkOut;

          // Prospective checkout date during hover
          const isHoverEnd = Boolean(
            checkIn && !checkOut && hoverDate && day.dateStr === hoverDate && hoverDate > checkIn
          );

          const isExactEndpoint = isCheckIn || isCheckOut || isHoverEnd;

          // Strictly intermediate days (confirmed range)
          const inRange = Boolean(checkIn && checkOut && day.dateStr > checkIn && day.dateStr < checkOut);

          // Strictly intermediate days (hover preview — stops before hoverDate)
          const inHoverRange = Boolean(
            checkIn && !checkOut && hoverDate && day.dateStr > checkIn && day.dateStr < hoverDate
          );

          const isMiddleDay = inRange || inHoverRange;

          return (
            <div
              key={day.dateStr}
              onMouseEnter={() => onDayHover(day.dateStr)}
              onMouseLeave={() => onDayHover(null)}
              className="h-9 flex items-center justify-center relative"
            >
              {/* Range background strips */}
              {/* 1. Full strip for strictly intermediate days */}
              {isMiddleDay && (
                <div
                  className={`absolute inset-y-0 inset-x-0 bg-[#6E1E2A]/10 ${
                    idx % 7 === 0 ? 'rounded-l-full' : ''
                  } ${idx % 7 === 6 ? 'rounded-r-full' : ''}`}
                />
              )}

              {/* 2. Right-half strip for check-in endpoint */}
              {isCheckIn && (checkOut || (hoverDate && hoverDate > checkIn)) && (
                <div className="absolute inset-y-0 left-1/2 right-0 bg-[#6E1E2A]/10" />
              )}

              {/* 3. Left-half strip for check-out endpoint or hovered prospective checkout */}
              {((isCheckOut && checkIn && checkIn !== checkOut) || isHoverEnd) && (
                <div className="absolute inset-y-0 left-0 right-1/2 bg-[#6E1E2A]/10" />
              )}

              <button
                type="button"
                disabled={day.isPast}
                onClick={() => onDayClick(day.dateStr)}
                className={`relative z-10 h-9 w-9 flex items-center justify-center rounded-full text-[12px] font-semibold transition-all ${
                  isExactEndpoint
                    ? 'bg-[#6E1E2A] text-white shadow-xs font-bold'
                    : inRange || inHoverRange
                    ? 'text-[#6E1E2A] font-bold hover:bg-[#6E1E2A] hover:text-white'
                    : day.isPast
                    ? 'text-[#ccc] cursor-not-allowed'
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
