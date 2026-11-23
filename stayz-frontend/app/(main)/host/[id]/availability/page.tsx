'use client';

import { useEffect, useState, useMemo, useCallback } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Link from 'next/link';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { availabilitiesApi, accommodationsApi, bookingsApi } from '@/lib/api';
import { useAuth } from '@/hooks';
import type { AvailabilityResponse, BookingResponse } from '@/types';
import { toast } from 'sonner';
import { getErrorMessage } from '@/lib/api/client';
import {
  ChevronLeft,
  ChevronRight,
  Lock,
  Unlock,
  Calendar as CalendarIcon,
  ArrowLeft,
  Loader2,
  X,
  Users,
  CheckCircle2,
  AlertCircle,
  SlidersHorizontal,
} from 'lucide-react';

// ── Date helpers ──────────────────────────────────────────────────────────────
const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];
const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

function parseYMD(s: string): Date {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
}
function formatYMD(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
function todayYMD(): string {
  return formatYMD(new Date());
}
function addDays(s: string, n: number): string {
  const d = parseYMD(s);
  d.setDate(d.getDate() + n);
  return formatYMD(d);
}
function daysInMonth(y: number, m: number): number {
  return new Date(y, m + 1, 0).getDate();
}
function firstDow(y: number, m: number): number {
  return new Date(y, m, 1).getDay();
}
function displayDate(s: string): string {
  if (!s) return '';
  return parseYMD(s).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}
function displayShort(s: string): string {
  if (!s) return '';
  return parseYMD(s).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}
function dayCount(start: string, end: string): number {
  return Math.round((parseYMD(end).getTime() - parseYMD(start).getTime()) / 86400000) + 1;
}

// Day status on the calendar
type DayStatus = 'available' | 'blocked' | 'booked-confirmed' | 'booked-pending';

interface SelState {
  start: string | null;
  end: string | null;
  picking: boolean;
}

export default function HostAvailabilityPage() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const accId = Number(params.id);
  const { isHost, isHydrated } = useAuth();
  const queryClient = useQueryClient();

  // Role guard
  useEffect(() => {
    if (isHydrated && !isHost) router.push('/');
  }, [isHydrated, isHost, router]);

  // ── Data fetching ─────────────────────────────────────────────────────────
  const { data: listing } = useQuery({
    queryKey: ['host-listing', accId],
    queryFn: () => accommodationsApi.getById(accId),
    enabled: isHydrated && isHost && !!accId,
  });

  const { data: periods = [], isLoading: periodsLoading } = useQuery<AvailabilityResponse[]>({
    queryKey: ['host-availability', accId],
    queryFn: () => availabilitiesApi.getByAccommodation(accId),
    enabled: isHydrated && isHost && !!accId,
  });

  const { data: allHostBookings = [] } = useQuery<BookingResponse[]>({
    queryKey: ['host-bookings'],
    queryFn: bookingsApi.getHostBookings,
    enabled: isHydrated && isHost,
  });

  // Filter bookings for this accommodation
  const bookings = useMemo(
    () => allHostBookings.filter((b) => b.accommodationId === accId),
    [allHostBookings, accId]
  );

  // ── Calendar state ────────────────────────────────────────────────────────
  const today = useMemo(() => todayYMD(), []);
  const [viewYear, setViewYear] = useState(() => new Date().getFullYear());
  const [viewMonth, setViewMonth] = useState(() => new Date().getMonth());
  const [sel, setSel] = useState<SelState>({ start: null, end: null, picking: false });
  const [hover, setHover] = useState<string | null>(null);

  // Confirmation modal state for removing periods (no native alerts)
  const [periodToRemove, setPeriodToRemove] = useState<{
    id: number;
    startDate: string;
    endDate: string;
    type: 'BLOCKED' | 'OPEN';
  } | null>(null);

  // ── Build status maps ─────────────────────────────────────────────────────
  const isUnavailableByDefault = listing?.availabilityWindow === 'UNAVAILABLE_BY_DEFAULT';

  // blocked set: host-blocked dates
  const blockedSet = useMemo(() => {
    const s = new Set<string>();
    for (const p of periods) {
      if (p.type !== 'BLOCKED') continue;
      let cur = p.startDate;
      while (cur <= p.endDate) {
        s.add(cur);
        cur = addDays(cur, 1);
      }
    }
    return s;
  }, [periods]);

  // open set: host-opened dates (for UNAVAILABLE_BY_DEFAULT listings or explicit open ranges)
  const openSet = useMemo(() => {
    const s = new Set<string>();
    for (const p of periods) {
      if (p.type !== 'OPEN') continue;
      let cur = p.startDate;
      while (cur <= p.endDate) {
        s.add(cur);
        cur = addDays(cur, 1);
      }
    }
    return s;
  }, [periods]);

  // booked map: date -> booking status (CONFIRMED takes priority over PENDING)
  const bookedMap = useMemo(() => {
    const m = new Map<string, DayStatus>();
    for (const b of bookings) {
      if (b.status !== 'CONFIRMED' && b.status !== 'PENDING') continue;
      const status: DayStatus = b.status === 'CONFIRMED' ? 'booked-confirmed' : 'booked-pending';
      let cur = b.checkInDate;
      while (cur <= b.checkOutDate) {
        if (status === 'booked-confirmed' || !m.has(cur)) m.set(cur, status);
        cur = addDays(cur, 1);
      }
    }
    return m;
  }, [bookings]);

  // Resolve status of any given day
  const getDayStatus = useCallback(
    (dateStr: string): DayStatus => {
      if (bookedMap.has(dateStr)) return bookedMap.get(dateStr)!;
      if (blockedSet.has(dateStr)) return 'blocked';
      if (isUnavailableByDefault) {
        return openSet.has(dateStr) ? 'available' : 'blocked';
      }
      return 'available';
    },
    [bookedMap, blockedSet, isUnavailableByDefault, openSet]
  );

  // ── Month nav ─────────────────────────────────────────────────────────────
  const prevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const nextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const jumpToToday = () => {
    const d = new Date();
    setViewYear(d.getFullYear());
    setViewMonth(d.getMonth());
  };

  // ── Build day cells ───────────────────────────────────────────────────────
  const dayCells = useMemo(() => {
    const dim = daysInMonth(viewYear, viewMonth);
    const fdow = firstDow(viewYear, viewMonth);
    const cells: Array<{
      dateStr: string;
      day: number;
      colIdx: number;
      isFirstDay: boolean;
      isLastDay: boolean;
    } | null> = [];
    for (let i = 0; i < fdow; i++) cells.push(null);
    for (let d = 1; d <= dim; d++) {
      const dateStr = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const colIdx = (fdow + d - 1) % 7;
      cells.push({
        dateStr,
        day: d,
        colIdx,
        isFirstDay: d === 1,
        isLastDay: d === dim,
      });
    }
    return cells;
  }, [viewYear, viewMonth]);

  // ── Selection range handlers ──────────────────────────────────────────────
  const handleDayClick = useCallback(
    (dateStr: string) => {
      if (dateStr < today) return;
      setSel((prev) => {
        if (!prev.picking || !prev.start) {
          return { start: dateStr, end: null, picking: true };
        }
        if (prev.start === dateStr) {
          return { start: dateStr, end: dateStr, picking: false };
        }
        const s = prev.start <= dateStr ? prev.start : dateStr;
        const e = prev.start <= dateStr ? dateStr : prev.start;
        return { start: s, end: e, picking: false };
      });
    },
    [today]
  );

  const clearSel = useCallback(() => {
    setSel({ start: null, end: null, picking: false });
  }, []);

  // ── Range preview ─────────────────────────────────────────────────────────
  const effStart = useMemo(() => {
    if (sel.end) return sel.start;
    if (sel.picking && hover && sel.start) return sel.start <= hover ? sel.start : hover;
    return sel.start;
  }, [sel, hover]);

  const effEnd = useMemo(() => {
    if (sel.end) return sel.end;
    if (sel.picking && hover && sel.start) return sel.start <= hover ? hover : sel.start;
    return sel.start;
  }, [sel, hover]);

  const selectedDays = sel.start ? dayCount(sel.start, sel.end ?? sel.start) : 0;

  // ── Analyze Selection Composition (Open vs Blocked vs Booked) ─────────────
  const rangeAnalysis = useMemo(() => {
    if (!sel.start) return null;
    const end = sel.end ?? sel.start;
    let openCount = 0;
    let blockedCount = 0;
    let bookedCount = 0;
    let cur = sel.start;
    let total = 0;

    while (cur <= end) {
      total++;
      const st = getDayStatus(cur);
      if (st === 'booked-confirmed' || st === 'booked-pending') {
        bookedCount++;
      } else if (st === 'blocked') {
        blockedCount++;
      } else {
        openCount++;
      }
      cur = addDays(cur, 1);
    }

    return {
      total,
      openCount,
      blockedCount,
      bookedCount,
      isOnlyOpen: openCount > 0 && blockedCount === 0 && bookedCount === 0,
      isOnlyBlocked: blockedCount > 0 && openCount === 0 && bookedCount === 0,
      isMixed: openCount > 0 && blockedCount > 0 && bookedCount === 0,
      hasBooked: bookedCount > 0,
    };
  }, [sel.start, sel.end, getDayStatus]);

  // ── Day styling ───────────────────────────────────────────────────────────
  function getDayStyles(cell: {
    dateStr: string;
    day: number;
    colIdx: number;
    isFirstDay: boolean;
    isLastDay: boolean;
  }) {
    const { dateStr, colIdx, isFirstDay, isLastDay } = cell;
    const isPast = dateStr < today;
    const isToday = dateStr === today;
    const status = getDayStatus(dateStr);
    const isStart = dateStr === effStart;
    const isEnd = dateStr === effEnd;
    const inRange = !!(effStart && effEnd && dateStr >= effStart && dateStr <= effEnd);
    const isBooked = status === 'booked-confirmed' || status === 'booked-pending';
    const isBlocked = status === 'blocked';
    const isMultiDayRange = !!(effStart && effEnd && effStart !== effEnd);

    // Range background capsule bar
    let rangeBarCls: string | null = null;
    if (isMultiDayRange && inRange) {
      const baseBar =
        'absolute top-1/2 -translate-y-1/2 h-10 sm:h-11 bg-[#F7E6E9] z-0 pointer-events-none';
      if (isStart) {
        const roundR = colIdx === 6 || isLastDay ? 'rounded-r-full' : '';
        rangeBarCls = `${baseBar} left-1/2 right-0 ${roundR}`.trim();
      } else if (isEnd) {
        const roundL = colIdx === 0 || isFirstDay ? 'rounded-l-full' : '';
        rangeBarCls = `${baseBar} left-0 right-1/2 ${roundL}`.trim();
      } else {
        const roundL = colIdx === 0 || isFirstDay ? 'rounded-l-full' : '';
        const roundR = colIdx === 6 || isLastDay ? 'rounded-r-full' : '';
        rangeBarCls = `${baseBar} left-0 right-0 ${roundL} ${roundR}`.trim();
      }
    }

    const baseBtn =
      'relative z-10 w-10 h-10 sm:w-11 sm:h-11 text-xs sm:text-sm rounded-full flex items-center justify-center transition-all select-none';
    let btnCls = baseBtn;

    if (isStart || isEnd) {
      btnCls +=
        ' bg-burgundy text-white font-bold shadow-xs cursor-pointer hover:bg-burgundy/90 scale-105';
    } else if (inRange) {
      btnCls += ' text-burgundy font-bold cursor-pointer hover:bg-burgundy/15';
    } else if (isBooked) {
      const bookedColor =
        status === 'booked-confirmed'
          ? 'bg-indigo-100/90 text-indigo-800 border border-indigo-200/80'
          : 'bg-amber-100/90 text-amber-800 border border-amber-200/80';
      btnCls += ` ${bookedColor} font-semibold cursor-not-allowed`;
    } else if (isBlocked) {
      btnCls +=
        ' bg-stone-200/80 text-stone-400 line-through font-medium hover:bg-stone-300/80 cursor-pointer';
    } else if (isPast) {
      btnCls += ' text-stone-300 font-normal cursor-not-allowed';
    } else {
      btnCls += ' text-charcoal font-semibold hover:bg-stone-100 cursor-pointer';
    }

    if (isToday && !isStart && !isEnd) {
      btnCls += ' ring-2 ring-burgundy ring-inset';
    }

    return { rangeBarCls, btnCls, isPast, isBooked };
  }

  // ── Mutations ─────────────────────────────────────────────────────────────
  const applyMutation = useMutation({
    mutationFn: (type: 'BLOCKED' | 'OPEN') =>
      availabilitiesApi.create(accId, {
        startDate: sel.start!,
        endDate: sel.end ?? sel.start!,
        type,
      }),
    onSuccess: (_, type) => {
      queryClient.invalidateQueries({ queryKey: ['host-availability', accId] });
      const days = sel.end ? dayCount(sel.start!, sel.end) : 1;
      const label = type === 'BLOCKED' ? 'blocked' : 'opened for bookings';
      toast.success(`${days} day${days !== 1 ? 's' : ''} ${label}.`);
      clearSel();
    },
    onError: (err) => toast.error(getErrorMessage(err) || 'Failed to update dates.'),
  });

  const deletePeriodMutation = useMutation({
    mutationFn: (id: number) => availabilitiesApi.delete(accId, id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['host-availability', accId] });
      toast.success('Period removed.');
      setPeriodToRemove(null);
    },
    onError: (err) => {
      toast.error(getErrorMessage(err) || 'Failed to remove period.');
    },
  });

  // ── Sorted periods lists ───────────────────────────────────────────────────
  const blockedPeriods = useMemo(
    () =>
      periods
        .filter((p) => p.type === 'BLOCKED')
        .sort((a, b) => a.startDate.localeCompare(b.startDate)),
    [periods]
  );

  const openPeriods = useMemo(
    () =>
      periods
        .filter((p) => p.type === 'OPEN')
        .sort((a, b) => a.startDate.localeCompare(b.startDate)),
    [periods]
  );

  const upcomingBookings = useMemo(
    () =>
      bookings
        .filter((b) => (b.status === 'CONFIRMED' || b.status === 'PENDING') && b.checkOutDate >= today)
        .sort((a, b) => a.checkInDate.localeCompare(b.checkInDate)),
    [bookings, today]
  );

  // Month overview calculations
  const monthStats = useMemo(() => {
    const dim = daysInMonth(viewYear, viewMonth);
    let blockedInMonth = 0;
    let bookedInMonth = 0;
    let availableInMonth = 0;

    for (let d = 1; d <= dim; d++) {
      const dateStr = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const st = getDayStatus(dateStr);
      if (st === 'booked-confirmed' || st === 'booked-pending') bookedInMonth++;
      else if (st === 'blocked') blockedInMonth++;
      else availableInMonth++;
    }

    return { total: dim, blockedInMonth, bookedInMonth, availableInMonth };
  }, [viewYear, viewMonth, getDayStatus]);

  if (!isHydrated) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-burgundy" />
      </div>
    );
  }

  const hasSelection = !!sel.start && !sel.picking;

  return (
    <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-10">
      {/* ── Top Header Navigation ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div className="flex items-center gap-3">
          <Link
            href="/host/dashboard"
            className="p-2.5 rounded-2xl border border-stone-200 hover:border-stone-300 text-stone-500 hover:text-charcoal hover:bg-stone-50 transition-colors shadow-2xs group"
            title="Back to Dashboard"
          >
            <ArrowLeft className="w-4 h-4 group-hover:-translate-x-0.5 transition-transform" />
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl sm:text-3xl font-display font-bold text-charcoal">
                Availability Calendar
              </h1>
            </div>
            {listing && (
              <div className="flex flex-wrap items-center gap-2 mt-1">
                <p className="text-xs sm:text-sm text-stone-500 font-medium truncate max-w-xs sm:max-w-md flex items-center gap-1.5">
                  <CalendarIcon className="w-3.5 h-3.5 text-burgundy shrink-0" />
                  {listing.title}
                </p>
                <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-burgundy/10 text-burgundy border border-burgundy/20">
                  {listing.availabilityWindow === 'UNAVAILABLE_BY_DEFAULT'
                    ? 'Unavailable by default'
                    : `${listing.availabilityWindow.replace('MONTHS_', '')} Months Window`}
                </span>
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2.5 self-start sm:self-auto">
          <Link
            href={`/host/${accId}/bookings`}
            className="px-4 py-2.5 text-xs font-semibold rounded-xl border border-stone-200 hover:border-stone-300 text-stone-700 hover:bg-stone-50 transition-colors shadow-2xs flex items-center gap-1.5"
          >
            <Users className="w-3.5 h-3.5 text-stone-500" />
            <span>Bookings</span>
          </Link>
          <Link
            href={`/host/${accId}/edit`}
            className="px-4 py-2.5 text-xs font-semibold rounded-xl border border-stone-200 hover:border-stone-300 text-stone-700 hover:bg-stone-50 transition-colors shadow-2xs flex items-center gap-1.5"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-stone-500" />
            <span>Edit Listing</span>
          </Link>
        </div>
      </div>

      {/* ── Main Layout: Calendar + Right Action Inspector ── */}
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_360px] xl:grid-cols-[1fr_380px] gap-8 items-start">
        {/* ── LEFT COLUMN: Calendar & Components Under Calendar ── */}
        <div className="space-y-8 min-w-0">
          {/* Calendar Card */}
          <div className="bg-white border border-stone-200 rounded-3xl shadow-sm overflow-hidden">
            {/* Calendar Controls & Month Header */}
            <div className="flex items-center justify-between px-6 sm:px-8 py-5 border-b border-stone-100">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={prevMonth}
                  className="p-2 rounded-xl border border-stone-200 hover:border-stone-300 hover:bg-stone-50 text-stone-600 hover:text-charcoal transition-all cursor-pointer shadow-2xs"
                  aria-label="Previous month"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={nextMonth}
                  className="p-2 rounded-xl border border-stone-200 hover:border-stone-300 hover:bg-stone-50 text-stone-600 hover:text-charcoal transition-all cursor-pointer shadow-2xs"
                  aria-label="Next month"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>

              <div className="text-center">
                <h2 className="text-lg sm:text-xl font-display font-bold text-charcoal">
                  {MONTH_NAMES[viewMonth]} {viewYear}
                </h2>
              </div>

              <button
                type="button"
                onClick={jumpToToday}
                className="px-3 py-1.5 rounded-xl border border-stone-200 hover:border-stone-300 text-stone-600 hover:text-charcoal text-xs font-semibold hover:bg-stone-50 transition-all cursor-pointer shadow-2xs"
              >
                Today
              </button>
            </div>

            {/* Calendar Grid */}
            <div className="px-4 sm:px-8 py-6">
              {/* Weekday Labels */}
              <div className="grid grid-cols-7 mb-2">
                {WEEKDAYS.map((d) => (
                  <div
                    key={d}
                    className="text-center text-[11px] font-bold text-stone-400 uppercase tracking-widest py-1"
                  >
                    {d}
                  </div>
                ))}
              </div>

              {/* Day Cells */}
              <div className="grid grid-cols-7">
                {dayCells.map((cell, idx) => {
                  if (!cell) return <div key={`blank-${idx}`} className="h-12 sm:h-14" />;
                  const { rangeBarCls, btnCls, isPast, isBooked } = getDayStyles(cell);

                  return (
                    <div
                      key={cell.dateStr}
                      className="relative flex items-center justify-center h-12 sm:h-14"
                    >
                      {rangeBarCls && <div className={rangeBarCls} />}
                      <button
                        type="button"
                        disabled={isPast || isBooked}
                        onClick={() => handleDayClick(cell.dateStr)}
                        onMouseEnter={() => !isPast && !isBooked && setHover(cell.dateStr)}
                        onMouseLeave={() => setHover(null)}
                        className={btnCls}
                        title={
                          isBooked
                            ? 'Reserved by guest'
                            : blockedSet.has(cell.dateStr)
                            ? 'Blocked by you'
                            : undefined
                        }
                      >
                        {cell.day}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Calendar Legend */}
            <div className="px-6 sm:px-8 py-4 border-t border-stone-100 bg-stone-50/50 flex flex-wrap items-center justify-between gap-y-2 gap-x-4 text-xs text-stone-500">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                <span className="flex items-center gap-1.5">
                  <span className="w-3.5 h-3.5 rounded-full bg-white border border-stone-300 inline-block shrink-0" />
                  <span>Available</span>
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-3.5 h-3.5 rounded-full bg-stone-300 inline-block shrink-0" />
                  <span>Blocked</span>
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-3.5 h-3.5 rounded-full bg-indigo-200 inline-block shrink-0" />
                  <span>Confirmed</span>
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-3.5 h-3.5 rounded-full bg-amber-200 inline-block shrink-0" />
                  <span>Pending</span>
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-3.5 h-3.5 rounded-full bg-burgundy inline-block shrink-0" />
                  <span>Selected</span>
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-3.5 h-3.5 rounded-full ring-2 ring-burgundy ring-inset inline-block shrink-0" />
                  <span>Today</span>
                </span>
              </div>

              <span className="text-[11px] text-stone-400 hidden sm:inline">
                Click days to select a range
              </span>
            </div>
          </div>

          {/* ── BENEFIT FROM SPACE UNDER CALENDAR: Comprehensive Components ── */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Component 1: Blocked by You */}
            <div className="bg-white border border-stone-200 rounded-3xl shadow-sm p-6 flex flex-col h-full">
              <div className="flex items-center justify-between gap-2 mb-4 pb-3 border-b border-stone-100">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-stone-100 text-stone-600 flex items-center justify-center shrink-0">
                    <Lock className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="font-display font-bold text-charcoal text-base">
                      Blocked Periods
                    </h3>
                    <p className="text-[11px] text-stone-400">Dates unavailable for booking</p>
                  </div>
                </div>

                <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-stone-100 text-stone-700 border border-stone-200">
                  {blockedPeriods.length}
                </span>
              </div>

              {periodsLoading ? (
                <div className="space-y-2 py-2">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="h-12 rounded-2xl bg-stone-100 animate-pulse" />
                  ))}
                </div>
              ) : blockedPeriods.length === 0 ? (
                <div className="py-8 text-center my-auto">
                  <p className="text-xs font-semibold text-stone-600">No dates blocked</p>
                  <p className="text-[11px] text-stone-400 mt-0.5">
                    Select any dates on the calendar above to block them.
                  </p>
                </div>
              ) : (
                <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                  {blockedPeriods.map((p) => {
                    const n = dayCount(p.startDate, p.endDate);
                    return (
                      <div
                        key={p.id}
                        className="flex items-center justify-between gap-3 p-3 rounded-2xl border border-stone-100 hover:border-stone-200 bg-stone-50/50 hover:bg-white transition-all group shadow-2xs"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-charcoal truncate">
                            {displayDate(p.startDate)}
                            {p.startDate !== p.endDate && <> &rarr; {displayDate(p.endDate)}</>}
                          </p>
                          <p className="text-[11px] text-stone-400 font-medium">
                            {n} day{n !== 1 ? 's' : ''} blocked
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setPeriodToRemove({
                              id: p.id,
                              startDate: p.startDate,
                              endDate: p.endDate,
                              type: 'BLOCKED',
                            })
                          }
                          className="shrink-0 px-3 py-1.5 rounded-xl text-xs font-semibold text-rose-600 hover:text-white bg-rose-50 hover:bg-rose-600 border border-rose-200 hover:border-rose-600 transition-all cursor-pointer shadow-2xs"
                        >
                          Unblock
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Component 2: Upcoming Guest Reservations */}
            <div className="bg-white border border-stone-200 rounded-3xl shadow-sm p-6 flex flex-col h-full">
              <div className="flex items-center justify-between gap-2 mb-4 pb-3 border-b border-stone-100">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                    <Users className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="font-display font-bold text-charcoal text-base">
                      Guest Reservations
                    </h3>
                    <p className="text-[11px] text-stone-400">Confirmed & pending guest stays</p>
                  </div>
                </div>

                <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                  {upcomingBookings.length}
                </span>
              </div>

              {upcomingBookings.length === 0 ? (
                <div className="py-8 text-center my-auto">
                  <p className="text-xs font-semibold text-stone-600">No upcoming stays</p>
                  <p className="text-[11px] text-stone-400 mt-0.5">
                    New guest bookings will appear here automatically.
                  </p>
                </div>
              ) : (
                <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                  {upcomingBookings.map((b) => (
                    <div
                      key={b.id}
                      className="p-3 rounded-2xl border border-stone-100 hover:border-indigo-200 bg-stone-50/50 hover:bg-indigo-50/20 transition-all shadow-2xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-bold text-charcoal truncate">{b.guestName}</p>
                        <span
                          className={`shrink-0 text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider ${
                            b.status === 'CONFIRMED'
                              ? 'bg-indigo-100 text-indigo-700 border border-indigo-200'
                              : 'bg-amber-100 text-amber-800 border border-amber-200'
                          }`}
                        >
                          {b.status}
                        </span>
                      </div>
                      <p className="text-[11px] text-stone-500 font-medium mt-1">
                        {displayShort(b.checkInDate)} &rarr; {displayShort(b.checkOutDate)} &middot;{' '}
                        {b.nights} night{b.nights !== 1 ? 's' : ''}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Optional Component 3 (If Open Periods or Unavailable by default exist) */}
          {(isUnavailableByDefault || openPeriods.length > 0) && (
            <div className="bg-white border border-stone-200 rounded-3xl shadow-sm p-6">
              <div className="flex items-center justify-between gap-2 mb-4 pb-3 border-b border-stone-100">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                    <Unlock className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="font-display font-bold text-charcoal text-base">
                      Explicit Open Periods
                    </h3>
                    <p className="text-[11px] text-stone-400">
                      Dates explicitly unlocked for guest booking
                    </p>
                  </div>
                </div>

                <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                  {openPeriods.length}
                </span>
              </div>

              {openPeriods.length === 0 ? (
                <p className="text-xs text-stone-400 py-3">
                  No custom open dates. Select dates and choose &quot;Open All&quot; to unlock them.
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {openPeriods.map((p) => {
                    const n = dayCount(p.startDate, p.endDate);
                    return (
                      <div
                        key={p.id}
                        className="flex items-center justify-between gap-3 p-3 rounded-2xl border border-stone-100 hover:border-emerald-200 bg-stone-50/50 hover:bg-emerald-50/20 transition-all shadow-2xs"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-charcoal truncate">
                            {displayShort(p.startDate)} &rarr; {displayShort(p.endDate)}
                          </p>
                          <p className="text-[10px] text-stone-400 font-medium">{n} days</p>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setPeriodToRemove({
                              id: p.id,
                              startDate: p.startDate,
                              endDate: p.endDate,
                              type: 'OPEN',
                            })
                          }
                          className="shrink-0 px-2.5 py-1 rounded-xl text-xs font-semibold text-stone-500 hover:text-rose-600 hover:bg-rose-50 border border-stone-200 transition-colors cursor-pointer"
                        >
                          Remove
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        {/* ── RIGHT COLUMN: Dedicated Sticky Selected Dates & Control Panel ── */}
        <div className="space-y-6 lg:sticky lg:top-24">
          {/* Main Selected Dates Component */}
          <div
            className={`bg-white border rounded-3xl shadow-sm overflow-hidden transition-all duration-300 ${
              hasSelection
                ? 'border-burgundy/40 ring-4 ring-burgundy/10 shadow-md'
                : 'border-stone-200'
            }`}
          >
            {/* Header / Title */}
            <div className="px-6 py-4.5 border-b border-stone-100 flex items-center justify-between bg-stone-50/40">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-burgundy" />
                <h3 className="font-display font-bold text-charcoal text-sm uppercase tracking-wider">
                  Manage Selected Dates
                </h3>
              </div>

              {sel.start && (
                <button
                  type="button"
                  onClick={clearSel}
                  className="text-stone-400 hover:text-charcoal p-1 rounded-lg hover:bg-stone-200/60 transition-colors"
                  title="Clear Selection"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* State 1: Idle (No dates selected) */}
            {!sel.start && (
              <div className="p-6 text-center space-y-3">
                <div className="w-12 h-12 mx-auto rounded-2xl bg-burgundy/10 text-burgundy flex items-center justify-center">
                  <CalendarIcon className="w-6 h-6" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-charcoal">No Dates Selected</h4>
                  <p className="text-xs text-stone-500 mt-1 leading-relaxed">
                    Click any day on the calendar to start selecting. Click again to set an end date.
                  </p>
                </div>
              </div>
            )}

            {/* State 2: Mid-Selection (Picking end date) */}
            {sel.picking && sel.start && (
              <div className="p-6 space-y-3">
                <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs">
                  <div className="flex items-center gap-1.5 font-bold mb-1">
                    <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
                    Selecting Range
                  </div>
                  <p className="font-semibold text-charcoal">{displayDate(sel.start)}</p>
                  <p className="text-[11px] text-amber-700 mt-1">
                    Now click an end date on the calendar, or click the same day for a single day.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={clearSel}
                  className="w-full py-2 rounded-xl border border-stone-200 text-stone-600 hover:bg-stone-50 text-xs font-semibold transition-colors cursor-pointer"
                >
                  Cancel Selection
                </button>
              </div>
            )}

            {/* State 3: Confirmed Selection (Smart UI Logic) */}
            {hasSelection && rangeAnalysis && sel.start && (
              <div className="p-6 space-y-5">
                {/* Range summary box */}
                <div>
                  <div className="flex items-baseline justify-between mb-1">
                    <span className="text-xs font-bold uppercase tracking-wider text-stone-400">
                      Selection
                    </span>
                    <span className="text-xs font-bold text-burgundy bg-burgundy/10 px-2 py-0.5 rounded-full">
                      {rangeAnalysis.total} {rangeAnalysis.total === 1 ? 'day' : 'days'}
                    </span>
                  </div>

                  <p className="text-base font-display font-bold text-charcoal">
                    {sel.end && sel.end !== sel.start
                      ? `${displayShort(sel.start)} \u2192 ${displayShort(sel.end)}, ${parseYMD(sel.end).getFullYear()}`
                      : displayDate(sel.start)}
                  </p>
                </div>

                {/* Status Callout Badge */}
                <div>
                  {rangeAnalysis.hasBooked ? (
                    <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-800 space-y-1">
                      <div className="flex items-center gap-1.5 font-bold">
                        <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                        <span>Includes Guest Bookings</span>
                      </div>
                      <p className="text-[11px] leading-relaxed">
                        This selection contains confirmed or pending guest reservations that cannot
                        be modified.
                      </p>
                    </div>
                  ) : rangeAnalysis.isOnlyOpen ? (
                    <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      <div>
                        <p className="font-bold">Currently Open to Guests</p>
                        <p className="text-[11px] text-emerald-700">
                          All {rangeAnalysis.total} selected dates are currently available.
                        </p>
                      </div>
                    </div>
                  ) : rangeAnalysis.isOnlyBlocked ? (
                    <div className="p-3 rounded-2xl bg-stone-100 border border-stone-200 text-xs text-stone-700 flex items-center gap-2">
                      <Lock className="w-4 h-4 text-stone-500 shrink-0" />
                      <div>
                        <p className="font-bold">Currently Blocked</p>
                        <p className="text-[11px] text-stone-500">
                          All {rangeAnalysis.total} selected dates are blocked by you.
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="p-3 rounded-2xl bg-amber-50/70 border border-amber-200/80 text-xs text-charcoal space-y-1.5">
                      <div className="flex items-center justify-between font-bold">
                        <span className="flex items-center gap-1.5">
                          <SlidersHorizontal className="w-3.5 h-3.5 text-amber-600" />
                          Mixed Selection
                        </span>
                        <span className="text-[11px] text-stone-500 font-normal">
                          {rangeAnalysis.total} days total
                        </span>
                      </div>
                      <div className="flex items-center gap-2 text-[11px]">
                        <span className="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 font-semibold">
                          {rangeAnalysis.openCount} Open
                        </span>
                        <span className="px-2 py-0.5 rounded-md bg-stone-200 text-stone-800 font-semibold">
                          {rangeAnalysis.blockedCount} Blocked
                        </span>
                      </div>
                    </div>
                  )}
                </div>

                {/* ── SMART ACTION BUTTONS (As requested) ── */}
                {!rangeAnalysis.hasBooked && (
                  <div className="space-y-2 pt-2 border-t border-stone-100">
                    {/* SCENARIO 1: ONLY OPEN DATES SELECTED -> SHOW ONLY TO BLOCK */}
                    {rangeAnalysis.isOnlyOpen && (
                      <button
                        type="button"
                        disabled={applyMutation.isPending}
                        onClick={() => applyMutation.mutate('BLOCKED')}
                        className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-burgundy text-white text-xs sm:text-sm font-semibold shadow-[2px_2px_0_#E8A838] hover:shadow-[1px_1px_0_#E8A838] hover:translate-x-[1px] hover:translate-y-[1px] transition-all cursor-pointer disabled:opacity-50"
                      >
                        {applyMutation.isPending && applyMutation.variables === 'BLOCKED' ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <Lock className="w-4 h-4" />
                        )}
                        <span>
                          Block {rangeAnalysis.total > 1 ? `${rangeAnalysis.total} Days` : 'This Day'}
                        </span>
                      </button>
                    )}

                    {/* SCENARIO 2: ONLY BLOCKED DATES SELECTED -> SHOW ONLY TO OPEN */}
                    {rangeAnalysis.isOnlyBlocked && (
                      <button
                        type="button"
                        disabled={applyMutation.isPending}
                        onClick={() => applyMutation.mutate('OPEN')}
                        className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-semibold shadow-sm transition-all cursor-pointer disabled:opacity-50"
                      >
                        {applyMutation.isPending && applyMutation.variables === 'OPEN' ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <Unlock className="w-4 h-4" />
                        )}
                        <span>
                          Make Available ({rangeAnalysis.total > 1 ? `${rangeAnalysis.total} Days` : '1 Day'})
                        </span>
                      </button>
                    )}

                    {/* SCENARIO 3: MIXED OPEN AND BLOCKED DATES -> SHOW BOTH (BLOCK ALL / OPEN ALL) */}
                    {rangeAnalysis.isMixed && (
                      <div className="space-y-2">
                        <button
                          type="button"
                          disabled={applyMutation.isPending}
                          onClick={() => applyMutation.mutate('BLOCKED')}
                          className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-burgundy text-white text-xs sm:text-sm font-semibold shadow-[2px_2px_0_#E8A838] hover:shadow-[1px_1px_0_#E8A838] hover:translate-x-[1px] hover:translate-y-[1px] transition-all cursor-pointer disabled:opacity-50"
                        >
                          {applyMutation.isPending && applyMutation.variables === 'BLOCKED' ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <Lock className="w-4 h-4" />
                          )}
                          <span>Block All ({rangeAnalysis.total} Days)</span>
                        </button>

                        <button
                          type="button"
                          disabled={applyMutation.isPending}
                          onClick={() => applyMutation.mutate('OPEN')}
                          className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-semibold shadow-sm transition-all cursor-pointer disabled:opacity-50"
                        >
                          {applyMutation.isPending && applyMutation.variables === 'OPEN' ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <Unlock className="w-4 h-4" />
                          )}
                          <span>Open All ({rangeAnalysis.total} Days)</span>
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Monthly Insight Widget */}
          <div className="bg-white border border-stone-200 rounded-3xl p-5 shadow-sm space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-stone-500">
                {MONTH_NAMES[viewMonth]} Overview
              </span>
              <span className="text-[11px] text-stone-400 font-medium">
                {monthStats.total} days
              </span>
            </div>

            {/* Visual ratio bar */}
            <div className="w-full h-2 rounded-full bg-stone-100 flex overflow-hidden">
              <div
                style={{
                  width: `${(monthStats.availableInMonth / monthStats.total) * 100}%`,
                }}
                className="bg-emerald-500"
                title={`${monthStats.availableInMonth} days available`}
              />
              <div
                style={{
                  width: `${(monthStats.blockedInMonth / monthStats.total) * 100}%`,
                }}
                className="bg-stone-300"
                title={`${monthStats.blockedInMonth} days blocked`}
              />
              <div
                style={{
                  width: `${(monthStats.bookedInMonth / monthStats.total) * 100}%`,
                }}
                className="bg-indigo-500"
                title={`${monthStats.bookedInMonth} days booked`}
              />
            </div>

            {/* Breakdown labels */}
            <div className="grid grid-cols-3 gap-2 pt-1 text-center text-xs">
              <div className="p-2 rounded-xl bg-emerald-50/60 border border-emerald-100">
                <span className="block font-bold text-emerald-800">
                  {monthStats.availableInMonth}
                </span>
                <span className="text-[10px] text-emerald-600 font-medium">Open</span>
              </div>
              <div className="p-2 rounded-xl bg-stone-100 border border-stone-200">
                <span className="block font-bold text-stone-700">
                  {monthStats.blockedInMonth}
                </span>
                <span className="text-[10px] text-stone-500 font-medium">Blocked</span>
              </div>
              <div className="p-2 rounded-xl bg-indigo-50/60 border border-indigo-100">
                <span className="block font-bold text-indigo-800">
                  {monthStats.bookedInMonth}
                </span>
                <span className="text-[10px] text-indigo-600 font-medium">Booked</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── Custom Stayz Confirmation Modal for Removing Periods (No browser JS alert) ── */}
      {periodToRemove && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 animate-in fade-in duration-200">
          <div
            className="absolute inset-0"
            onClick={() => !deletePeriodMutation.isPending && setPeriodToRemove(null)}
          />

          <div
            className="relative w-full max-w-md bg-white rounded-3xl p-6 sm:p-7 shadow-2xl border border-stone-200 z-10 animate-in zoom-in-95 duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Close button */}
            <button
              type="button"
              disabled={deletePeriodMutation.isPending}
              onClick={() => setPeriodToRemove(null)}
              className="absolute top-5 right-5 w-8 h-8 rounded-full flex items-center justify-center text-stone-400 hover:text-charcoal hover:bg-stone-100 transition-colors cursor-pointer disabled:opacity-50"
            >
              <X size={18} />
            </button>

            {/* Header */}
            <div className="flex items-start gap-4 mb-4">
              <div
                className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${
                  periodToRemove.type === 'BLOCKED'
                    ? 'bg-rose-100 text-rose-600'
                    : 'bg-emerald-100 text-emerald-600'
                }`}
              >
                {periodToRemove.type === 'BLOCKED' ? (
                  <Unlock className="w-6 h-6" />
                ) : (
                  <Lock className="w-6 h-6" />
                )}
              </div>
              <div className="pr-6">
                <h3 className="text-lg font-bold text-charcoal font-display">
                  {periodToRemove.type === 'BLOCKED' ? 'Unblock Dates?' : 'Remove Open Period?'}
                </h3>
                <p className="text-xs text-stone-500 mt-1 font-medium">
                  {displayDate(periodToRemove.startDate)}
                  {periodToRemove.startDate !== periodToRemove.endDate && (
                    <> &rarr; {displayDate(periodToRemove.endDate)}</>
                  )}
                </p>
              </div>
            </div>

            {/* Body */}
            <p className="text-xs sm:text-sm text-stone-600 leading-relaxed mb-6">
              {periodToRemove.type === 'BLOCKED'
                ? 'These dates will be unblocked and made immediately available for guests to discover and book.'
                : 'These dates will be removed from your explicit open calendar and follow your default listing policy.'}
            </p>

            {/* Actions */}
            <div className="flex items-center justify-end gap-3 pt-3 border-t border-stone-100">
              <button
                type="button"
                disabled={deletePeriodMutation.isPending}
                onClick={() => setPeriodToRemove(null)}
                className="px-5 py-2.5 rounded-xl border border-stone-300 text-stone-700 font-semibold text-xs sm:text-sm hover:bg-stone-50 transition-colors cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deletePeriodMutation.isPending}
                onClick={() => deletePeriodMutation.mutate(periodToRemove.id)}
                className="px-5 py-2.5 rounded-xl bg-burgundy hover:bg-burgundy/90 text-white font-semibold text-xs sm:text-sm shadow-[2px_2px_0_#E8A838] transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {deletePeriodMutation.isPending ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <CheckCircle2 className="w-4 h-4" />
                )}
                <span>
                  {deletePeriodMutation.isPending
                    ? 'Processing...'
                    : periodToRemove.type === 'BLOCKED'
                    ? 'Confirm Unblock'
                    : 'Confirm Remove'}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
