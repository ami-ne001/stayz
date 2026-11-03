'use client';

import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Flag, X, AlertTriangle, Loader2 } from 'lucide-react';
import { reportsApi, type CreateReportRequest } from '@/lib/api';
import { useAuth } from '@/hooks';
import { useRouter } from 'next/navigation';
import { getErrorMessage } from '@/lib/api/client';

export interface ReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  targetType: 'ACCOMMODATION' | 'REVIEW' | 'USER_PROFILE';
  targetId: number;
  targetTitle?: string;
  userRole?: 'HOST' | 'GUEST';
  isDispute?: boolean;
}

const ACCOMMODATION_REASONS = [
  'Inaccurate or misleading listing description',
  'Photos do not represent reality',
  'Inaccurate or missing amenities',
  'Safety, hygiene or security concern',
  'Suspected fraud or scam',
  'Discriminatory or offensive content',
  'Host requested off-platform payment',
  'Other issue',
];

const HOST_PROFILE_REASONS = [
  'Abusive, threatening or disrespectful interactions',
  'Extortion or coercive behavior',
  'Discriminatory or offensive behavior',
  'Suspected fraudulent or impersonating profile',
  'Pressure for off-platform payment or communication',
  'Other issue',
];

const GUEST_PROFILE_REASONS = [
  'Abusive or disrespectful behavior',
  'Severe breach of house rules',
  'Attempted fraud, scam or extortion',
  'Unauthorized guests, parties, or noise violation',
  'Property damage or security concerns',
  'Other issue',
];

const REVIEW_REASONS = [
  'Factually inaccurate or misleading claims',
  'Harassment, hate speech, or offensive language',
  'Retaliation, blackmail or extortion',
  'Contains personal contact or confidential information',
  'Irrelevant to the reservation or property',
  'Other policy violation',
];

export function ReportModal({
  isOpen,
  onClose,
  targetType,
  targetId,
  targetTitle,
  userRole = 'HOST',
  isDispute = false,
}: ReportModalProps) {
  const router = useRouter();
  const { isAuthenticated } = useAuth();
  const queryClient = useQueryClient();

  const [selectedCategory, setSelectedCategory] = useState<string>('');
  const [details, setDetails] = useState<string>('');

  const reasonOptions =
    targetType === 'ACCOMMODATION'
      ? ACCOMMODATION_REASONS
      : targetType === 'USER_PROFILE'
      ? userRole === 'GUEST'
        ? GUEST_PROFILE_REASONS
        : HOST_PROFILE_REASONS
      : REVIEW_REASONS;

  const getHeading = () => {
    if (targetType === 'ACCOMMODATION') return 'Report this Listing';
    if (targetType === 'USER_PROFILE') {
      return userRole === 'GUEST' ? 'Report Guest Profile' : 'Report Host Profile';
    }
    return isDispute ? 'Dispute this Review' : 'Report this Review';
  };

  const mutation = useMutation({
    mutationFn: (data: CreateReportRequest) => reportsApi.create(data),
    onSuccess: () => {
      toast.success(
        isDispute
          ? 'Your review dispute has been submitted for moderation review.'
          : 'Thank you. Your report has been submitted for review.'
      );
      queryClient.invalidateQueries({ queryKey: ['admin', 'reports'] });
      handleClose();
    },
    onError: (err) => {
      toast.error(getErrorMessage(err) || 'Failed to submit report.');
    },
  });

  if (!isOpen) return null;

  const handleClose = () => {
    setSelectedCategory('');
    setDetails('');
    onClose();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!isAuthenticated) {
      toast.error('Please sign in to submit a report.');
      router.push('/login');
      return;
    }

    if (!selectedCategory) {
      toast.error('Please select a reason.');
      return;
    }

    const fullReason = details.trim()
      ? `[${selectedCategory}] ${details.trim()}`
      : selectedCategory;

    mutation.mutate({
      targetType,
      targetId,
      reason: fullReason,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 animate-in fade-in duration-200">
      <div className="absolute inset-0" onClick={handleClose} />

      <div
        className="relative w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-[#E8E4DE] overflow-hidden z-10 animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E8E4DE]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
              <Flag size={16} />
            </div>
            <div className="min-w-0">
              <h3
                className="text-[16px] font-bold text-[#1E1E1E]"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {getHeading()}
              </h3>
              {targetTitle && (
                <p className="text-[12px] text-[#888] truncate max-w-[280px]">
                  {targetTitle}
                </p>
              )}
            </div>
          </div>
          <button
            onClick={handleClose}
            className="p-1.5 rounded-lg text-[#999] hover:text-[#1E1E1E] hover:bg-[#F5F3F0] transition-colors cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-[12px] font-bold uppercase tracking-[0.08em] text-[#555] mb-2">
              Why are you reporting this?
            </label>
            <div className="space-y-1.5 max-h-[190px] overflow-y-auto pr-1">
              {reasonOptions.map((opt) => (
                <label
                  key={opt}
                  className={`flex items-center gap-2.5 px-3 py-2 rounded-lg border text-[13px] cursor-pointer transition-colors ${
                    selectedCategory === opt
                      ? 'border-[#6E1E2A] bg-[#6E1E2A]/5 text-[#6E1E2A] font-semibold'
                      : 'border-[#E8E4DE] hover:bg-[#FAFAF9] text-[#444]'
                  }`}
                >
                  <input
                    type="radio"
                    name="reportReason"
                    value={opt}
                    checked={selectedCategory === opt}
                    onChange={() => setSelectedCategory(opt)}
                    className="accent-[#6E1E2A]"
                  />
                  <span>{opt}</span>
                </label>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-[12px] font-bold uppercase tracking-[0.08em] text-[#555] mb-1.5">
              Additional Details (optional)
            </label>
            <textarea
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              maxLength={1500}
              rows={3}
              placeholder="Provide specific context that will help our moderation team investigate..."
              className="w-full px-3 py-2 rounded-xl border border-[#E0DBD4] bg-white text-[13px] text-[#1E1E1E] placeholder:text-[#bbb] focus:outline-none focus:ring-2 focus:ring-[#6E1E2A] transition resize-none"
            />
            <div className="flex justify-between items-center mt-1 text-[11px] text-[#aaa]">
              <span>Confidential to Stayz Moderation Team</span>
              <span>{details.length}/1500</span>
            </div>
          </div>

          <div className="bg-amber-50/70 border border-amber-200/60 rounded-xl p-3 flex items-start gap-2 text-[12px] text-amber-900">
            <AlertTriangle size={15} className="text-amber-600 shrink-0 mt-0.5" />
            <span>
              Reports are taken seriously. False or abusive reporting may result in account penalties.
            </span>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-[#E8E4DE]">
            <button
              type="button"
              onClick={handleClose}
              disabled={mutation.isPending}
              className="px-4 py-2 rounded-lg text-[13px] font-medium text-[#666] hover:bg-[#F5F3F0] transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={mutation.isPending || !selectedCategory}
              className="flex items-center gap-2 px-5 py-2 rounded-lg bg-[#6E1E2A] text-white text-[13px] font-bold hover:bg-[#5a1822] disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-[2px_2px_0_#E8A838] cursor-pointer"
            >
              {mutation.isPending && <Loader2 size={14} className="animate-spin" />}
              {mutation.isPending
                ? 'Submitting…'
                : isDispute
                ? 'Submit Dispute'
                : 'Submit Report'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
