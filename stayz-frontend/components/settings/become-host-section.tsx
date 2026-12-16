'use client';

import { useQueryClient } from '@tanstack/react-query';
import { Clock, AlertCircle, ShieldCheck, Building } from 'lucide-react';
import type { HostApplication } from '@/types/auth';
import { HostApplicationForm } from '@/components/host/host-application-form';

interface BecomeHostSectionProps {
  hostApp?: HostApplication | null;
}

/** Inline host verification & application status section for Account Settings (no modal). */
export function BecomeHostSection({ hostApp }: BecomeHostSectionProps) {
  const queryClient = useQueryClient();

  if (hostApp?.status === 'PENDING') {
    return (
      <div className="bg-white border border-[#E8E4DE] rounded-2xl p-6 sm:p-8 shadow-2xs">
        <div className="flex items-start gap-3.5 pb-5 mb-5 border-b border-stone-100">
          <div className="w-10 h-10 rounded-xl bg-[#FAF8F5] border border-[#E8E4DE] text-[#6E1E2A] flex items-center justify-center shrink-0">
            <Clock size={20} />
          </div>
          <div>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-[#FBF5F0] border border-[#6E1E2A]/20 text-[#6E1E2A] mb-1">
              Pending Review
            </span>
            <h2 className="text-lg font-display font-bold text-[#1E1E1E]">
              Host application submitted
            </h2>
          </div>
        </div>

        <p className="text-sm text-stone-600 leading-relaxed">
          We received your identity verification document and host agreement. Our team is reviewing
          your application and will notify you once your host access is approved.
        </p>

        <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 rounded-xl bg-[#FAF8F5] border border-[#E8E4DE] text-xs">
          <div>
            <span className="text-stone-400 uppercase tracking-wider text-[10px] font-bold block">
              Document Type
            </span>
            <span className="font-semibold text-[#1E1E1E] mt-0.5 block">
              {hostApp.documentType.replace(/_/g, ' ')}
            </span>
          </div>
          <div>
            <span className="text-stone-400 uppercase tracking-wider text-[10px] font-bold block">
              Submitted On
            </span>
            <span className="font-semibold text-[#1E1E1E] mt-0.5 block">
              {new Date(hostApp.creationDate).toLocaleDateString()}
            </span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white border border-[#E8E4DE] rounded-2xl p-6 sm:p-8 shadow-2xs">
      <div className="flex items-start gap-3.5 pb-5 mb-5 border-b border-stone-100">
        <div className="w-10 h-10 rounded-xl bg-[#6E1E2A]/10 text-[#6E1E2A] flex items-center justify-center shrink-0">
          <Building size={20} />
        </div>
        <div>
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#6E1E2A] mb-0.5">
            <ShieldCheck size={13} />
            Host Verification
          </div>
          <h2 className="text-lg font-display font-bold text-[#1E1E1E]">
            {hostApp?.status === 'REJECTED' ? 'Re-submit your host application' : 'Become a Stayz Host'}
          </h2>
          <p className="text-xs text-stone-500 mt-0.5">
            List your space, set your own availability, and welcome travellers on Stayz.
          </p>
        </div>
      </div>

      {hostApp?.status === 'REJECTED' && (
        <div className="mb-6 p-4 rounded-xl bg-[#FBF5F0] border border-[#6E1E2A]/25 flex items-start gap-3">
          <AlertCircle size={18} className="text-[#6E1E2A] shrink-0 mt-0.5" />
          <div className="text-xs leading-relaxed">
            <p className="font-bold text-[#1E1E1E]">Previous application declined</p>
            <p className="text-stone-600 mt-0.5">
              {hostApp.rejectionReason || 'Your identity verification did not meet our requirements. Please upload a clearer document below.'}
            </p>
          </div>
        </div>
      )}

      <HostApplicationForm
        submitLabel={hostApp?.status === 'REJECTED' ? 'Re-submit Host Application' : 'Submit Host Application'}
        onSuccess={() => {
          queryClient.invalidateQueries({ queryKey: ['my-host-application'] });
        }}
      />
    </div>
  );
}
