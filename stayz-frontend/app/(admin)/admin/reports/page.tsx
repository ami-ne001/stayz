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
  OPEN:     { bg: 'bg-amber-50',   text: 'text-amber-700',   icon: Clock },
  RESOLVED: { bg: 'bg-emerald-50', text: 'text-emerald-700', icon: CheckCircle2 },
  DISMISSED:{ bg: 'bg-gray-100',   text: 'text-gray-500',    icon: XCircle },
};

const targetIcons: Record<string, React.ElementType> = {
  ACCOMMODATION: Home,
  REVIEW: Star,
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

  const deleteReviewMutation = useMutation({
    mutationFn: (id: number) => adminApi.deleteReview(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin'] });
      toast.success('Review deleted');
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
    <div className="p-8 max-w-[1200px]">
      {/* Header */}
      <div className="mb-6">
        <h1
          className="text-[1.8rem] font-black tracking-tight text-[#1E1E1E]"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          Reports
        </h1>
        <p className="text-[13px] text-[#999] mt-1">
          Review and moderate user-submitted reports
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
                ? 'bg-[#6E1E2A] text-white'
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
            <div key={i} className="h-32 skeleton-shimmer rounded-xl" />
          ))}
        </div>
      ) : !reports?.length ? (
        <div className="bg-white border border-[#E8E4DE] rounded-xl p-12 text-center">
          <Flag size={40} className="text-[#ddd] mx-auto mb-3" />
          <p className="text-[14px] font-semibold text-[#999]">No reports found</p>
          <p className="text-[12px] text-[#bbb] mt-1">
            {statusFilter ? 'Try a different filter' : 'No reports have been submitted yet'}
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
                className="bg-white border border-[#E8E4DE] rounded-xl p-5 shadow-sm hover:shadow-md transition-shadow"
              >
                <div className="flex items-start justify-between gap-4">
                  {/* Left */}
                  <div className="flex-1 min-w-0">
                    {/* Target */}
                    <div className="flex items-center gap-2 mb-2">
                      <div className="w-7 h-7 rounded-lg bg-[#F5F3F0] flex items-center justify-center">
                        <TargetIcon size={14} className="text-[#777]" />
                      </div>
                      <div>
                        <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#999]">
                          {report.targetType}
                        </span>
                        <p className="text-[13px] font-semibold text-[#1E1E1E]">
                          {report.targetTitle}
                        </p>
                      </div>
                    </div>

                    {/* Reason */}
                    <p className="text-[13px] text-[#555] mt-2 leading-relaxed">
                      {report.reason}
                    </p>

                    {/* Reporter */}
                    <div className="flex items-center gap-2 mt-3 text-[11px] text-[#999]">
                      <User size={12} />
                      <span>
                        Reported by <strong className="text-[#777]">{report.reporterFirstName} {report.reporterLastName}</strong>
                        {' '}({report.reporterEmail})
                      </span>
                      <span className="text-[#ddd]">•</span>
                      <span>{fmtDate(report.creationDate)}</span>
                    </div>
                  </div>

                  {/* Right: Status + Actions */}
                  <div className="flex flex-col items-end gap-3 shrink-0">
                    {/* Status badge */}
                    <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold ${sStyle.bg} ${sStyle.text}`}>
                      <StatusIcon size={12} />
                      {report.status}
                    </span>

                    {/* Actions for OPEN reports */}
                    {isOpen && (
                      <div className="flex flex-col gap-1.5">
                        <button
                          onClick={() => resolveMutation.mutate(report.id)}
                          disabled={resolveMutation.isPending}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] font-semibold bg-emerald-50 text-emerald-700 hover:bg-emerald-100 transition-colors disabled:opacity-50"
                        >
                          <CheckCircle2 size={13} /> Resolve
                        </button>
                        <button
                          onClick={() => dismissMutation.mutate(report.id)}
                          disabled={dismissMutation.isPending}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] font-semibold bg-gray-100 text-gray-600 hover:bg-gray-200 transition-colors disabled:opacity-50"
                        >
                          <XCircle size={13} /> Dismiss
                        </button>
                        {/* Quick action based on target type */}
                        {report.targetType === 'ACCOMMODATION' && (
                          <button
                            onClick={() => suspendAccMutation.mutate(report.targetId)}
                            disabled={suspendAccMutation.isPending}
                            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] font-semibold bg-red-50 text-red-600 hover:bg-red-100 transition-colors disabled:opacity-50"
                          >
                            <AlertCircle size={13} /> Suspend Listing
                          </button>
                        )}
                        {report.targetType === 'REVIEW' && (
                          <button
                            onClick={() => deleteReviewMutation.mutate(report.targetId)}
                            disabled={deleteReviewMutation.isPending}
                            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] font-semibold bg-red-50 text-red-600 hover:bg-red-100 transition-colors disabled:opacity-50"
                          >
                            <AlertCircle size={13} /> Delete Review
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

