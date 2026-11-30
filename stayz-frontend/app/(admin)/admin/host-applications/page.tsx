'use client';

import { useState, useMemo } from 'react';
import Link from 'next/link';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  ShieldCheck,
  CheckCircle2,
  XCircle,
  Clock,
  Search,
  ExternalLink,
  Eye,
  FileText,
  User,
  Phone,
  Mail,
  Calendar,
  AlertTriangle,
  X,
  RotateCcw,
  Loader2,
} from 'lucide-react';
import { adminApi } from '@/lib/api';
import { HostApplication, HostApplicationStatus } from '@/types';

const STATUS_TABS = [
  { label: 'All Demands', value: '' },
  { label: 'Pending Review', value: 'PENDING' },
  { label: 'Validated', value: 'APPROVED' },
  { label: 'Refused', value: 'REJECTED' },
];

const statusStyles: Record<
  HostApplicationStatus,
  { bg: string; text: string; border: string; dot: string; label: string }
> = {
  PENDING: {
    bg: 'bg-amber-50',
    text: 'text-amber-800',
    border: 'border-amber-200',
    dot: 'bg-amber-500',
    label: 'Pending Review',
  },
  APPROVED: {
    bg: 'bg-emerald-50',
    text: 'text-emerald-800',
    border: 'border-emerald-200',
    dot: 'bg-emerald-500',
    label: 'Validated',
  },
  REJECTED: {
    bg: 'bg-rose-50',
    text: 'text-rose-800',
    border: 'border-rose-200',
    dot: 'bg-rose-500',
    label: 'Refused',
  },
};

const PRESET_REJECTION_CAUSES = [
  'Identity document is blurry, cut off, or illegible',
  'Identity document has expired',
  'Name on identity document does not match account name',
  'Document type submitted is not a valid government ID',
  'Suspected non-authentic or altered document',
  'Other (specify custom reason below)',
];

export default function AdminHostApplicationsPage() {
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');

  // Modals state
  const [previewDocUrl, setPreviewDocUrl] = useState<{ url: string; title: string } | null>(null);
  const [approveTarget, setApproveTarget] = useState<HostApplication | null>(null);
  const [rejectTarget, setRejectTarget] = useState<HostApplication | null>(null);
  const [rejectionPreset, setRejectionPreset] = useState(PRESET_REJECTION_CAUSES[0]);
  const [customRejectionCause, setCustomRejectionCause] = useState('');

  // Fetch applications
  const { data: applications = [], isLoading } = useQuery<HostApplication[]>({
    queryKey: ['admin', 'host-applications', statusFilter],
    queryFn: () => adminApi.getHostApplications(statusFilter || undefined),
  });

  // Client-side filtering
  const filteredApps = useMemo(() => {
    return applications.filter((app) => {
      if (search.trim()) {
        const q = search.toLowerCase();
        const matchesName = `${app.userFirstName} ${app.userLastName}`.toLowerCase().includes(q);
        const matchesEmail = app.userEmail?.toLowerCase().includes(q);
        const matchesPhone = app.userPhone?.toLowerCase().includes(q);
        const matchesDocType = app.documentType?.toLowerCase().includes(q);
        if (!matchesName && !matchesEmail && !matchesPhone && !matchesDocType) {
          return false;
        }
      }
      return true;
    });
  }, [applications, search]);

  const pendingCount = useMemo(() => {
    return applications.filter((a) => a.status === 'PENDING').length;
  }, [applications]);

  // Mutations
  const approveMutation = useMutation({
    mutationFn: (id: number) => adminApi.approveHostApplication(id),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['admin'] });
      toast.success(`Validated! ${data.userFirstName} ${data.userLastName} is now an active Host.`);
      setApproveTarget(null);
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || 'Failed to validate host application');
    },
  });

  const rejectMutation = useMutation({
    mutationFn: ({ id, reason }: { id: number; reason: string }) =>
      adminApi.rejectHostApplication(id, reason),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin'] });
      toast.success('Demand refused. The user has been notified with the specified cause.');
      setRejectTarget(null);
      setCustomRejectionCause('');
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || 'Failed to refuse host application');
    },
  });

  const handleConfirmReject = () => {
    if (!rejectTarget) return;
    const finalReason =
      rejectionPreset === 'Other (specify custom reason below)'
        ? customRejectionCause.trim()
        : customRejectionCause.trim()
        ? `${rejectionPreset}: ${customRejectionCause.trim()}`
        : rejectionPreset;

    if (!finalReason) {
      toast.error('Please specify a cause for refusal');
      return;
    }

    rejectMutation.mutate({ id: rejectTarget.id, reason: finalReason });
  };

  const fmtDate = (d?: string) =>
    d
      ? new Date(d).toLocaleDateString('en-US', {
          year: 'numeric',
          month: 'short',
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        })
      : '—';

  return (
    <div className="p-6 sm:p-8 space-y-6 max-w-[1300px]">
      {/* ── Page Header ─────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-display font-black tracking-tight text-charcoal flex items-center gap-2.5">
            <ShieldCheck className="text-burgundy" size={28} />
            <span>Host Demands & Verification</span>
          </h1>
          <p className="text-xs sm:text-sm text-stone-500 mt-1">
            Review demands to become a host, inspect identity verification documents, and validate or refuse host privileges.
          </p>
        </div>
      </div>

      {/* ── Filter Toolbar ───────────────────────────────────────── */}
      <div className="bg-white border border-stone-200 rounded-2xl p-4 shadow-xs space-y-3.5">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
          {STATUS_TABS.map((tab) => {
            const isActive = statusFilter === tab.value;
            const showBadge = tab.value === 'PENDING' && pendingCount > 0;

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
                      isActive ? 'bg-[#E8A838] text-charcoal' : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {pendingCount}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-stone-100">
          <div className="relative flex-1 min-w-[240px] max-w-md">
            <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400" />
            <input
              type="text"
              placeholder="Search by applicant name, email, phone..."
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

          <span className="text-xs font-semibold text-stone-400">
            {filteredApps.length} demand{filteredApps.length !== 1 ? 's' : ''} listed
          </span>
        </div>
      </div>

      {/* ── Applications List ────────────────────────────────────── */}
      {isLoading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-44 rounded-3xl bg-stone-200 animate-pulse" />
          ))}
        </div>
      ) : filteredApps.length === 0 ? (
        <div className="bg-white border border-stone-200 rounded-3xl p-16 text-center shadow-xs">
          <div className="w-14 h-14 rounded-2xl bg-stone-100 text-stone-400 flex items-center justify-center mx-auto mb-3">
            <ShieldCheck size={28} />
          </div>
          <p className="text-base font-bold text-charcoal font-display">No host demands found</p>
          <p className="text-xs text-stone-400 mt-1 max-w-sm mx-auto">
            {statusFilter
              ? 'No host demands match the selected status filter.'
              : 'There are currently no prospective host demands submitted for review.'}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredApps.map((app) => {
            const sStyle = statusStyles[app.status] || statusStyles.PENDING;
            const isPending = app.status === 'PENDING';

            return (
              <div
                key={app.id}
                className="bg-white border border-stone-200 rounded-3xl p-6 shadow-xs hover:shadow-md transition-shadow"
              >
                <div className="flex flex-col lg:flex-row items-start justify-between gap-6">
                  {/* Left: Applicant details */}
                  <div className="flex-1 min-w-0 space-y-4">
                    {/* Header info */}
                    <div className="flex items-start gap-3.5">
                      <div className="w-12 h-12 rounded-2xl bg-burgundy/10 text-burgundy flex items-center justify-center font-bold text-base shrink-0">
                        {app.userFirstName?.[0]}
                        {app.userLastName?.[0]}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap mb-1">
                          <h3 className="text-base font-display font-bold text-charcoal">
                            {app.userFirstName} {app.userLastName}
                          </h3>
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-stone-100 text-stone-600 border border-stone-200">
                            Demand #{app.id}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-stone-500">
                          <span className="flex items-center gap-1">
                            <Mail size={13} className="text-stone-400" />
                            {app.userEmail}
                          </span>
                          {app.userPhone && (
                            <span className="flex items-center gap-1">
                              <Phone size={13} className="text-stone-400" />
                              {app.userPhone}
                            </span>
                          )}
                          <span className="flex items-center gap-1">
                            <Calendar size={13} className="text-stone-400" />
                            Submitted: {fmtDate(app.creationDate)}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Attached Document Card */}
                    <div className="p-4 rounded-2xl bg-[#FAF8F5] border border-stone-200/90 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-xl bg-white shadow-2xs border border-stone-200 flex items-center justify-center text-stone-600 shrink-0">
                          <FileText size={20} className="text-burgundy" />
                        </div>
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-xs font-bold text-charcoal">
                              Identity Verification Document
                            </span>
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-stone-200 text-stone-700">
                              {app.documentType || 'Government ID'}
                            </span>
                          </div>
                          <p className="text-[11px] text-stone-500 mt-0.5">
                            Terms & Conditions accepted:{' '}
                            <strong className="text-emerald-700 font-semibold">Yes</strong>
                          </p>
                        </div>
                      </div>

                      {app.identityDocumentUrl && (
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() =>
                              setPreviewDocUrl({
                                url: app.identityDocumentUrl,
                                title: `${app.userFirstName} ${app.userLastName} - ${app.documentType || 'ID Document'}`,
                              })
                            }
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-white text-stone-700 border border-stone-200 hover:bg-stone-50 hover:text-burgundy transition-colors cursor-pointer shadow-2xs"
                          >
                            <Eye size={13} />
                            <span>Preview Document</span>
                          </button>
                          <a
                            href={app.identityDocumentUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-2 rounded-xl text-stone-400 hover:text-burgundy hover:bg-stone-100 transition-colors"
                            title="Open in new tab"
                          >
                            <ExternalLink size={14} />
                          </a>
                        </div>
                      )}
                    </div>

                    {/* Rejection notice if refused */}
                    {app.status === 'REJECTED' && app.rejectionReason && (
                      <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-xs text-rose-950">
                        <span className="font-bold text-rose-900 block mb-1">
                          Cause for Refusal:
                        </span>
                        <p className="text-rose-900 font-medium leading-relaxed">
                          {app.rejectionReason}
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Right: Status Pill & Actions */}
                  <div className="flex lg:flex-col items-end justify-between w-full lg:w-auto shrink-0 gap-3 border-t lg:border-t-0 pt-4 lg:pt-0 border-stone-100">
                    <span
                      className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold border ${sStyle.bg} ${sStyle.text} ${sStyle.border}`}
                    >
                      <span className={`w-1.5 h-1.5 rounded-full ${sStyle.dot}`} />
                      <span>{sStyle.label}</span>
                    </span>

                    {/* Action buttons (only for PENDING) */}
                    {isPending && (
                      <div className="flex flex-col gap-2 w-full sm:w-auto min-w-[150px]">
                        {/* Validate / Approve */}
                        <button
                          type="button"
                          onClick={() => setApproveTarget(app)}
                          className="flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold bg-emerald-600 text-white hover:bg-emerald-700 shadow-xs shadow-emerald-200 transition-all cursor-pointer"
                        >
                          <CheckCircle2 size={14} />
                          <span>Validate & Approve</span>
                        </button>

                        {/* Refuse / Reject */}
                        <button
                          type="button"
                          onClick={() => {
                            setRejectTarget(app);
                            setRejectionPreset(PRESET_REJECTION_CAUSES[0]);
                            setCustomRejectionCause('');
                          }}
                          className="flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100 transition-colors cursor-pointer"
                        >
                          <XCircle size={14} />
                          <span>Refuse Demand</span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ── Document Preview Modal ─────────────────────────────────── */}
      {previewDocUrl && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="absolute inset-0" onClick={() => setPreviewDocUrl(null)} />
          <div
            className="relative w-full max-w-4xl bg-white rounded-3xl shadow-2xl border border-stone-200 p-6 z-10 animate-in zoom-in-95 duration-200 max-h-[92vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-stone-200">
              <div className="flex items-center gap-2">
                <FileText size={18} className="text-burgundy" />
                <h3 className="text-sm font-bold text-charcoal">{previewDocUrl.title}</h3>
              </div>
              <div className="flex items-center gap-2">
                <a
                  href={previewDocUrl.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1.5 rounded-xl text-xs font-semibold text-stone-600 hover:text-charcoal hover:bg-stone-100 transition-colors inline-flex items-center gap-1"
                >
                  <ExternalLink size={13} />
                  <span>Open Full Screen</span>
                </a>
                <button
                  type="button"
                  onClick={() => setPreviewDocUrl(null)}
                  className="p-1.5 rounded-xl text-stone-400 hover:text-stone-600 hover:bg-stone-100 transition-colors"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-auto mt-4 rounded-2xl bg-stone-100 flex items-center justify-center p-2 min-h-[450px]">
              {previewDocUrl.url.toLowerCase().includes('.pdf') ? (
                <object
                  data={`${previewDocUrl.url}#toolbar=1&navpanes=0`}
                  type="application/pdf"
                  className="w-full h-[620px] rounded-xl border-none shadow-xs"
                >
                  <iframe
                    src={`${previewDocUrl.url}#toolbar=1&navpanes=0`}
                    className="w-full h-[620px] rounded-xl border-none"
                    title={previewDocUrl.title}
                  >
                    <div className="p-8 text-center bg-white rounded-2xl shadow-xs">
                      <FileText size={40} className="mx-auto text-burgundy mb-3" />
                      <p className="text-sm font-bold text-charcoal mb-2">PDF Document Ready</p>
                      <a
                        href={previewDocUrl.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-4 py-2 bg-burgundy text-white text-xs font-semibold rounded-xl"
                      >
                        <ExternalLink size={13} />
                        <span>Open PDF in new tab</span>
                      </a>
                    </div>
                  </iframe>
                </object>
              ) : (
                <img
                  src={previewDocUrl.url}
                  alt={previewDocUrl.title}
                  className="max-h-[600px] w-auto object-contain rounded-xl shadow-xs"
                />
              )}
            </div>
          </div>
        </div>
      )}

      {/* ── Approve Confirmation Modal ─────────────────────────────── */}
      {approveTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="absolute inset-0" onClick={() => setApproveTarget(null)} />
          <div
            className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl border border-stone-200 p-6 z-10 animate-in zoom-in-95 duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-3.5 mb-4">
              <div className="w-11 h-11 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                <CheckCircle2 size={24} />
              </div>
              <div>
                <h3 className="text-base font-display font-bold text-charcoal">
                  Validate Host Demand?
                </h3>
                <p className="text-xs text-stone-600 mt-1 leading-relaxed">
                  Are you sure you want to approve{' '}
                  <strong>
                    {approveTarget.userFirstName} {approveTarget.userLastName}
                  </strong>{' '}
                  as a Stayz host? Their user role will immediately become <strong>HOST</strong>, and
                  they will receive an official validation notification.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-stone-100">
              <button
                type="button"
                disabled={approveMutation.isPending}
                onClick={() => setApproveTarget(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-stone-600 hover:bg-stone-100 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={approveMutation.isPending}
                onClick={() => approveMutation.mutate(approveTarget.id)}
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 shadow-xs shadow-emerald-200 transition-all cursor-pointer"
              >
                {approveMutation.isPending ? (
                  <>
                    <Loader2 size={13} className="animate-spin" />
                    <span>Validating...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 size={13} />
                    <span>Confirm & Validate</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Refusal Modal with Reason ──────────────────────────────── */}
      {rejectTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="absolute inset-0" onClick={() => setRejectTarget(null)} />
          <div
            className="relative w-full max-w-lg bg-white rounded-3xl shadow-2xl border border-stone-200 p-6 z-10 animate-in zoom-in-95 duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 mb-4">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-rose-100 text-rose-700 flex items-center justify-center shrink-0">
                  <XCircle size={22} />
                </div>
                <div>
                  <h3 className="text-base font-display font-bold text-charcoal">
                    Refuse Host Demand
                  </h3>
                  <p className="text-xs text-stone-500 mt-0.5">
                    Applicant: {rejectTarget.userFirstName} {rejectTarget.userLastName} ({rejectTarget.userEmail})
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setRejectTarget(null)}
                className="p-1.5 rounded-xl text-stone-400 hover:text-stone-600 hover:bg-stone-100 transition-colors"
              >
                <X size={18} />
              </button>
            </div>

            <p className="text-xs text-stone-600 mb-4 leading-relaxed">
              Select or specify the cause for refusal. The applicant will remain a guest and receive
              a notification detailing why their demand was refused.
            </p>

            {/* Presets */}
            <div className="space-y-3 mb-4">
              <label className="block text-xs font-bold text-charcoal">
                Select Cause for Refusal:
              </label>
              <div className="grid grid-cols-1 gap-1.5 max-h-40 overflow-y-auto pr-1">
                {PRESET_REJECTION_CAUSES.map((preset) => {
                  const isSelected = rejectionPreset === preset;
                  return (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setRejectionPreset(preset)}
                      className={`w-full text-left px-3.5 py-2 rounded-xl text-xs font-medium border transition-all cursor-pointer flex items-center justify-between ${
                        isSelected
                          ? 'bg-rose-50 border-rose-300 text-rose-900 font-semibold'
                          : 'bg-white border-stone-200 text-stone-700 hover:bg-stone-50'
                      }`}
                    >
                      <span>{preset}</span>
                      {isSelected && <span className="w-2 h-2 rounded-full bg-rose-600 shrink-0" />}
                    </button>
                  );
                })}
              </div>

              <div>
                <label className="block text-xs font-bold text-charcoal mb-1.5">
                  Additional Details / Custom Message for User:
                </label>
                <textarea
                  rows={3}
                  value={customRejectionCause}
                  onChange={(e) => setCustomRejectionCause(e.target.value)}
                  placeholder="Provide precise details to help the user understand what went wrong..."
                  className="w-full p-3 rounded-xl border border-stone-200 text-xs text-charcoal placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-rose-500/30 focus:border-rose-500 resize-none"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-stone-100">
              <button
                type="button"
                disabled={rejectMutation.isPending}
                onClick={() => setRejectTarget(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-stone-600 hover:bg-stone-100 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={rejectMutation.isPending}
                onClick={handleConfirmReject}
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 shadow-xs shadow-rose-200 transition-all cursor-pointer"
              >
                {rejectMutation.isPending ? (
                  <>
                    <Loader2 size={13} className="animate-spin" />
                    <span>Refusing...</span>
                  </>
                ) : (
                  <>
                    <XCircle size={13} />
                    <span>Confirm Refusal</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
