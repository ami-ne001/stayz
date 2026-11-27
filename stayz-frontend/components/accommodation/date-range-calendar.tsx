'use client';

import { useState, useMemo } from 'react';
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon, X } from 'lucide-react';
import type { AccommodationCalendarResponse } from '@/types';

interface DateRangeCalendarProps {
  calendarData?: AccommodationCalendarResponse | null;
  checkIn: string;
  checkOut: string;
  onSelectRange: (checkIn: string, checkOut: string) => void;
  minNights?: number;
  maxNights?: number;
  cityName?: string;
  onClear?: () => void;
  compact?: boolean;
  onClose?: () => void;
}

// ── Date Utility Helpers ──────────────────────────────────────────────────────
const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

function parseYMD(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, m - 1, d);
}

function formatYMD(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getTodayYMD(): string {
  const now = new Date();
  return formatYMD(now);
}

function addDays(dateStr: string, n: number): string {
  const d = parseYMD(dateStr);
  d.setDate(d.getDate() + n);
  return formatYMD(d);
}

function daysDiff(startStr: string, endStr: string): number {
  if (!startStr || !endStr) return 0;
  const start = parseYMD(startStr);
  const end = parseYMD(endStr);
  return Math.round((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
}

function formatDisplayDate(dateStr: string): string {
  if (!dateStr) return '';
  const d = parseYMD(dateStr);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function DateRangeCalendar({
  calendarData,
  checkIn,
  checkOut,
  onSelectRange,
  minNights = 1,
  maxNights = 30,
  cityName,
  onClear,
  compact = false,
  onClose,
}: DateRangeCalendarProps) {
  const todayStr = useMemo(() => getTodayYMD(), []);
  const [hoverDate, setHoverDate] = useState<string | null>(null);

  // Month navigation: view starts at current month or selected checkIn month
  const [viewYear, setViewYear] = useState(() => {
    if (checkIn) return parseYMD(checkIn).getFullYear();
    return new Date().getFullYear();
  });
  const [viewMonth, setViewMonth] = useState(() => {
    if (checkIn) return parseYMD(checkIn).getMonth();
    return new Date().getMonth();
  });

  // Calculate blocked dates set for ultra-fast lookup
  const blockedDates = useMemo(() => {
    const set = new Set<string>();
    if (!calendarData?.blockedRanges) return set;

    for (const range of calendarData.blockedRanges) {
      if (!range.startDate || !range.endDate) continue;
      let curr = range.startDate;
      // Host BLOCKED periods have an inclusive endDate; RESERVED bookings have an exclusive checkOutDate.
      const isInclusiveEnd = range.reason !== 'RESERVED';
      while (isInclusiveEnd ? curr <= range.endDate : curr < range.endDate) {
        set.add(curr);
        curr = addDays(curr, 1);
      }
    }
    return set;
  }, [calendarData]);

  // Earliest checkIn and Max selectable date
  const earliestCheckIn = calendarData?.earliestCheckIn || todayStr;
  const maxSelectableDate = calendarData?.maxSelectableDate || null;

  // Find the first blocked date after checkIn (cannot bridge across a blocked date)
  const firstBlockedAfterCheckIn = useMemo(() => {
    if (!checkIn) return null;
    let curr = addDays(checkIn, 1);
    const maxLookahead = addDays(checkIn, maxNights + 10);
    while (curr <= maxLookahead) {
      // If curr is a blocked night, checkout CAN be on curr, but cannot be after curr!
      if (blockedDates.has(curr)) {
        return curr;
      }
      curr = addDays(curr, 1);
    }
    return null;
  }, [checkIn, maxNights, blockedDates]);

  // Helper to check if a specific date is disabled
  const isDateDisabled = (dateStr: string, isSelectingCheckout: boolean): boolean => {
    // 1. Past dates
    if (dateStr < todayStr) return true;

    // 2. Earliest notice
    if (dateStr < earliestCheckIn) return true;

    // 3. Max availability window
    if (maxSelectableDate && dateStr > maxSelectableDate) return true;

    if (!isSelectingCheckout) {
      // Checking for check-in: date cannot be a blocked night
      return blockedDates.has(dateStr);
    } else {
      // Checking for check-out:
      // Must be strictly after checkIn
      if (dateStr <= checkIn) return true;

      const stayNights = daysDiff(checkIn, dateStr);

      // Min nights rule
      if (stayNights < minNights) return true;

      // Max nights rule
      if (stayNights > maxNights) return true;

      // Cannot bridge across a blocked night
      if (firstBlockedAfterCheckIn && dateStr > firstBlockedAfterCheckIn) {
        return true;
      }

      return false;
    }
  };

  const handleDateClick = (dateStr: string) => {
    const isSelectingCheckout = !!(checkIn && !checkOut);

    if (isDateDisabled(dateStr, isSelectingCheckout)) return;

    if (!checkIn || checkOut) {
      // Start fresh selection with check-in
      onSelectRange(dateStr, '');
      setHoverDate(null);
    } else {
      // Selecting checkout
      if (dateStr > checkIn) {
        onSelectRange(checkIn, dateStr);
        setHoverDate(null);
      } else {
        // Clicked date is earlier than check-in -> treat as new check-in
        onSelectRange(dateStr, '');
        setHoverDate(null);
      }
    }
  };

  const handlePrevMonth = () => {
    const now = new Date();
    const currentViewIsThisMonth =
      viewYear === now.getFullYear() && viewMonth === now.getMonth();
    if (currentViewIsThisMonth) return; // Cannot go into the past

    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const clearSelection = () => {
    onSelectRange('', '');
    setHoverDate(null);
    onClear?.();
  };

  // Build grid data for a given month
  const buildMonthGrid = (year: number, month: number) => {
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const startDayOfWeek = new Date(year, month, 1).getDay(); // 0 is Sunday
    const days: { dateStr: string; dayNum: number }[] = [];

    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = formatYMD(new Date(year, month, d));
      days.push({ dateStr, dayNum: d });
    }

    return { year, month, startDayOfWeek, days };
  };

  const month1 = useMemo(() => buildMonthGrid(viewYear, viewMonth), [viewYear, viewMonth]);
  const month2 = useMemo(() => {
    const nextY = viewMonth === 11 ? viewYear + 1 : viewYear;
    const nextM = viewMonth === 11 ? 0 : viewMonth + 1;
    return buildMonthGrid(nextY, nextM);
  }, [viewYear, viewMonth]);

  const nightsCount = checkIn && checkOut ? daysDiff(checkIn, checkOut) : 0;
  const isSelectingCheckout = !!(checkIn && !checkOut);
  const effectiveEnd = checkOut || (isSelectingCheckout ? hoverDate : null);

  // Can we navigate back?
  const canGoPrev = useMemo(() => {
    const now = new Date();
    return viewYear > now.getFullYear() || viewMonth > now.getMonth();
  }, [viewYear, viewMonth]);

  return (
    <div className="bg-white rounded-2xl select-none w-full" style={{ backgroundColor: '#ffffff' }}>
      {/* ── Header summary ── */}
      {!compact && (
        <div className="flex items-start justify-between gap-4 mb-4 pb-4 border-b border-[#F0EDE9] flex-wrap">
          <div>
            <h3
              className="text-[20px] font-black text-[#1E1E1E]"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {!checkIn ? (
                'Select check-in date'
              ) : !checkOut ? (
                'Select checkout date'
              ) : (
                `${nightsCount} night${nightsCount !== 1 ? 's' : ''}${
                  cityName ? ` in ${cityName}` : ''
                }`
              )}
            </h3>
            <p className="text-[13px] text-[#777] mt-0.5">
              {!checkIn ? (
                `Add your travel dates for exact pricing • Minimum stay: ${minNights} night${
                  minNights !== 1 ? 's' : ''
                }`
              ) : !checkOut ? (
                `Minimum stay: ${minNights} night${
                  minNights !== 1 ? 's' : ''
                } • Max: ${maxNights} nights`
              ) : (
                `${formatDisplayDate(checkIn)} – ${formatDisplayDate(checkOut)}`
              )}
            </p>
          </div>

          <div className="flex items-center gap-2">
            {checkIn && (
              <button
                type="button"
                onClick={clearSelection}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[12px] font-semibold text-[#555] hover:text-[#1E1E1E] hover:bg-[#F5F4F2] rounded-lg transition-colors cursor-pointer"
              >
                <X size={14} />
                Clear dates
              </button>
            )}
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                className="w-8 h-8 rounded-full flex items-center justify-center text-[#777] hover:text-[#1E1E1E] hover:bg-[#F5F4F2] transition-colors cursor-pointer"
                aria-label="Close calendar"
              >
                <X size={16} />
              </button>
            )}
          </div>
        </div>
      )}

      {/* ── Calendars Navigation & Grids ── */}
      <div className="relative">
        {/* Navigation arrows aligned with month labels */}
        <button
          type="button"
          onClick={handlePrevMonth}
          disabled={!canGoPrev}
          className="absolute left-0 top-0 z-10 w-8 h-8 rounded-full border border-[#E0DBD4] hover:bg-[#F5F4F2] flex items-center justify-center text-[#444] transition-colors disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
          aria-label="Previous month"
        >
          <ChevronLeft size={16} />
        </button>
        <button
          type="button"
          onClick={handleNextMonth}
          className="absolute right-0 top-0 z-10 w-8 h-8 rounded-full border border-[#E0DBD4] hover:bg-[#F5F4F2] flex items-center justify-center text-[#444] transition-colors cursor-pointer"
          aria-label="Next month"
        >
          <ChevronRight size={16} />
        </button>

        {/* 1 or 2 months display */}
        <div className={`grid gap-6 sm:gap-8 lg:gap-12 ${compact ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2'}`}>
          {[month1, ...(!compact ? [month2] : [])].map((m) => (
            <div key={`${m.year}-${m.month}`} className="flex-1">
              {/* Month label */}
              <div className="h-8 flex items-center justify-center font-bold text-[15px] text-[#1E1E1E] mb-4">
                {MONTH_NAMES[m.month]} {m.year}
              </div>

              {/* Day of week headers */}
              <div className="grid grid-cols-7 text-center mb-2">
                {WEEKDAYS.map((w) => (
                  <div key={w} className="text-[11px] font-bold text-[#888] py-1">
                    {w}
                  </div>
                ))}
              </div>

              {/* Day cells grid */}
              <div className="grid grid-cols-7 gap-y-1">
                {/* Empty leading day slots */}
                {Array.from({ length: m.startDayOfWeek }).map((_, i) => (
                  <div key={`empty-${i}`} className="h-11" />
                ))}

                {/* Days of current month */}
                {m.days.map(({ dateStr, dayNum }) => {
                  const isCheckInDate = dateStr === checkIn;
                  const isCheckOutDate = dateStr === checkOut;
                  const isSelectedEndpoint = isCheckInDate || isCheckOutDate;

                  // Range state
                  const isInRange =
                    checkIn &&
                    effectiveEnd &&
                    dateStr > checkIn &&
                    dateStr < effectiveEnd;

                  const isRangeStart =
                    isCheckInDate && effectiveEnd && effectiveEnd > checkIn;
                  const isRangeEnd =
                    (isCheckOutDate || (isSelectingCheckout && dateStr === hoverDate)) &&
                    dateStr > checkIn;

                  const disabled = isDateDisabled(dateStr, isSelectingCheckout);

                  return (
                    <div
                      key={dateStr}
                      className="relative isolate h-11 flex items-center justify-center p-0"
                      onMouseEnter={() => {
                        if (isSelectingCheckout && !disabled && dateStr > checkIn) {
                          setHoverDate(dateStr);
                        }
                      }}
                      onMouseLeave={() => {
                        if (isSelectingCheckout) {
                          setHoverDate(null);
                        }
                      }}
                    >
                      {/* Background range ribbon - light burgundy, matched to button height */}
                      {isInRange && (
                        <div className="absolute top-1/2 -translate-y-1/2 h-10 inset-x-0 bg-[#F7E6E9]" />
                      )}
                      {isRangeStart && (
                        <div className="absolute top-1/2 -translate-y-1/2 h-10 left-1/2 right-0 bg-[#F7E6E9]" />
                      )}
                      {isRangeEnd && (
                        <div className="absolute top-1/2 -translate-y-1/2 h-10 left-0 right-1/2 bg-[#F7E6E9]" />
                      )}

                      {/* Day button */}
                      <button
                        type="button"
                        onClick={() => handleDateClick(dateStr)}
                        disabled={disabled}
                        className={`relative z-10 w-10 h-10 rounded-full flex items-center justify-center text-[13px] font-semibold transition-all duration-150 cursor-pointer ${
                          isSelectedEndpoint
                            ? 'bg-[#6E1E2A] text-white shadow-sm font-bold'
                            : isRangeEnd
                            ? 'bg-[#6E1E2A] text-white font-bold'
                            : isInRange
                            ? 'text-[#6E1E2A] font-semibold'
                            : disabled
                            ? 'text-[#CCC] line-through decoration-[#DDD] cursor-not-allowed hover:bg-transparent'
                            : 'text-[#1E1E1E] hover:border hover:border-[#6E1E2A] hover:bg-[#FDF5F6]'
                        }`}
                      >
                        {dayNum}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ── Legend & minimum nights info ── */}
      {!compact && (
        <div className="mt-4 pt-4 border-t border-[#F0EDE9] flex items-center justify-between text-[12px] text-[#777] flex-wrap gap-3">
          <div className="flex items-center gap-4 flex-wrap">
            <div className="flex items-center gap-1.5">
              <span className="w-3.5 h-3.5 rounded-full bg-[#6E1E2A]" />
              <span>Selected</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-3.5 h-3.5 rounded-sm bg-[#F7E6E9] border border-[#E8CCD2]" />
              <span>Stay dates</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-3.5 h-3.5 rounded-full border border-dashed border-[#BBB] flex items-center justify-center text-[9px] text-[#999] line-through">
                12
              </span>
              <span>Unavailable</span>
            </div>
          </div>

          <div className="flex items-center gap-1 font-medium text-[#6E1E2A]">
            <CalendarIcon size={14} />
            <span>Min stay: {minNights} night{minNights !== 1 ? 's' : ''}</span>
          </div>
        </div>
      )}
    </div>
  );
}
