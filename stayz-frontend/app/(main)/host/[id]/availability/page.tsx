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
  ChevronLeft, ChevronRight, Lock, Unlock,
  Calendar, ArrowLeft, Loader2, X, Users,
} from 'lucide-react';

// ── Date helpers ──────────────────────────────────────────────────────────────
const MONTH_NAMES = [
  'January','February','March','April','May','June',
  'July','August','September','October','November','December',
];
const WEEKDAYS = ['Su','Mo','Tu','We','Th','Fr','Sa'];

function parseYMD(s: string): Date {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
}
function formatYMD(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
}
function todayYMD(): string { return formatYMD(new Date()); }
function addDays(s: string, n: number): string {
  const d = parseYMD(s); d.setDate(d.getDate() + n); return formatYMD(d);
}
function daysInMonth(y: number, m: number): number { return new Date(y, m + 1, 0).getDate(); }
function firstDow(y: number, m: number): number { return new Date(y, m, 1).getDay(); }
function displayDate(s: string): string {
  if (!s) return '';
  return parseYMD(s).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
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

interface SelState { start: string | null; end: string | null; picking: boolean }

export default function HostAvailabilityPage() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const accId = Number(params.id);
  const { isHost, isHydrated } = useAuth();
  const queryClient = useQueryClient();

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
    () => allHostBookings.filter(b => b.accommodationId === accId),
    [allHostBookings, accId]
  );

  // ── Calendar state ────────────────────────────────────────────────────────
  const today = useMemo(() => todayYMD(), []);
  const [viewYear, setViewYear] = useState(() => new Date().getFullYear());
  const [viewMonth, setViewMonth] = useState(() => new Date().getMonth());
  const [sel, setSel] = useState<SelState>({ start: null, end: null, picking: false });
  const [hover, setHover] = useState<string | null>(null);

  // ── Build status maps ─────────────────────────────────────────────────────
  const isUnavailableByDefault = listing?.availabilityWindow === 'UNAVAILABLE_BY_DEFAULT';

  // blocked set: host-blocked dates
  const blockedSet = useMemo(() => {
    const s = new Set<string>();
    for (const p of periods) {
      if (p.type !== 'BLOCKED') continue;
      let cur = p.startDate;
      while (cur <= p.endDate) { s.add(cur); cur = addDays(cur, 1); }
    }
    return s;
  }, [periods]);

  // open set: host-opened dates (for UNAVAILABLE_BY_DEFAULT listings or explicit open ranges)
  const openSet = useMemo(() => {
    const s = new Set<string>();
    for (const p of periods) {
      if (p.type !== 'OPEN') continue;
      let cur = p.startDate;
      while (cur <= p.endDate) { s.add(cur); cur = addDays(cur, 1); }
    }
    return s;
  }, [periods]);

  // booked map: date -> booking status (CONFIRMED takes priority over PENDING)
  const bookedMap = useMemo(() => {
    const m = new Map<string, DayStatus>();
    // Process PENDING first, then CONFIRMED overwrites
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

  // What status is a given date?
  function getDayStatus(dateStr: string): DayStatus {
    if (bookedMap.has(dateStr)) return bookedMap.get(dateStr)!;
    if (blockedSet.has(dateStr)) return 'blocked';
    if (isUnavailableByDefault) {
      return openSet.has(dateStr) ? 'available' : 'blocked';
    }
    return 'available';
  }

  // What is the dominant status of the current selection?
  const selectionStatus = useMemo((): DayStatus | 'mixed' | null => {
    if (!sel.start) return null;
    const end = sel.end ?? sel.start;
    const statuses = new Set<DayStatus>();
    let cur = sel.start;
    while (cur <= end) {
      const st = getDayStatus(cur);
      statuses.add(st);
      cur = addDays(cur, 1);
    }
    if (statuses.size === 1) return [...statuses][0];
    return 'mixed';
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sel.start, sel.end, blockedSet, openSet, bookedMap, isUnavailableByDefault]);

  // Does the selection contain any guest-booked dates?
  const selHasBooked = useMemo(() => {
    if (!sel.start) return false;
    const end = sel.end ?? sel.start;
    let cur = sel.start;
    while (cur <= end) {
      if (bookedMap.has(cur)) return true;
      cur = addDays(cur, 1);
    }
    return false;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sel.start, sel.end, bookedMap]);

  // ── Month nav ─────────────────────────────────────────────────────────────
  const prevMonth = () => {
    if (viewMonth === 0) { setViewYear(y => y-1); setViewMonth(11); }
    else setViewMonth(m => m-1);
  };
  const nextMonth = () => {
    if (viewMonth === 11) { setViewYear(y => y+1); setViewMonth(0); }
    else setViewMonth(m => m+1);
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
      const dateStr = `${viewYear}-${String(viewMonth+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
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

  // ── Click handler ─────────────────────────────────────────────────────────
  const handleDayClick = useCallback((dateStr: string) => {
    if (dateStr < today) return;
    setSel(prev => {
      if (!prev.picking || !prev.start) {
        return { start: dateStr, end: null, picking: true };
      }
      if (prev.start === dateStr) {
        // Same date → single day
        return { start: dateStr, end: dateStr, picking: false };
      }
      const s = prev.start <= dateStr ? prev.start : dateStr;
      const e = prev.start <= dateStr ? dateStr : prev.start;
      return { start: s, end: e, picking: false };
    });
  }, [today]);

  const clearSel = useCallback(() => setSel({ start: null, end: null, picking: false }), []);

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

  const selectedDays = sel.start
    ? dayCount(sel.start, sel.end ?? sel.start)
    : 0;

  // ── Day style ─────────────────────────────────────────────────────────────
  function getDayStyles(cell: {
    dateStr: string;
    day: number;
    colIdx: number;
    isFirstDay: boolean;
    isLastDay: boolean;
  }) {
    const { dateStr, colIdx, isFirstDay, isLastDay } = cell;
    const isPast    = dateStr < today;
    const isToday   = dateStr === today;
    const status    = getDayStatus(dateStr);
    const isStart   = dateStr === effStart;
    const isEnd     = dateStr === effEnd;
    const inRange   = !!(effStart && effEnd && dateStr >= effStart && dateStr <= effEnd);
    const isBooked  = status === 'booked-confirmed' || status === 'booked-pending';
    const isBlocked = status === 'blocked';
    const isMultiDayRange = !!(effStart && effEnd && effStart !== effEnd);

    // Range background bar (rendered behind button)
    let rangeBarCls: string | null = null;
    if (isMultiDayRange && inRange) {
      const baseBar = 'absolute top-1/2 -translate-y-1/2 h-10 sm:h-11 bg-[#F7E6E9] z-0 pointer-events-none';
      if (isStart) {
        // Starts at center of start circle and extends right
        const roundR = colIdx === 6 || isLastDay ? 'rounded-r-full' : '';
        rangeBarCls = `${baseBar} left-1/2 right-0 ${roundR}`.trim();
      } else if (isEnd) {
        // Starts at left edge and stops at center of end circle
        const roundL = colIdx === 0 || isFirstDay ? 'rounded-l-full' : '';
        rangeBarCls = `${baseBar} left-0 right-1/2 ${roundL}`.trim();
      } else {
        // Full width for days between start and end
        const roundL = colIdx === 0 || isFirstDay ? 'rounded-l-full' : '';
        const roundR = colIdx === 6 || isLastDay ? 'rounded-r-full' : '';
        rangeBarCls = `${baseBar} left-0 right-0 ${roundL} ${roundR}`.trim();
      }
    }

    const baseBtn = 'relative z-10 w-10 h-10 sm:w-11 sm:h-11 text-sm rounded-full flex items-center justify-center transition-all select-none';
    let btnCls = baseBtn;

    if (isStart || isEnd) {
      btnCls += ' bg-burgundy text-white font-semibold shadow-xs cursor-pointer hover:bg-burgundy/90';
    } else if (inRange) {
      btnCls += ' text-burgundy font-semibold cursor-pointer hover:bg-burgundy/10';
    } else if (isBooked) {
      const bookedColor = status === 'booked-confirmed'
        ? 'bg-indigo-100 text-indigo-700'
        : 'bg-amber-100 text-amber-700';
      btnCls += ` ${bookedColor} font-medium cursor-not-allowed`;
    } else if (isBlocked) {
      btnCls += ' bg-stone-200 text-stone-400 line-through font-medium hover:bg-stone-300 cursor-pointer';
    } else if (isPast) {
      btnCls += ' text-stone-300 font-normal cursor-not-allowed';
    } else {
      btnCls += ' text-charcoal font-medium hover:bg-stone-100 cursor-pointer';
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
      const label = type === 'BLOCKED' ? 'blocked' : 'unblocked';
      toast.success(`${days} day${days !== 1 ? 's' : ''} ${label}.`);
      clearSel();
    },
    onError: (err) => toast.error(getErrorMessage(err) || 'Failed to apply.'),
  });

  const deletePeriodMutation = useMutation({
    mutationFn: (id: number) => availabilitiesApi.delete(accId, id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['host-availability', accId] });
      toast.success('Period removed.');
    },
    onError: (err) => toast.error(getErrorMessage(err) || 'Failed to remove.'),
  });

  // ── Periods lists ─────────────────────────────────────────────────────────
  const blockedPeriods = useMemo(
    () => periods.filter(p => p.type === 'BLOCKED').sort((a,b) => a.startDate.localeCompare(b.startDate)),
    [periods]
  );

  const openPeriods = useMemo(
    () => periods.filter(p => p.type === 'OPEN').sort((a,b) => a.startDate.localeCompare(b.startDate)),
    [periods]
  );

  // Upcoming bookings
  const upcomingBookings = useMemo(
    () => bookings
      .filter(b => (b.status === 'CONFIRMED' || b.status === 'PENDING') && b.checkOutDate >= today)
      .sort((a,b) => a.checkInDate.localeCompare(b.checkInDate)),
    [bookings, today]
  );

  if (!isHydrated) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-burgundy" />
      </div>
    );
  }

  // ── Render ────────────────────────────────────────────────────────────────
  const hasSelection = !!sel.start && !sel.picking;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10">

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div className="flex items-center gap-3">
          <Link href="/host/dashboard" className="p-2 rounded-xl border border-stone-200 text-stone-500 hover:text-charcoal hover:bg-stone-50 transition-colors">
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <h1 className="text-2xl sm:text-3xl font-display font-bold text-charcoal">Availability</h1>
            {listing && (
              <div className="flex flex-wrap items-center gap-2 mt-1">
                <p className="text-sm text-stone-500 truncate max-w-xs sm:max-w-sm flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-burgundy shrink-0" />{listing.title}
                </p>
                <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-stone-100 text-stone-600 border border-stone-200">
                  {listing.availabilityWindow === 'UNAVAILABLE_BY_DEFAULT'
                    ? 'Unavailable by default'
                    : `${listing.availabilityWindow.replace('MONTHS_', '')} Months Window`}
                </span>
              </div>
            )}
          </div>
        </div>
        <div className="flex gap-2 self-start sm:self-auto">
          <Link href={`/host/${accId}/bookings`} className="px-4 py-2 text-xs font-semibold rounded-xl border border-stone-200 text-stone-600 hover:bg-stone-50 transition-colors">
            Booking Requests
          </Link>
          <Link href={`/host/${accId}/edit`} className="px-4 py-2 text-xs font-semibold rounded-xl border border-stone-200 text-stone-600 hover:bg-stone-50 transition-colors">
            Edit Listing
          </Link>
        </div>
      </div>

      {/* ── Main two-column layout ── */}
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_330px] gap-6 items-start">

        {/* ── LEFT: Calendar card ── */}
        <div className="bg-white border border-stone-200 rounded-3xl shadow-xs overflow-hidden">

          {/* Month navigation */}
          <div className="flex items-center justify-between px-6 sm:px-10 py-5 border-b border-stone-100">
            <button
              onClick={prevMonth}
              className="p-2 rounded-xl hover:bg-stone-100 transition-colors text-stone-500 hover:text-charcoal"
              aria-label="Previous month"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <span className="text-xl font-display font-bold text-charcoal">
              {MONTH_NAMES[viewMonth]} {viewYear}
            </span>
            <button
              onClick={nextMonth}
              className="p-2 rounded-xl hover:bg-stone-100 transition-colors text-stone-500 hover:text-charcoal"
              aria-label="Next month"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>

          {/* Calendar grid */}
          <div className="px-4 sm:px-8 py-6">
            <div className="grid grid-cols-7 mb-1">
              {WEEKDAYS.map(d => (
                <div key={d} className="text-center text-[11px] font-bold text-stone-400 uppercase tracking-widest py-2">
                  {d}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7">
              {dayCells.map((cell, idx) => {
                if (!cell) return <div key={`blank-${idx}`} className="h-12 sm:h-14" />;
                const { rangeBarCls, btnCls, isPast, isBooked } = getDayStyles(cell);
                return (
                  <div key={cell.dateStr} className="relative flex items-center justify-center h-12 sm:h-14">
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

          {/* Legend */}
          <div className="px-6 sm:px-10 py-4 border-t border-stone-100 flex flex-wrap gap-x-5 gap-y-2 text-xs text-stone-500">
            <span className="flex items-center gap-2"><span className="w-4 h-4 rounded-full bg-white border border-stone-300 inline-block" />Available</span>
            <span className="flex items-center gap-2"><span className="w-4 h-4 rounded-full bg-stone-200 inline-block" />Blocked by you</span>
            <span className="flex items-center gap-2"><span className="w-4 h-4 rounded-full bg-indigo-100 inline-block" />Confirmed</span>
            <span className="flex items-center gap-2"><span className="w-4 h-4 rounded-full bg-amber-100 inline-block" />Pending</span>
            <span className="flex items-center gap-2"><span className="w-4 h-4 rounded-full bg-burgundy inline-block" />Selected</span>
            <span className="flex items-center gap-2"><span className="w-4 h-4 rounded-full ring-2 ring-burgundy inline-block" />Today</span>
          </div>
        </div>

        {/* ── RIGHT: Panel column ── */}
        <div className="flex flex-col gap-5 lg:sticky lg:top-24">

          {/* ── Contextual action panel ── */}
          <div className={`bg-white border rounded-3xl shadow-xs overflow-hidden transition-all duration-300 ${
            hasSelection
              ? 'border-burgundy/30 shadow-[0_0_0_3px_#F7E6E9]'
              : 'border-stone-200'
          }`}>

            {/* Idle state */}
            {!sel.start && (
              <div className="p-6 text-center">
                <div className="w-12 h-12 mx-auto mb-3 rounded-2xl bg-burgundy/10 text-burgundy flex items-center justify-center">
                  <Calendar className="w-6 h-6" />
                </div>
                <p className="text-sm font-semibold text-charcoal">Select dates</p>
                <p className="text-xs text-stone-400 mt-1 leading-relaxed">
                  Click a day to start. Click again to set the end date, or click the same day for a single day.
                </p>
              </div>
            )}

            {/* Mid-selection state */}
            {sel.picking && sel.start && (
              <div className="p-6">
                <p className="text-xs font-bold uppercase tracking-widest text-stone-400 mb-3">Selecting range</p>
                <div className="rounded-xl bg-amber-50 border border-amber-200 px-4 py-3">
                  <p className="text-sm font-semibold text-amber-800">{displayDate(sel.start)}</p>
                  <p className="text-xs text-amber-600 mt-0.5">Now click an end date →</p>
                </div>
              </div>
            )}

            {/* Confirmed selection */}
            {hasSelection && sel.start && (
              <div className="p-6">
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-widest text-stone-400 mb-1">Selected</p>
                    <p className="text-base font-display font-bold text-charcoal">
                      {sel.end && sel.end !== sel.start
                        ? `${displayShort(sel.start)} → ${displayShort(sel.end)}`
                        : displayDate(sel.start)
                      }
                    </p>
                    <p className="text-xs text-stone-400 mt-0.5">
                      {selectedDays} day{selectedDays !== 1 ? 's' : ''}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={clearSel}
                    className="p-1.5 rounded-lg text-stone-400 hover:text-charcoal hover:bg-stone-100 transition-colors"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* Current status badge */}
                <div className={`rounded-xl px-3.5 py-2.5 mb-4 text-xs font-medium ${
                  selHasBooked
                    ? 'bg-amber-50 border border-amber-200 text-amber-700'
                    : selectionStatus === 'blocked'
                    ? 'bg-stone-100 border border-stone-200 text-stone-600'
                    : selectionStatus === 'available'
                    ? 'bg-emerald-50 border border-emerald-200 text-emerald-700'
                    : 'bg-stone-50 border border-stone-200 text-stone-500'
                }`}>
                  {selHasBooked ? (
                    <span className="flex items-center gap-1.5"><Users className="w-3.5 h-3.5" />Includes guest-reserved dates</span>
                  ) : selectionStatus === 'blocked' ? (
                    <span className="flex items-center gap-1.5"><Lock className="w-3.5 h-3.5" />Blocked by you</span>
                  ) : selectionStatus === 'available' ? (
                    <span className="flex items-center gap-1.5"><Unlock className="w-3.5 h-3.5" />Available to guests</span>
                  ) : (
                    <span>Mixed — some blocked, some available</span>
                  )}
                </div>

                {/* Action buttons */}
                {!selHasBooked && (
                  <div className="flex flex-col gap-2">
                    <button
                      type="button"
                      disabled={applyMutation.isPending}
                      onClick={() => applyMutation.mutate('BLOCKED')}
                      className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-burgundy text-white text-sm font-semibold shadow-[2px_2px_0_#E8A838] hover:shadow-[1px_1px_0_#E8A838] hover:translate-x-[1px] hover:translate-y-[1px] transition-all disabled:opacity-50 cursor-pointer"
                    >
                      {applyMutation.isPending && applyMutation.variables === 'BLOCKED'
                        ? <Loader2 className="w-4 h-4 animate-spin" />
                        : <Lock className="w-4 h-4" />
                      }
                      Block {selectedDays > 1 ? `${selectedDays} Days` : 'This Day'}
                    </button>

                    <button
                      type="button"
                      disabled={applyMutation.isPending}
                      onClick={() => applyMutation.mutate('OPEN')}
                      className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl border border-emerald-300 bg-emerald-50 text-emerald-700 text-sm font-semibold hover:bg-emerald-100 transition-colors disabled:opacity-50 cursor-pointer"
                    >
                      {applyMutation.isPending && applyMutation.variables === 'OPEN'
                        ? <Loader2 className="w-4 h-4 animate-spin" />
                        : <Unlock className="w-4 h-4" />
                      }
                      Mark Available
                    </button>
                  </div>
                )}

                {selHasBooked && (
                  <p className="text-[11px] text-stone-400 text-center leading-relaxed">
                    Deselect booked dates to manage the remaining ones.
                  </p>
                )}
              </div>
            )}
          </div>

          {/* ── Blocked periods ── */}
          <div className="bg-white border border-stone-200 rounded-3xl shadow-xs p-5">
            <div className="flex items-center gap-2 mb-3">
              <div className="w-7 h-7 rounded-lg bg-stone-100 text-stone-500 flex items-center justify-center">
                <Lock className="w-3.5 h-3.5" />
              </div>
              <h2 className="font-display font-bold text-charcoal text-sm">Blocked by you</h2>
              {blockedPeriods.length > 0 && (
                <span className="ml-auto text-[10px] font-bold px-2 py-0.5 rounded-full bg-stone-100 text-stone-600">
                  {blockedPeriods.length}
                </span>
              )}
            </div>

            {periodsLoading ? (
              <div className="space-y-2">{[1,2,3].map(i => <div key={i} className="h-10 rounded-xl skeleton-shimmer" />)}</div>
            ) : blockedPeriods.length === 0 ? (
              <p className="text-xs text-stone-400 text-center py-5">No dates blocked yet.</p>
            ) : (
              <div className="space-y-1.5 max-h-48 overflow-y-auto pr-0.5">
                {blockedPeriods.map(p => {
                  const n = dayCount(p.startDate, p.endDate);
                  const deleting = deletePeriodMutation.isPending && deletePeriodMutation.variables === p.id;
                  return (
                    <div key={p.id} className="flex items-center justify-between gap-3 rounded-xl px-3 py-2.5 border border-stone-100 hover:border-stone-200 hover:bg-stone-50 group transition-all">
                      <div>
                        <p className="text-xs font-semibold text-charcoal">
                          {displayShort(p.startDate)}{p.startDate !== p.endDate && <> &rarr; {displayShort(p.endDate)}</>}
                        </p>
                        <p className="text-[10px] text-stone-400">{n} day{n!==1?'s':''}</p>
                      </div>
                      <button
                        type="button"
                        disabled={deleting}
                        onClick={() => {
                          if (window.confirm(`Unblock?\n${displayDate(p.startDate)} → ${displayDate(p.endDate)}`))
                            deletePeriodMutation.mutate(p.id);
                        }}
                        className="shrink-0 px-2.5 py-1 rounded-lg text-[10px] font-semibold text-stone-400 group-hover:text-burgundy group-hover:bg-burgundy/10 transition-colors disabled:opacity-40 cursor-pointer"
                      >
                        {deleting ? <Loader2 className="w-3 h-3 animate-spin" /> : 'Unblock'}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* ── Open periods (for UNAVAILABLE_BY_DEFAULT or explicit open) ── */}
          {(isUnavailableByDefault || openPeriods.length > 0) && (
            <div className="bg-white border border-stone-200 rounded-3xl shadow-xs p-5">
              <div className="flex items-center gap-2 mb-3">
                <div className="w-7 h-7 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
                  <Unlock className="w-3.5 h-3.5" />
                </div>
                <h2 className="font-display font-bold text-charcoal text-sm">Open for guests</h2>
                {openPeriods.length > 0 && (
                  <span className="ml-auto text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700">
                    {openPeriods.length}
                  </span>
                )}
              </div>

              {periodsLoading ? (
                <div className="space-y-2">{[1,2].map(i => <div key={i} className="h-10 rounded-xl skeleton-shimmer" />)}</div>
              ) : openPeriods.length === 0 ? (
                <p className="text-xs text-stone-400 text-center py-4">No dates opened yet. Select dates to open them.</p>
              ) : (
                <div className="space-y-1.5 max-h-48 overflow-y-auto pr-0.5">
                  {openPeriods.map(p => {
                    const n = dayCount(p.startDate, p.endDate);
                    const deleting = deletePeriodMutation.isPending && deletePeriodMutation.variables === p.id;
                    return (
                      <div key={p.id} className="flex items-center justify-between gap-3 rounded-xl px-3 py-2.5 border border-stone-100 hover:border-emerald-200 hover:bg-emerald-50/30 group transition-all">
                        <div>
                          <p className="text-xs font-semibold text-charcoal">
                            {displayShort(p.startDate)}{p.startDate !== p.endDate && <> &rarr; {displayShort(p.endDate)}</>}
                          </p>
                          <p className="text-[10px] text-stone-400">{n} day{n!==1?'s':''}</p>
                        </div>
                        <button
                          type="button"
                          disabled={deleting}
                          onClick={() => {
                            if (window.confirm(`Remove open period?\n${displayDate(p.startDate)} → ${displayDate(p.endDate)}`))
                              deletePeriodMutation.mutate(p.id);
                          }}
                          className="shrink-0 px-2.5 py-1 rounded-lg text-[10px] font-semibold text-stone-400 group-hover:text-burgundy group-hover:bg-burgundy/10 transition-colors disabled:opacity-40 cursor-pointer"
                        >
                          {deleting ? <Loader2 className="w-3 h-3 animate-spin" /> : 'Remove'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* ── Guest reservations ── */}
          <div className="bg-white border border-stone-200 rounded-3xl shadow-xs p-5">
            <div className="flex items-center gap-2 mb-3">
              <div className="w-7 h-7 rounded-lg bg-indigo-50 text-indigo-500 flex items-center justify-center">
                <Users className="w-3.5 h-3.5" />
              </div>
              <h2 className="font-display font-bold text-charcoal text-sm">Guest Reservations</h2>
              {upcomingBookings.length > 0 && (
                <span className="ml-auto text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-600">
                  {upcomingBookings.length}
                </span>
              )}
            </div>

            {upcomingBookings.length === 0 ? (
              <p className="text-xs text-stone-400 text-center py-5">No upcoming reservations.</p>
            ) : (
              <div className="space-y-1.5 max-h-48 overflow-y-auto pr-0.5">
                {upcomingBookings.map(b => (
                  <div key={b.id} className="rounded-xl px-3 py-2.5 border border-stone-100 hover:border-indigo-200 hover:bg-indigo-50/30 transition-all">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-semibold text-charcoal truncate">{b.guestName}</p>
                      <span className={`shrink-0 text-[9px] font-bold px-1.5 py-0.5 rounded-full uppercase tracking-wide ${
                        b.status === 'CONFIRMED' ? 'bg-indigo-100 text-indigo-700' : 'bg-amber-100 text-amber-700'
                      }`}>
                        {b.status}
                      </span>
                    </div>
                    <p className="text-[10px] text-stone-400 mt-0.5">
                      {displayShort(b.checkInDate)} &rarr; {displayShort(b.checkOutDate)} &middot; {b.nights} night{b.nights!==1?'s':''}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

        </div>{/* end right col */}
      </div>{/* end main grid */}
    </div>
  );
}