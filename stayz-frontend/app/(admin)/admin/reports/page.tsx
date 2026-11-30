'use client';

import { useState, useMemo } from 'react';
import Link from 'next/link';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  Flag,
  CheckCircle2,
  XCircle,
  Home,
  Star,
  Clock,
  AlertCircle,
  User,
  UserX,
  MessageSquare,
  Trash2,
  ExternalLink,
  Search,
  RotateCcw,
  AlertTriangle,
  X,
  ShieldAlert,
  Archive,
  Loader2,
} from 'lucide-react';
import { adminApi, type AdminReport } from '@/lib/api';

// ── Status Tabs Config ────────────────────────────────────────────────────────
const STATUS_TABS = [
  { label: 'All Reports', value: '' },
  { label: 'Pending Review', value: 'OPEN' },
  { label: 'Resolved', value: 'RESOLVED' },
  { label: 'Dismissed', value: 'DISMISSED' },
];

const TARGET_TYPES = [
  { label: 'All Targets', value: '' },
  { label: 'Accommodations', value: 'ACCOMMODATION', icon: Home },
  { label: 'Reviews', value: 'REVIEW', icon: MessageSquare },
  { label: 'User Profiles', value: 'USER_PROFILE', icon: User },
];

const statusStyles: Record<string, { bg: string; text: string; border: string; dot: string; label: string }> = {
  OPEN: {
    bg: 'bg-amber-50',
    text: 'text-amber-800',
    border: 'border-amber-200',
    dot: 'bg-amber-500',
    label: 'Pending Review',
  },
  RESOLVED: {
    bg: 'bg-emerald-50',
    text: 'text-emerald-800',
    border: 'border-emerald-200',
    dot: 'bg-emerald-500',
    label: 'Resolved',
  },
  DISMISSED: {
    bg: 'bg-stone-100',
    text: 'text-stone-600',
    border: 'border-stone-200',
    dot: 'bg-stone-400',
    label: 'Dismissed',
  },
};

const targetIcons: Record<string, React.ElementType> = {
  ACCOMMODATION: Home,
  REVIEW: MessageSquare,
  USER_PROFILE: User,
};

// ── Confirmation Modal ────────────────────────────────────────────────────────
function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  destructive,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 animate-in fade-in duration-200">
      <div className="absolute inset-0" onClick={onCancel} />

      <div
        className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl border border-stone-200 p-6 z-10 animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start gap-3.5 mb-4">
          <div
            className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 ${
              destructive ? 'bg-rose-100 text-rose-600' : 'bg-amber-100 text-amber-700'
            }`}
          >
            <AlertTriangle size={20} />
          </div>
          <div>
            <h3 className="text-base font-display font-bold text-charcoal leading-snug">
              {title}
            </h3>
            <p className="text-xs text-stone-500 mt-1 leading-relaxed">{description}</p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 justify-end pt-3 border-t border-stone-100">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 rounded-xl text-xs font-semibold text-stone-600 hover:bg-stone-100 transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`px-5 py-2 rounded-xl text-xs font-semibold text-white shadow-xs transition-all cursor-pointer ${
              destructive
                ? 'bg-rose-600 hover:bg-rose-700 shadow-rose-200'
                : 'bg-burgundy hover:bg-burgundy/90 shadow-[2px_2px_0_#E8A838]'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Archive Listing & Refund Modal ──────────────────────────────────────────
const PRESET_ARCHIVE_REASONS = [
  'Safety and community guidelines violation',
  'Misleading listing details or inaccurate photos',
  'Fraudulent property details or unresponsive host',
  'Sanitary and hygiene issues reported by guests',
  'Property unavailable or permit compliance issue',
  'Other (specify custom reason)',
];

interface ArchiveListingModalProps {
  open: boolean;
  target: { id: number; title: string; defaultReason?: string } | null;
  isPending: boolean;
  onConfirm: (reason: string) => void;
  onCancel: () => void;
}

function ArchiveListingModal({
  open,
  target,
  isPending,
  onConfirm,
  onCancel,
}: ArchiveListingModalProps) {
  const [selectedPreset, setSelectedPreset] = useState(PRESET_ARCHIVE_REASONS[0]);
  const [customReason, setCustomReason] = useState('');

  if (!open || !target) return null;

  const effectiveReason =
    selectedPreset === 'Other (specify custom reason)'
      ? customReason.trim()
      : customReason.trim()
      ? `${selectedPreset}: ${customReason.trim()}`
      : selectedPreset;

  const handleConfirm = () => {
    if (!effectiveReason) {
      toast.error('Please specify a reason for archiving');
      return;
    }
    onConfirm(effectiveReason);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="absolute inset-0" onClick={isPending ? undefined : onCancel} />

      <div
        className="relative w-full max-w-lg bg-white rounded-3xl shadow-2xl border border-stone-200 p-6 z-10 animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 mb-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-rose-100 text-rose-700 flex items-center justify-center shrink-0">
              <Archive size={22} />
            </div>
            <div>
              <h3 className="text-base font-display font-bold text-charcoal">
                Archive & Delist Accommodation
              </h3>
              <p className="text-xs text-stone-500 line-clamp-1 mt-0.5">
                {target.title}
              </p>
            </div>
          </div>
          {!isPending && (
            <button
              type="button"
              onClick={onCancel}
              className="p-1.5 rounded-xl text-stone-400 hover:text-stone-600 hover:bg-stone-100 transition-colors cursor-pointer"
            >
              <X size={18} />
            </button>
          )}
        </div>

        {/* Reporter Context if available */}
        {target.defaultReason && (
          <div className="mb-4 text-[11px] text-stone-600 bg-stone-50 p-3 rounded-2xl border border-stone-200">
            <span className="font-semibold text-stone-700">Flagged reason from report: </span>
            <span className="italic text-rose-900">"{target.defaultReason}"</span>
          </div>
        )}

        {/* Automatic actions warning callout */}
        <div className="p-4 rounded-2xl bg-rose-50/80 border border-rose-200 text-xs text-rose-950 space-y-1.5 mb-5">
          <div className="flex items-center gap-1.5 font-bold text-rose-900">
            <AlertTriangle size={15} className="shrink-0 text-rose-600" />
            <span>Automatic Actions Triggered Upon Archiving:</span>
          </div>
          <ul className="list-disc pl-5 space-y-1 text-rose-900/90 leading-relaxed">
            <li>The listing is immediately hidden and excluded from search results.</li>
            <li>All active & upcoming bookings will be <strong>cancelled</strong>.</li>
            <li>Each booked guest will receive a <strong>100% full refund</strong>.</li>
            <li>
              Guests will be sent an official notification that the listing is no longer
              available with the cause you specify below, confirming their refund.
            </li>
          </ul>
        </div>

        {/* Reason Selection */}
        <div className="space-y-3.5 mb-5">
          <div>
            <label className="block text-xs font-bold text-charcoal mb-1.5">
              Select Cause for Archiving
            </label>
            <div className="grid grid-cols-1 gap-1.5 max-h-44 overflow-y-auto pr-1">
              {PRESET_ARCHIVE_REASONS.map((preset) => {
                const isSelected = selectedPreset === preset;
                return (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setSelectedPreset(preset)}
                    className={`w-full text-left px-3.5 py-2 rounded-xl text-xs font-medium border transition-all cursor-pointer flex items-center justify-between ${
                      isSelected
                        ? 'bg-rose-50 border-rose-300 text-rose-900 font-semibold'
                        : 'bg-white border-stone-200 text-stone-700 hover:bg-stone-50'
                    }`}
                  >
                    <span>{preset}</span>
                    {isSelected && (
                      <span className="w-2 h-2 rounded-full bg-rose-600 shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-charcoal mb-1.5">
              Additional Details / Cause to Inform Guests:
            </label>
            <textarea
              rows={3}
              value={customReason}
              onChange={(e) => setCustomReason(e.target.value)}
              placeholder="Provide specific details about why this listing was archived. Guests will see this in their cancellation & refund notification..."
              className="w-full p-3 rounded-xl border border-stone-200 text-xs text-charcoal placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-rose-500/30 focus:border-rose-500 resize-none"
            />
          </div>
        </div>

        {/* Footer Buttons */}
        <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-stone-100">
          <button
            type="button"
            disabled={isPending}
            onClick={onCancel}
            className="px-4 py-2 rounded-xl text-xs font-semibold text-stone-600 hover:bg-stone-100 transition-colors disabled:opacity-50 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={isPending || !effectiveReason}
            onClick={handleConfirm}
            className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 disabled:opacity-50 shadow-xs shadow-rose-200 transition-all cursor-pointer"
          >
            {isPending ? (
              <>
                <Loader2 size={13} className="animate-spin" />
                <span>Archiving & Refunding...</span>
              </>
            ) : (
              <>
                <Archive size={13} />
                <span>Archive Listing & Refund Guests</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Admin Reports Page Component ──────────────────────────────────────────────
export default function AdminReportsPage() {
  const queryClient = useQueryClient();

  // Filters
  const [statusFilter, setStatusFilter] = useState('');
  const [targetTypeFilter, setTargetTypeFilter] = useState('');
  const [search, setSearch] = useState('');

  // Confirmation dialog state
  const [dialog, setDialog] = useState<{
    title: string;
    description: string;
    confirmLabel: string;
    destructive?: boolean;
    onConfirm: () => void;
  } | null>(null);

  // Archive accommodation state
  const [archiveTarget, setArchiveTarget] = useState<{
    id: number;
    title: string;
    defaultReason?: string;
  } | null>(null);

  // ── Query ───────────────────────────────────────────────────────────────────
  const { data: reports = [], isLoading } = useQuery<AdminReport[]>({
    queryKey: ['admin', 'reports', statusFilter],
    queryFn: () => adminApi.getReports(statusFilter || undefined),
  });

  // Client-side filtering by Target Type and Search
  const filteredReports = useMemo(() => {
    return reports.filter((r) => {
      if (targetTypeFilter && r.targetType !== targetTypeFilter) {
        return false;
      }
      if (search.trim()) {
        const q = search.toLowerCase();
        const matchesTitle = r.targetTitle?.toLowerCase().includes(q);
        const matchesReason = r.reason?.toLowerCase().includes(q);
        const matchesReporter = `${r.reporterFirstName} ${r.reporterLastName} ${r.reporterEmail}`
          .toLowerCase()
          .includes(q);
        const matchesContent = r.targetContent?.toLowerCase().includes(q);
        if (!matchesTitle && !matchesReason && !matchesReporter && !matchesContent) {
          return false;
        }
      }
      return true;
    });
  }, [reports, targetTypeFilter, search]);

  // Open reports count
  const openCount = useMemo(() => {
    return reports.filter((r) => r.status === 'OPEN').length;
  }, [reports]);

  // ── Moderation Mutations ────────────────────────────────────────────────────
  const resolveMutation = useMutation({
    mutationFn: (id: number) => adminApi.resolveReport(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin'] });
      toast.success('Report marked as resolved');
      setDialog(null);
    },
    onError: () => toast.error('Failed to resolve report'),
  });

  const dismissMutation = useMutation({
    mutationFn: (id: number) => adminApi.dismissReport(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin'] });
      toast.success('Report dismissed');
      setDialog(null);
    },
    onError: () => toast.error('Failed to dismiss report'),
  });

  const suspendAccMutation = useMutation({
    mutationFn: ({ id, reason }: { id: number; reason?: string }) =>
      adminApi.suspendAccommodation(id, reason),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin'] });
      toast.success('Listing archived, active bookings cancelled, and guests refunded.');
      setArchiveTarget(null);
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || 'Failed to archive accommodation');
    },
  });

  const suspendUserMutation = useMutation({
    mutationFn: (userId: number) => adminApi.updateUserStatus(userId, 'SUSPENDED'),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin'] });
      toast.success('User account suspended successfully');
      setDialog(null);
    },
    onError: () => toast.error('Failed to suspend user'),
  });

  const deleteReviewMutation = useMutation({
    mutationFn: (id: number) => adminApi.deleteReview(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin'] });
      toast.success('Reported review deleted successfully');
      setDialog(null);
    },
    onError: () => toast.error('Failed to delete review'),
  });

  const fmtDate = (d: string) =>
    new Date(d).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });

  const handleResetFilters = () => {
    setStatusFilter('');
    setTargetTypeFilter('');
    setSearch('');
  };

  const hasFilters = Boolean(statusFilter || targetTypeFilter || search);

  return (
    <div className="p-6 sm:p-8 space-y-6 max-w-[1300px]">
      {/* ── Page Header ─────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-display font-black tracking-tight text-charcoal">
            Reports & Moderation
          </h1>
          <p className="text-xs sm:text-sm text-stone-500 mt-1">
            Review community flags, investigate violations, and enforce Stayz quality standards
          </p>
        </div>
      </div>

      {/* ── Status Tabs & Filter Toolbar ─────────────────────────── */}
      <div className="bg-white border border-stone-200 rounded-2xl p-4 shadow-xs space-y-3.5">
        {/* Status Tabs Bar */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
          {STATUS_TABS.map((tab) => {
            const isActive = statusFilter === tab.value;
            const showBadge = tab.value === 'OPEN' && openCount > 0;

            return (
              <button
                key={tab.value}
                type="button"
                onClick={() => setStatusFilter(tab.value)}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold shrink-0 transition-all cursor-pointer ${
                  isActive
                    ? 'bg-burgundy text-white shadow-xs'
                    : 'text-stone-600 hover:bg-stone-100 hover:text-charcoal'
                }`}
              >
                <span>{tab.label}</span>
                {showBadge && (
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      isActive ? 'bg-[#E8A838] text-charcoal' : 'bg-rose-100 text-rose-700'
                    }`}
                  >
                    {openCount}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Target Type & Search Row */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-stone-100">
          <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[280px]">
            {/* Search */}
            <div className="relative flex-1 min-w-[200px] max-w-sm">
              <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400" />
              <input
                type="text"
                placeholder="Search reports or reasons…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-9 pr-8 py-2 rounded-xl border border-stone-200 text-xs text-charcoal placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-burgundy/30 focus:border-burgundy"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600 p-0.5"
                >
                  <X size={13} />
                </button>
              )}
            </div>

            {/* Target Type Filter */}
            <select
              value={targetTypeFilter}
              onChange={(e) => setTargetTypeFilter(e.target.value)}
              className="px-3.5 py-2 rounded-xl border border-stone-200 bg-white text-xs font-semibold text-charcoal focus:outline-none focus:ring-2 focus:ring-burgundy/30 cursor-pointer shadow-2xs"
            >
              {TARGET_TYPES.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </select>

            {/* Reset */}
            {hasFilters && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-stone-500 hover:text-burgundy hover:bg-stone-50 transition-colors cursor-pointer"
              >
                <RotateCcw size={12} />
                <span>Reset</span>
              </button>
            )}
          </div>

          <span className="text-xs font-semibold text-stone-400">
            {filteredReports.length} report{filteredReports.length !== 1 ? 's' : ''} listed
          </span>
        </div>
      </div>

      {/* ── Reports List ─────────────────────────────────────────── */}
      {isLoading ? (
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-44 rounded-3xl bg-stone-200 animate-pulse" />
          ))}
        </div>
      ) : !filteredReports.length ? (
        <div className="bg-white border border-stone-200 rounded-3xl p-16 text-center shadow-xs">
          <div className="w-14 h-14 rounded-2xl bg-stone-100 text-stone-400 flex items-center justify-center mx-auto mb-3">
            <Flag size={26} />
          </div>
          <p className="text-base font-bold text-charcoal font-display">No reports found</p>
          <p className="text-xs text-stone-400 mt-1 max-w-sm mx-auto">
            {hasFilters
              ? 'No reports match your active filter combination. Try resetting your filters.'
              : 'The platform is healthy! No community flags or violations have been submitted.'}
          </p>
          {hasFilters && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-burgundy text-white text-xs font-semibold shadow-xs"
            >
              <RotateCcw size={13} />
              <span>Reset Filters</span>
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {filteredReports.map((report) => {
            const sStyle = statusStyles[report.status] || statusStyles.OPEN;
            const TargetIcon = targetIcons[report.targetType] || AlertCircle;
            const isOpen = report.status === 'OPEN';

            // Direct link to target
            const targetHref =
              report.targetType === 'ACCOMMODATION'
                ? `/accommodations/${report.targetId}`
                : report.targetType === 'USER_PROFILE'
                ? `/users/${report.targetId}`
                : null;

            return (
              <div
                key={report.id}
                className="bg-white border border-stone-200 rounded-3xl p-6 shadow-xs hover:shadow-md transition-shadow"
              >
                <div className="flex flex-col lg:flex-row items-start justify-between gap-6">
                  {/* Left: Content Details */}
                  <div className="flex-1 min-w-0 space-y-3.5">
                    {/* Header info */}
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 rounded-2xl bg-burgundy/10 text-burgundy border border-burgundy/20 flex items-center justify-center shrink-0">
                        <TargetIcon size={18} />
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap mb-1">
                          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-burgundy/10 text-burgundy border border-burgundy/20">
                            {report.targetType.replace('_', ' ')}
                          </span>

                          {report.targetSubtitle && (
                            <span className="text-xs text-stone-500 font-medium truncate">
                              {report.targetSubtitle}
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="text-base font-display font-bold text-charcoal">
                            {report.targetTitle}
                          </h3>

                          {targetHref && (
                            <Link
                              href={targetHref}
                              target="_blank"
                              className="text-stone-400 hover:text-burgundy inline-flex items-center gap-1 text-xs font-semibold transition-colors"
                              title="Open in new tab"
                            >
                              <ExternalLink size={13} />
                              <span>View Item</span>
                            </Link>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Author & Review Rating */}
                    {(report.targetAuthor || report.targetRating != null) && (
                      <div className="flex items-center gap-3 text-xs text-stone-600 pl-1">
                        {report.targetAuthor && (
                          <span className="font-medium">
                            <strong className="text-stone-400 font-normal">
                              {report.targetType === 'USER_PROFILE' ? 'Account:' : 'Author:'}{' '}
                            </strong>
                            {report.targetAuthor}
                          </span>
                        )}

                        {report.targetRating != null && (
                          <div className="flex items-center gap-1.5">
                            <div className="flex items-center">
                              {[1, 2, 3, 4, 5].map((s) => (
                                <Star
                                  key={s}
                                  size={12}
                                  className={
                                    s <= (report.targetRating || 0)
                                      ? 'fill-[#E8A838] text-[#E8A838]'
                                      : 'text-stone-200'
                                  }
                                />
                              ))}
                            </div>
                            <span className="font-bold text-charcoal">
                              ({report.targetRating}/5)
                            </span>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Reported Content Box */}
                    {report.targetContent && (
                      <div className="p-4 rounded-2xl bg-[#FAF8F5] border border-stone-200/80">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-stone-400 block mb-1">
                          {report.targetType === 'REVIEW'
                            ? 'Reported Review Text'
                            : report.targetType === 'USER_PROFILE'
                            ? 'Account Details / Bio'
                            : 'Listing Description Snippet'}
                        </span>
                        <p className="text-xs text-stone-700 italic leading-relaxed whitespace-pre-line">
                          {report.targetType === 'USER_PROFILE'
                            ? report.targetContent
                            : `“${report.targetContent}”`}
                        </p>
                      </div>
                    )}

                    {/* Reason given by reporter */}
                    <div className="p-3.5 rounded-2xl bg-rose-50/80 border border-rose-200/80">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-rose-800 block mb-1 flex items-center gap-1.5">
                        <AlertCircle size={12} />
                        Reason for Report
                      </span>
                      <p className="text-xs font-semibold text-rose-950 leading-relaxed">
                        {report.reason}
                      </p>
                    </div>

                    {/* Reporter info footer */}
                    <div className="flex items-center gap-2 text-xs text-stone-400 pt-1">
                      <User size={13} className="text-stone-400" />
                      <span>
                        Flagged by{' '}
                        <strong className="text-charcoal font-semibold">
                          {report.reporterFirstName} {report.reporterLastName}
                        </strong>{' '}
                        ({report.reporterEmail})
                      </span>
                      <span>•</span>
                      <span>{fmtDate(report.creationDate)}</span>
                    </div>
                  </div>

                  {/* Right: Status Pill & Moderation Actions */}
                  <div className="flex lg:flex-col items-end justify-between w-full lg:w-auto shrink-0 gap-3 border-t lg:border-t-0 pt-4 lg:pt-0 border-stone-100">
                    {/* Status Pill */}
                    <span
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border ${sStyle.bg} ${sStyle.text} ${sStyle.border}`}
                    >
                      <span className={`w-1.5 h-1.5 rounded-full ${sStyle.dot}`} />
                      <span>{sStyle.label}</span>
                    </span>

                    {/* Moderation Controls (only for OPEN reports) */}
                    {isOpen && (
                      <div className="flex flex-col gap-2 w-full sm:w-auto min-w-[150px]">
                        {/* Resolve */}
                        <button
                          type="button"
                          onClick={() =>
                            setDialog({
                              title: 'Mark Report as Resolved?',
                              description:
                                'This will mark the issue as investigated and resolved without taking further platform enforcement.',
                              confirmLabel: 'Mark Resolved',
                              onConfirm: () => resolveMutation.mutate(report.id),
                            })
                          }
                          className="flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100 transition-colors cursor-pointer"
                        >
                          <CheckCircle2 size={13} />
                          <span>Mark Resolved</span>
                        </button>

                        {/* Dismiss */}
                        <button
                          type="button"
                          onClick={() =>
                            setDialog({
                              title: 'Dismiss Community Report?',
                              description:
                                'This will dismiss the report as not violating platform policies.',
                              confirmLabel: 'Dismiss Report',
                              onConfirm: () => dismissMutation.mutate(report.id),
                            })
                          }
                          className="flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-stone-100 text-stone-700 border border-stone-200 hover:bg-stone-200 transition-colors cursor-pointer"
                        >
                          <XCircle size={13} />
                          <span>Dismiss</span>
                        </button>

                        {/* Targeted Enforcement Actions */}
                        {report.targetType === 'ACCOMMODATION' && (
                          <button
                            type="button"
                            onClick={() =>
                              setArchiveTarget({
                                id: report.targetId,
                                title: report.targetTitle,
                                defaultReason: report.reason,
                              })
                            }
                            className="flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100 transition-colors cursor-pointer"
                          >
                            <Archive size={13} />
                            <span>Archive Listing</span>
                          </button>
                        )}

                        {report.targetType === 'REVIEW' && (
                          <button
                            type="button"
                            onClick={() =>
                              setDialog({
                                title: 'Delete Reported Review?',
                                description:
                                  'The review and score will be permanently deleted from the accommodation record.',
                                confirmLabel: 'Delete Review',
                                destructive: true,
                                onConfirm: () => deleteReviewMutation.mutate(report.targetId),
                              })
                            }
                            className="flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100 transition-colors cursor-pointer"
                          >
                            <Trash2 size={13} />
                            <span>Delete Review</span>
                          </button>
                        )}

                        {report.targetType === 'USER_PROFILE' && (
                          <button
                            type="button"
                            onClick={() =>
                              setDialog({
                                title: `Suspend Account for "${report.targetTitle}"?`,
                                description:
                                  'The user will be immediately logged out and blocked from logging into Stayz until reactivated.',
                                confirmLabel: 'Suspend Account',
                                destructive: true,
                                onConfirm: () => suspendUserMutation.mutate(report.targetId),
                              })
                            }
                            className="flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100 transition-colors cursor-pointer"
                          >
                            <UserX size={13} />
                            <span>Suspend User</span>
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ── Archive Accommodation Modal ───────────────────────────── */}
      <ArchiveListingModal
        open={!!archiveTarget}
        target={archiveTarget}
        isPending={suspendAccMutation.isPending}
        onConfirm={(reason) => {
          if (archiveTarget) {
            suspendAccMutation.mutate({ id: archiveTarget.id, reason });
          }
        }}
        onCancel={() => setArchiveTarget(null)}
      />

      {/* ── Confirmation Modal ────────────────────────────────────── */}
      <ConfirmDialog
        open={!!dialog}
        title={dialog?.title || ''}
        description={dialog?.description || ''}
        confirmLabel={dialog?.confirmLabel || ''}
        destructive={dialog?.destructive}
        onConfirm={dialog?.onConfirm || (() => {})}
        onCancel={() => setDialog(null)}
      />
    </div>
  );
}
