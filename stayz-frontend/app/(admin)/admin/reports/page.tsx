'use client';

import { useState } from 'react';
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
} from 'lucide-react';
import { adminApi, type AdminReport } from '@/lib/api';

// ── Status tabs ──────────────────────────────────────────────────────────
const tabs = [
  { label: 'All', value: '' },
  { label: 'Open', value: 'OPEN' },
  { label: 'Resolved', value: 'RESOLVED' },
  { label: 'Dismissed', value: 'DISMISSED' },
];

const statusStyles: Record<string, { bg: string; text: string; icon: React.ElementType }> = {
  OPEN:      { bg: 'bg-amber-50',   text: 'text-amber-700',   icon: Clock },
  RESOLVED:  { bg: 'bg-emerald-50', text: 'text-emerald-700', icon: CheckCircle2 },
  DISMISSED: { bg: 'bg-gray-100',   text: 'text-gray-500',    icon: XCircle },
};

const targetIcons: Record<string, React.ElementType> = {
  ACCOMMODATION: Home,
  REVIEW: MessageSquare,
  USER_PROFILE: User,
};

// ── Page ─────────────────────────────────────────────────────────────────
export default function AdminReportsPage() {
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState('');

  const { data: reports, isLoading } = useQuery<AdminReport[]>({
    queryKey: ['admin', 'reports', statusFilter],
    queryFn: () => adminApi.getReports(statusFilter || undefined),
  });

  const resolveMutation = useMutation({
    mutationFn: (id: number) => adminApi.resolveReport(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin'] });
      toast.success('Report marked as resolved');
    },
    onError: () => toast.error('Failed to resolve report'),
  });

  const dismissMutation = useMutation({
    mutationFn: (id: number) => adminApi.dismissReport(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin'] });
      toast.success('Report dismissed');
    },
    onError: () => toast.error('Failed to dismiss report'),
  });

  const suspendAccMutation = useMutation({
    mutationFn: (id: number) => adminApi.suspendAccommodation(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin'] });
      toast.success('Accommodation suspended');
    },
    onError: () => toast.error('Failed to suspend accommodation'),
  });

  const suspendUserMutation = useMutation({
    mutationFn: (userId: number) => adminApi.updateUserStatus(userId, 'SUSPENDED'),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin'] });
      toast.success('User account suspended');
    },
    onError: () => toast.error('Failed to suspend user'),
  });

  const deleteReviewMutation = useMutation({
    mutationFn: (id: number) => adminApi.deleteReview(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin'] });
      toast.success('Reported review deleted successfully');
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

  return (
    <div className="p-8 max-w-[1250px]">
      {/* Header */}
      <div className="mb-6">
        <h1
          className="text-[1.8rem] font-black tracking-tight text-[#1E1E1E]"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          Reports & Moderation
        </h1>
        <p className="text-[13px] text-[#999] mt-1">
          Review community reports on accommodations, user profiles, and reviews
        </p>
      </div>

      {/* ── Tabs ────────────────────────────────────────────────── */}
      <div className="flex items-center gap-1 mb-6 bg-white border border-[#E8E4DE] rounded-lg p-1 w-fit">
        {tabs.map((tab) => (
          <button
            key={tab.value}
            onClick={() => setStatusFilter(tab.value)}
            className={`px-4 py-2 rounded-md text-[13px] font-medium transition-colors ${
              statusFilter === tab.value
                ? 'bg-[#6E1E2A] text-white shadow-xs'
                : 'text-[#777] hover:bg-[#F5F3F0]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* ── Reports List ────────────────────────────────────────── */}
      {isLoading ? (
        <div className="space-y-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-36 skeleton-shimmer rounded-xl" />
          ))}
        </div>
      ) : !reports?.length ? (
        <div className="bg-white border border-[#E8E4DE] rounded-xl p-12 text-center">
          <Flag size={40} className="text-[#ddd] mx-auto mb-3" />
          <p className="text-[14px] font-semibold text-[#999]">No reports found</p>
          <p className="text-[12px] text-[#bbb] mt-1">
            {statusFilter ? 'Try a different status filter' : 'No reports have been submitted yet'}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {reports.map((report) => {
            const sStyle = statusStyles[report.status] || statusStyles.OPEN;
            const StatusIcon = sStyle.icon;
            const TargetIcon = targetIcons[report.targetType] || AlertCircle;
            const isOpen = report.status === 'OPEN';

            return (
              <div
                key={report.id}
                className="bg-white border border-[#E8E4DE] rounded-xl p-6 shadow-sm hover:shadow-md transition-shadow"
              >
                <div className="flex flex-col lg:flex-row items-start justify-between gap-6">
                  {/* Left: Target details & Reported content */}
                  <div className="flex-1 min-w-0">
                    {/* Target Header */}
                    <div className="flex items-center gap-2 mb-2">
                      <div className="w-8 h-8 rounded-lg bg-[#6E1E2A]/10 text-[#6E1E2A] flex items-center justify-center shrink-0">
                        <TargetIcon size={16} />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-[10px] font-extrabold uppercase tracking-[0.1em] text-[#6E1E2A] bg-[#6E1E2A]/8 px-2 py-0.5 rounded">
                            {report.targetType.replace('_', ' ')}
                          </span>
                          {report.targetSubtitle && (
                            <span className="text-[12px] text-[#888] truncate">
                              {report.targetSubtitle}
                            </span>
                          )}
                        </div>
                        <h3 className="text-[15px] font-bold text-[#1E1E1E] leading-snug mt-0.5">
                          {report.targetTitle}
                        </h3>
                      </div>
                    </div>

                    {/* Author & Star score if review */}
                    {(report.targetAuthor || report.targetRating != null) && (
                      <div className="flex items-center gap-3 text-[12px] text-[#666] mb-3 ml-10 flex-wrap">
                        {report.targetAuthor && (
                          <span className="font-semibold text-[#444]">
                            {report.targetType === 'USER_PROFILE' ? 'Account:' : 'Author:'} {report.targetAuthor}
                          </span>
                        )}
                        {report.targetRating != null && (
                          <div className="flex items-center gap-1 text-[#E8A838]">
                            <div className="flex items-center">
                              {[1, 2, 3, 4, 5].map((s) => (
                                <Star
                                  key={s}
                                  size={12}
                                  className={
                                    s <= (report.targetRating || 0)
                                      ? 'fill-[#E8A838] text-[#E8A838]'
                                      : 'text-stone-300'
                                  }
                                />
                              ))}
                            </div>
                            <span className="font-bold text-[12px] text-[#1E1E1E]">
                              ({report.targetRating}/5)
                            </span>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Reported Content Box */}
                    {report.targetContent && (
                      <div className="mt-2 ml-1 p-3.5 rounded-xl bg-[#FAF8F5] border border-[#EAE6DF]">
                        <span className="text-[10px] font-bold uppercase tracking-[0.1em] text-[#888] block mb-1">
                          {report.targetType === 'REVIEW'
                            ? 'Reported Review Text'
                            : report.targetType === 'USER_PROFILE'
                            ? 'Account Details'
                            : 'Listing Description'}
                        </span>
                        <p className="text-[13px] text-[#222] italic leading-relaxed whitespace-pre-line">
                          {report.targetType === 'USER_PROFILE' ? report.targetContent : `“${report.targetContent}”`}
                        </p>
                      </div>
                    )}

                    {/* Reason given by Reporter */}
                    <div className="mt-3 ml-1 p-3 rounded-xl bg-rose-50/70 border border-rose-200/70">
                      <span className="text-[10px] font-bold uppercase tracking-[0.1em] text-rose-800 block mb-1">
                        Reason for Report
                      </span>
                      <p className="text-[13px] text-rose-950 font-medium leading-relaxed">
                        {report.reason}
                      </p>
                    </div>

                    {/* Reporter info footer */}
                    <div className="flex items-center gap-2 mt-4 ml-1 text-[11px] text-[#999] flex-wrap">
                      <User size={13} className="text-[#aaa]" />
                      <span>
                        Flagged by{' '}
                        <strong className="text-[#555]">
                          {report.reporterFirstName} {report.reporterLastName}
                        </strong>{' '}
                        ({report.reporterEmail})
                      </span>
                      <span className="text-[#ddd]">•</span>
                      <span>{fmtDate(report.creationDate)}</span>
                    </div>
                  </div>

                  {/* Right: Status badge & Moderation Actions */}
                  <div className="flex lg:flex-col items-end justify-between w-full lg:w-auto shrink-0 gap-3 border-t lg:border-t-0 pt-3 lg:pt-0 border-[#F0EDE9]">
                    {/* Status badge */}
                    <span
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold ${sStyle.bg} ${sStyle.text}`}
                    >
                      <StatusIcon size={12} />
                      {report.status}
                    </span>

                    {/* Actions for OPEN reports */}
                    {isOpen && (
                      <div className="flex flex-col gap-2 w-full sm:w-auto">
                        <button
                          onClick={() => resolveMutation.mutate(report.id)}
                          disabled={resolveMutation.isPending}
                          className="flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-lg text-[12px] font-semibold bg-emerald-50 text-emerald-700 hover:bg-emerald-100 transition-colors disabled:opacity-50 cursor-pointer"
                        >
                          <CheckCircle2 size={14} /> Mark Resolved
                        </button>
                        <button
                          onClick={() => dismissMutation.mutate(report.id)}
                          disabled={dismissMutation.isPending}
                          className="flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-lg text-[12px] font-semibold bg-gray-100 text-gray-700 hover:bg-gray-200 transition-colors disabled:opacity-50 cursor-pointer"
                        >
                          <XCircle size={14} /> Dismiss
                        </button>

                        {/* Quick action based on target type */}
                        {report.targetType === 'ACCOMMODATION' && (
                          <button
                            onClick={() => suspendAccMutation.mutate(report.targetId)}
                            disabled={suspendAccMutation.isPending}
                            className="flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-lg text-[12px] font-semibold bg-red-50 text-red-600 hover:bg-red-100 transition-colors disabled:opacity-50 cursor-pointer"
                          >
                            <AlertCircle size={14} /> Suspend Listing
                          </button>
                        )}
                        {report.targetType === 'REVIEW' && (
                          <button
                            onClick={() => deleteReviewMutation.mutate(report.targetId)}
                            disabled={deleteReviewMutation.isPending}
                            className="flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-lg text-[12px] font-semibold bg-red-50 text-red-600 hover:bg-red-100 transition-colors disabled:opacity-50 cursor-pointer"
                          >
                            <Trash2 size={14} /> Delete Review
                          </button>
                        )}
                        {report.targetType === 'USER_PROFILE' && (
                          <button
                            onClick={() => suspendUserMutation.mutate(report.targetId)}
                            disabled={suspendUserMutation.isPending}
                            className="flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-lg text-[12px] font-semibold bg-red-50 text-red-600 hover:bg-red-100 transition-colors disabled:opacity-50 cursor-pointer"
                          >
                            <UserX size={14} /> Suspend User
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
    </div>
  );
}
