'use client';

import { useState, useMemo } from 'react';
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
  Phone,
  Mail,
  Calendar,
  X,
  Loader2,
  Users,
} from 'lucide-react';
import { adminApi } from '@/lib/api';
import { HostApplication, HostApplicationStatus } from '@/types';

const STATUS_TABS: { label: string; value: '' | HostApplicationStatus }[] = [
  { label: 'All', value: '' },
  { label: 'Pending', value: 'PENDING' },
  { label: 'Approved', value: 'APPROVED' },
  { label: 'Declined', value: 'REJECTED' },
];

const statusStyles: Record<
  HostApplicationStatus,
  { bg: string; text: string; border: string; dot: string; label: string }
> = {
  PENDING: {
    bg: 'bg-[#FDF8EE]',
    text: 'text-[#9A6310]',
    border: 'border-[#E8A838]/40',
    dot: 'bg-[#E8A838]',
    label: 'Pending Review',
  },
  APPROVED: {
    bg: 'bg-[#FBF5F0]',
    text: 'text-[#6E1E2A]',
    border: 'border-[#6E1E2A]/25',
    dot: 'bg-[#6E1E2A]',
    label: 'Approved',
  },
  REJECTED: {
    bg: 'bg-stone-100',
    text: 'text-stone-700',
    border: 'border-stone-200',
    dot: 'bg-stone-500',
    label: 'Declined',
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
  const [statusFilter, setStatusFilter] = useState<'' | HostApplicationStatus>('');
  const [search, setSearch] = useState('');

  // Modals state
  const [previewDocUrl, setPreviewDocUrl] = useState<{ url: string; title: string } | null>(null);
  const [approveTarget, setApproveTarget] = useState<HostApplication | null>(null);
  const [rejectTarget, setRejectTarget] = useState<HostApplication | null>(null);
  const [rejectionPreset, setRejectionPreset] = useState(PRESET_REJECTION_CAUSES[0]);
  const [customRejectionCause, setCustomRejectionCause] = useState('');

  // Fetch all applications so tab/stat counts stay accurate across filters
  const { data: applications = [], isLoading } = useQuery<HostApplication[]>({
    queryKey: ['admin', 'host-applications'],
    queryFn: () => adminApi.getHostApplications(),
  });

  const counts = useMemo(() => {
    const pending = applications.filter((a) => a.status === 'PENDING').length;
    const approved = applications.filter((a) => a.status === 'APPROVED').length;
    const rejected = applications.filter((a) => a.status === 'REJECTED').length;
    return {
      total: applications.length,
      pending,
      approved,
      rejected,
    };
  }, [applications]);

  // Client-side filtering
  const filteredApps = useMemo(() => {
    return applications.filter((app) => {
      if (statusFilter && app.status !== statusFilter) {
        return false;
      }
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
  }, [applications, statusFilter, search]);

  // Mutations
  const approveMutation = useMutation({
    mutationFn: (id: number) => adminApi.approveHostApplication(id),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['admin'] });
      toast.success(`${data.userFirstName} ${data.userLastName} is now an approved Host.`);
      setApproveTarget(null);
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || 'Failed to approve host application');
    },
  });

  const rejectMutation = useMutation({
    mutationFn: ({ id, reason }: { id: number; reason: string }) =>
      adminApi.rejectHostApplication(id, reason),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin'] });
      toast.success('Application declined. The user has been notified.');
      setRejectTarget(null);
      setCustomRejectionCause('');
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || 'Failed to decline host application');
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
      toast.error('Please specify a reason for declining');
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
        })
      : '—';

  const getTabCount = (val: '' | HostApplicationStatus) => {
    if (val === '') return counts.total;
    if (val === 'PENDING') return counts.pending;
    if (val === 'APPROVED') return counts.approved;
    return counts.rejected;
  };

  return (
    <div className="p-6 sm:p-8 space-y-6 max-w-[1320px]">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl sm:text-3xl font-display font-black tracking-tight text-[#1E1E1E]">
              Host Applications
            </h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#6E1E2A]/10 text-[#6E1E2A] border border-[#6E1E2A]/20">
              {counts.total} Total
            </span>
          </div>
          <p className="text-xs sm:text-sm text-stone-500 mt-1">
            Review identity documents and approve or decline prospective Stayz hosts.
          </p>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <button
          type="button"
          onClick={() => setStatusFilter('')}
          className={`text-left bg-white border rounded-2xl p-4 transition-all cursor-pointer ${
            statusFilter === ''
              ? 'border-[#6E1E2A]/40 ring-1 ring-[#6E1E2A]/20'
              : 'border-[#E8E4DE] hover:border-stone-300'
          }`}
        >
          <div className="flex items-center justify-between text-stone-400">
            <span className="text-[11px] font-bold uppercase tracking-wider">All Applications</span>
            <Users size={15} className="text-[#6E1E2A]" />
          </div>
          <p className="text-2xl font-display font-black text-[#1E1E1E] mt-1.5">{counts.total}</p>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter('PENDING')}
          className={`text-left bg-white border rounded-2xl p-4 transition-all cursor-pointer ${
            statusFilter === 'PENDING'
              ? 'border-[#E8A838] ring-1 ring-[#E8A838]/30'
              : 'border-[#E8E4DE] hover:border-stone-300'
          }`}
        >
          <div className="flex items-center justify-between text-stone-400">
            <span className="text-[11px] font-bold uppercase tracking-wider">Pending Review</span>
            <Clock size={15} className="text-[#E8A838]" />
          </div>
          <p className="text-2xl font-display font-black text-[#1E1E1E] mt-1.5">{counts.pending}</p>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter('APPROVED')}
          className={`text-left bg-white border rounded-2xl p-4 transition-all cursor-pointer ${
            statusFilter === 'APPROVED'
              ? 'border-[#6E1E2A]/40 ring-1 ring-[#6E1E2A]/20'
              : 'border-[#E8E4DE] hover:border-stone-300'
          }`}
        >
          <div className="flex items-center justify-between text-stone-400">
            <span className="text-[11px] font-bold uppercase tracking-wider">Approved</span>
            <CheckCircle2 size={15} className="text-[#6E1E2A]" />
          </div>
          <p className="text-2xl font-display font-black text-[#1E1E1E] mt-1.5">{counts.approved}</p>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter('REJECTED')}
          className={`text-left bg-white border rounded-2xl p-4 transition-all cursor-pointer ${
            statusFilter === 'REJECTED'
              ? 'border-stone-400 ring-1 ring-stone-300'
              : 'border-[#E8E4DE] hover:border-stone-300'
          }`}
        >
          <div className="flex items-center justify-between text-stone-400">
            <span className="text-[11px] font-bold uppercase tracking-wider">Declined</span>
            <XCircle size={15} className="text-stone-400" />
          </div>
          <p className="text-2xl font-display font-black text-[#1E1E1E] mt-1.5">{counts.rejected}</p>
        </button>
      </div>

      {/* Filter & Search Toolbar */}
      <div className="bg-white border border-[#E8E4DE] rounded-2xl p-3 sm:p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-1 bg-[#FAF8F5] p-1 rounded-xl border border-[#E8E4DE] overflow-x-auto">
          {STATUS_TABS.map((tab) => {
            const isActive = statusFilter === tab.value;
            const count = getTabCount(tab.value);
            return (
              <button
                key={tab.value || 'ALL'}
                type="button"
                onClick={() => setStatusFilter(tab.value)}
                className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold shrink-0 transition-all cursor-pointer ${
                  isActive
                    ? 'bg-[#6E1E2A] text-white shadow-2xs'
                    : 'text-stone-600 hover:text-[#1E1E1E] hover:bg-white/70'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${
                    isActive ? 'bg-white/20 text-white' : 'bg-stone-200/70 text-stone-600'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="relative w-full md:w-80">
          <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400" />
          <input
            type="text"
            placeholder="Search name, email, phone, ID type..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full h-9 pl-9 pr-8 rounded-xl border border-[#E0DBD4] bg-white text-xs text-[#1E1E1E] placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-[#6E1E2A]/20 focus:border-[#6E1E2A] transition"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600 p-0.5 cursor-pointer"
            >
              <X size={13} />
            </button>
          )}
        </div>
      </div>

      {/* Applications List */}
      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-32 rounded-2xl bg-stone-200/70 animate-pulse" />
          ))}
        </div>
      ) : filteredApps.length === 0 ? (
        <div className="bg-white border border-[#E8E4DE] rounded-2xl p-14 text-center">
          <div className="w-12 h-12 rounded-2xl bg-[#FAF8F5] border border-[#E8E4DE] text-stone-400 flex items-center justify-center mx-auto mb-3">
            <ShieldCheck size={24} />
          </div>
          <p className="text-sm font-bold text-[#1E1E1E] font-display">No host applications found</p>
          <p className="text-xs text-stone-400 mt-1 max-w-sm mx-auto">
            {search || statusFilter
              ? 'Try adjusting your status filter or search query.'
              : 'There are currently no host verification applications to review.'}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredApps.map((app) => {
            const sStyle = statusStyles[app.status] || statusStyles.PENDING;
            const isPending = app.status === 'PENDING';

            return (
              <div
                key={app.id}
                className="bg-white border border-[#E8E4DE] rounded-2xl p-5 hover:border-stone-300 transition-colors"
              >
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
                  {/* Left: Applicant & Document Info */}
                  <div className="flex-1 min-w-0 space-y-3">
                    <div className="flex items-start gap-3.5">
                      <div className="w-11 h-11 rounded-xl bg-[#6E1E2A]/10 text-[#6E1E2A] flex items-center justify-center font-bold text-sm shrink-0">
                        {app.userFirstName?.[0]}
                        {app.userLastName?.[0]}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="text-[15px] font-display font-bold text-[#1E1E1E]">
                            {app.userFirstName} {app.userLastName}
                          </h3>
                          <span className="text-[11px] font-mono text-stone-400">
                            #{app.id}
                          </span>
                          <span
                            className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${sStyle.bg} ${sStyle.text} ${sStyle.border}`}
                          >
                            <span className={`w-1.5 h-1.5 rounded-full ${sStyle.dot}`} />
                            {sStyle.label}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-stone-500 mt-1">
                          <span className="inline-flex items-center gap-1.5">
                            <Mail size={12} className="text-stone-400" />
                            {app.userEmail}
                          </span>
                          {app.userPhone && (
                            <span className="inline-flex items-center gap-1.5">
                              <Phone size={12} className="text-stone-400" />
                              {app.userPhone}
                            </span>
                          )}
                          <span className="inline-flex items-center gap-1.5">
                            <Calendar size={12} className="text-stone-400" />
                            Submitted {fmtDate(app.creationDate)}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Document Summary Strip */}
                    <div className="flex flex-wrap items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-[#FAF8F5] border border-[#E8E4DE]">
                      <div className="flex items-center gap-2.5 text-xs">
                        <FileText size={15} className="text-[#6E1E2A] shrink-0" />
                        <span className="font-semibold text-[#1E1E1E]">
                          {(app.documentType || 'Government ID').replace(/_/g, ' ')}
                        </span>
                        <span className="text-stone-300">·</span>
                        <span className="text-stone-500">Host terms accepted</span>
                      </div>

                      {app.identityDocumentUrl && (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              setPreviewDocUrl({
                                url: app.identityDocumentUrl,
                                title: `${app.userFirstName} ${app.userLastName} — ${(app.documentType || 'ID Document').replace(/_/g, ' ')}`,
                              })
                            }
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-white text-[#1E1E1E] border border-[#E0DBD4] hover:border-[#6E1E2A]/40 hover:text-[#6E1E2A] transition-colors cursor-pointer"
                          >
                            <Eye size={13} />
                            <span>View Document</span>
                          </button>
                          <a
                            href={app.identityDocumentUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-1.5 rounded-lg text-stone-400 hover:text-[#6E1E2A] hover:bg-white transition-colors"
                            title="Open in new tab"
                          >
                            <ExternalLink size={14} />
                          </a>
                        </div>
                      )}
                    </div>

                    {/* Decline Reason */}
                    {app.status === 'REJECTED' && app.rejectionReason && (
                      <div className="px-3.5 py-2.5 rounded-xl bg-[#FBF5F0] border border-[#6E1E2A]/20 text-xs text-stone-700">
                        <span className="font-bold text-[#6E1E2A]">Decline reason: </span>
                        <span>{app.rejectionReason}</span>
                      </div>
                    )}
                  </div>

                  {/* Right: Actions */}
                  {isPending && (
                    <div className="flex sm:flex-row lg:flex-col items-stretch gap-2 shrink-0 lg:w-40 pt-3 lg:pt-0 border-t lg:border-t-0 border-stone-100">
                      <button
                        type="button"
                        onClick={() => setApproveTarget(app)}
                        className="flex-1 lg:flex-none inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-[#6E1E2A] text-white shadow-[2px_2px_0_#E8A838] hover:shadow-[1px_1px_0_#E8A838] hover:translate-x-[1px] hover:translate-y-[1px] transition-all cursor-pointer"
                      >
                        <CheckCircle2 size={14} />
                        <span>Approve</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setRejectTarget(app);
                          setRejectionPreset(PRESET_REJECTION_CAUSES[0]);
                          setCustomRejectionCause('');
                        }}
                        className="flex-1 lg:flex-none inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-white text-stone-700 border border-[#E0DBD4] hover:border-[#6E1E2A]/40 hover:text-[#6E1E2A] transition-colors cursor-pointer"
                      >
                        <XCircle size={14} />
                        <span>Decline</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Document Preview Modal */}
      {previewDocUrl && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 animate-in fade-in duration-200">
          <div className="absolute inset-0" onClick={() => setPreviewDocUrl(null)} />
          <div
            className="relative w-full max-w-4xl bg-white rounded-2xl shadow-2xl border border-[#E8E4DE] p-5 z-10 animate-in zoom-in-95 duration-200 max-h-[92vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-stone-200">
              <div className="flex items-center gap-2 min-w-0">
                <FileText size={17} className="text-[#6E1E2A] shrink-0" />
                <h3 className="text-sm font-bold text-[#1E1E1E] truncate">{previewDocUrl.title}</h3>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <a
                  href={previewDocUrl.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold text-stone-600 hover:text-[#1E1E1E] hover:bg-stone-100 transition-colors inline-flex items-center gap-1"
                >
                  <ExternalLink size={13} />
                  <span>Open Original</span>
                </a>
                <button
                  type="button"
                  onClick={() => setPreviewDocUrl(null)}
                  className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700 hover:bg-stone-100 transition-colors cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-auto mt-4 rounded-xl bg-[#FAF8F5] border border-[#E8E4DE] flex items-center justify-center p-3 min-h-[450px]">
              {previewDocUrl.url.toLowerCase().includes('.pdf') ? (
                <object
                  data={`${previewDocUrl.url}#toolbar=1&navpanes=0`}
                  type="application/pdf"
                  className="w-full h-[620px] rounded-lg border-none"
                >
                  <iframe
                    src={`${previewDocUrl.url}#toolbar=1&navpanes=0`}
                    className="w-full h-[620px] rounded-lg border-none"
                    title={previewDocUrl.title}
                  >
                    <div className="p-8 text-center bg-white rounded-xl">
                      <FileText size={36} className="mx-auto text-[#6E1E2A] mb-3" />
                      <p className="text-sm font-bold text-[#1E1E1E] mb-2">PDF Document Ready</p>
                      <a
                        href={previewDocUrl.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#6E1E2A] text-white text-xs font-semibold rounded-lg"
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
                  className="max-h-[600px] w-auto object-contain rounded-lg"
                />
              )}
            </div>
          </div>
        </div>
      )}

      {/* Approve Confirmation Modal */}
      {approveTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 animate-in fade-in duration-200">
          <div className="absolute inset-0" onClick={() => setApproveTarget(null)} />
          <div
            className="relative w-full max-w-md bg-white rounded-2xl shadow-2xl border border-[#E8E4DE] p-6 z-10 animate-in zoom-in-95 duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-3.5 mb-5">
              <div className="w-10 h-10 rounded-xl bg-[#6E1E2A]/10 text-[#6E1E2A] flex items-center justify-center shrink-0">
                <ShieldCheck size={20} />
              </div>
              <div>
                <h3 className="text-base font-display font-bold text-[#1E1E1E]">
                  Approve Host Application?
                </h3>
                <p className="text-xs text-stone-600 mt-1 leading-relaxed">
                  Approve{' '}
                  <strong>
                    {approveTarget.userFirstName} {approveTarget.userLastName}
                  </strong>{' '}
                  as a Stayz host? Their role will immediately update to <strong>HOST</strong> and
                  they will be notified.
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
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl text-xs font-bold text-white bg-[#6E1E2A] hover:bg-[#5a1822] shadow-[2px_2px_0_#E8A838] transition-all cursor-pointer"
              >
                {approveMutation.isPending ? (
                  <>
                    <Loader2 size={13} className="animate-spin" />
                    <span>Approving...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 size={13} />
                    <span>Confirm Approval</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Decline Modal with Reason */}
      {rejectTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 animate-in fade-in duration-200">
          <div className="absolute inset-0" onClick={() => setRejectTarget(null)} />
          <div
            className="relative w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-[#E8E4DE] p-6 z-10 animate-in zoom-in-95 duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 mb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#FBF5F0] border border-[#6E1E2A]/20 text-[#6E1E2A] flex items-center justify-center shrink-0">
                  <XCircle size={20} />
                </div>
                <div>
                  <h3 className="text-base font-display font-bold text-[#1E1E1E]">
                    Decline Host Application
                  </h3>
                  <p className="text-xs text-stone-500 mt-0.5">
                    {rejectTarget.userFirstName} {rejectTarget.userLastName} ({rejectTarget.userEmail})
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setRejectTarget(null)}
                className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700 hover:bg-stone-100 transition-colors cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <p className="text-xs text-stone-600 mb-4 leading-relaxed">
              Choose a reason below so the applicant knows what to fix before re-submitting.
            </p>

            {/* Presets */}
            <div className="space-y-3 mb-4">
              <label className="block text-[11px] font-bold uppercase tracking-wider text-stone-600">
                Reason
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
                          ? 'bg-[#FBF5F0] border-[#6E1E2A] text-[#1E1E1E] font-semibold'
                          : 'bg-white border-[#E0DBD4] text-stone-700 hover:bg-[#FAF8F5]'
                      }`}
                    >
                      <span>{preset}</span>
                      {isSelected && <span className="w-2 h-2 rounded-full bg-[#6E1E2A] shrink-0" />}
                    </button>
                  );
                })}
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-stone-600 mb-1.5">
                  Additional Details (Optional)
                </label>
                <textarea
                  rows={3}
                  value={customRejectionCause}
                  onChange={(e) => setCustomRejectionCause(e.target.value)}
                  placeholder="Provide specific guidance to help the user re-submit..."
                  className="w-full p-3 rounded-xl border border-[#E0DBD4] text-xs text-[#1E1E1E] placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-[#6E1E2A]/20 focus:border-[#6E1E2A] resize-none"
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
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl text-xs font-bold text-white bg-[#6E1E2A] hover:bg-[#5a1822] transition-all cursor-pointer"
              >
                {rejectMutation.isPending ? (
                  <>
                    <Loader2 size={13} className="animate-spin" />
                    <span>Declining...</span>
                  </>
                ) : (
                  <>
                    <XCircle size={13} />
                    <span>Confirm Decline</span>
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
