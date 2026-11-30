'use client';

import { useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  X,
  UploadCloud,
  FileText,
  CheckCircle2,
  AlertCircle,
  Loader2,
  ShieldCheck,
  Building,
  CreditCard,
  FileCheck,
  Trash2,
} from 'lucide-react';
import { photosApi } from '@/lib/api/photos';
import { useAuth } from '@/hooks';

interface BecomeHostModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const DOCUMENT_TYPES = [
  { id: 'NATIONAL_ID', label: 'National ID Card', desc: 'Front and back scan or photo' },
  { id: 'PASSPORT', label: 'Passport', desc: 'Photo page with clear biographical data' },
  { id: 'DRIVERS_LICENSE', label: 'Driver’s License', desc: 'Valid government-issued license' },
  { id: 'RESIDENCE_PERMIT', label: 'Residence Permit', desc: 'Valid resident or work permit' },
];

export function BecomeHostModal({ isOpen, onClose }: BecomeHostModalProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { becomeHost } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Form states
  const [documentType, setDocumentType] = useState('NATIONAL_ID');
  const [identityDocumentUrl, setIdentityDocumentUrl] = useState('');
  const [documentFileName, setDocumentFileName] = useState('');
  const [isUploadingDoc, setIsUploadingDoc] = useState(false);
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Check size limit: max 10MB
    if (file.size > 10 * 1024 * 1024) {
      toast.error('Document file must be smaller than 10MB');
      return;
    }

    try {
      setIsUploadingDoc(true);
      const res = await photosApi.uploadSingle(file);
      setIdentityDocumentUrl(res.url);
      setDocumentFileName(file.name);
      toast.success('Identity document uploaded successfully');
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to upload identity document');
    } finally {
      setIsUploadingDoc(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleRemoveDoc = () => {
    setIdentityDocumentUrl('');
    setDocumentFileName('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!identityDocumentUrl) {
      toast.error('Please upload an identity document to verify your account');
      return;
    }

    if (!acceptTerms) {
      toast.error('You must accept the Host Terms and Conditions');
      return;
    }

    try {
      setIsSubmitting(true);
      await becomeHost({
        identityDocumentUrl,
        documentType,
        acceptTerms: true,
      });

      queryClient.invalidateQueries({ queryKey: ['my-host-application'] });

      toast.success(
        'Your demand to become a host has been submitted to administration. You will be notified once reviewed.'
      );
      onClose();
      router.push('/');
    } catch (err: any) {
      toast.error(err?.message || 'Failed to submit host demand');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="absolute inset-0" onClick={isSubmitting ? undefined : onClose} />

      <div
        className="relative w-full max-w-2xl bg-white rounded-3xl shadow-2xl border border-stone-200 p-6 sm:p-8 z-10 animate-in zoom-in-95 duration-200 max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-stone-100">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-[#6E1E2A]/10 text-[#6E1E2A] flex items-center justify-center shrink-0">
              <Building size={24} />
            </div>
            <div>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-gold/20 text-[#A66D14] mb-1">
                <ShieldCheck size={12} />
                Host Verification
              </div>
              <h2 className="text-xl sm:text-2xl font-display font-bold text-charcoal">
                Become a Stayz Host
              </h2>
            </div>
          </div>

          {!isSubmitting && (
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-xl text-stone-400 hover:text-stone-600 hover:bg-stone-100 transition-colors cursor-pointer"
            >
              <X size={20} />
            </button>
          )}
        </div>

        <p className="text-xs sm:text-sm text-stone-600 mt-4 leading-relaxed">
          To maintain trust, security, and quality across the Stayz platform, all prospective hosts
          must provide a valid government-issued identity document and agree to the Host Terms & Conditions.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-6">
          {/* Step 1: Document Type */}
          <div>
            <label className="block text-xs font-bold text-charcoal mb-2">
              1. Select Identity Document Type
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {DOCUMENT_TYPES.map((t) => {
                const isSelected = documentType === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setDocumentType(t.id)}
                    className={`p-3 rounded-2xl border text-left transition-all cursor-pointer flex items-start gap-3 ${
                      isSelected
                        ? 'bg-[#6E1E2A]/5 border-[#6E1E2A] ring-1 ring-[#6E1E2A]'
                        : 'border-stone-200 bg-white hover:bg-stone-50'
                    }`}
                  >
                    <div
                      className={`w-4 h-4 rounded-full border mt-0.5 flex items-center justify-center shrink-0 ${
                        isSelected
                          ? 'border-[#6E1E2A] bg-[#6E1E2A]'
                          : 'border-stone-300 bg-white'
                      }`}
                    >
                      {isSelected && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                    </div>
                    <div>
                      <p className="text-xs font-bold text-charcoal">{t.label}</p>
                      <p className="text-[11px] text-stone-500 mt-0.5">{t.desc}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Step 2: Document Upload */}
          <div>
            <label className="block text-xs font-bold text-charcoal mb-2">
              2. Upload Verification Document (Photo or PDF)
            </label>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*,application/pdf"
              className="hidden"
              onChange={handleFileUpload}
            />

            {!identityDocumentUrl ? (
              <div
                onClick={() => fileInputRef.current?.click()}
                className={`border-2 border-dashed rounded-2xl p-6 text-center cursor-pointer transition-colors ${
                  isUploadingDoc
                    ? 'bg-stone-50 border-stone-300 cursor-not-allowed'
                    : 'border-stone-300 hover:border-[#6E1E2A] bg-[#FAF8F5]'
                }`}
              >
                {isUploadingDoc ? (
                  <div className="flex flex-col items-center justify-center space-y-2">
                    <Loader2 size={28} className="animate-spin text-[#6E1E2A]" />
                    <p className="text-xs font-semibold text-charcoal">
                      Uploading and securing your document...
                    </p>
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center space-y-2">
                    <div className="w-10 h-10 rounded-2xl bg-white shadow-2xs border border-stone-200 flex items-center justify-center text-stone-500">
                      <UploadCloud size={22} className="text-[#6E1E2A]" />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-charcoal">
                        Click or drag document to upload
                      </p>
                      <p className="text-[11px] text-stone-400 mt-0.5">
                        JPEG, PNG, WEBP or PDF up to 10MB
                      </p>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                    <FileCheck size={20} />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-bold text-emerald-950 truncate">
                        {documentFileName || 'Identity Document Uploaded'}
                      </span>
                      <CheckCircle2 size={13} className="text-emerald-600 shrink-0" />
                    </div>
                    <p className="text-[11px] text-emerald-800">
                      Document verified and ready for submission
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="px-3 py-1.5 rounded-xl text-xs font-semibold text-emerald-800 hover:bg-emerald-100 transition-colors cursor-pointer"
                  >
                    Change
                  </button>
                  <button
                    type="button"
                    onClick={handleRemoveDoc}
                    className="p-1.5 rounded-xl text-rose-600 hover:bg-rose-100 transition-colors cursor-pointer"
                    title="Remove document"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Step 3: Terms and Conditions */}
          <div>
            <label className="block text-xs font-bold text-charcoal mb-2">
              3. Host Terms & Conditions (Conditions Générales d'Hôte)
            </label>

            <div className="p-4 rounded-2xl bg-stone-50 border border-stone-200 text-xs text-stone-600 space-y-2.5 max-h-40 overflow-y-auto leading-relaxed">
              <p className="font-bold text-charcoal text-[11px] uppercase tracking-wider">
                Stayz Host Community Charter & Legal Agreement
              </p>
              <p>
                <strong>1. Accurate Listings & Integrity:</strong> Hosts must provide genuine,
                accurate information, exact location, correct amenities, and up-to-date photos.
                Misleading listings are strictly prohibited and subject to immediate delisting.
              </p>
              <p>
                <strong>2. Guest Safety & Cleanliness:</strong> Accommodations must satisfy basic
                habitability, smoke alarm safety, sanitation, and hygiene standards before every guest check-in.
              </p>
              <p>
                <strong>3. Honoring Confirmed Bookings:</strong> Host cancellations disrupt travel
                plans. Unjustified cancellations may incur fees and forfeiture of superhost eligibility.
              </p>
              <p>
                <strong>4. Financials & Commission:</strong> Hosts receive 90% of the total booking
                price; Stayz retains a 10% platform fee for service, secure payment processing, and customer support.
              </p>
              <p>
                <strong>5. Community Non-Discrimination:</strong> Stayz strictly prohibits discrimination
                based on race, gender, religion, national origin, or disability.
              </p>
            </div>

            <label className="mt-3 flex items-start gap-3 p-3 rounded-2xl border border-stone-200 bg-white hover:bg-stone-50 transition-colors cursor-pointer select-none">
              <input
                type="checkbox"
                checked={acceptTerms}
                onChange={(e) => setAcceptTerms(e.target.checked)}
                className="mt-0.5 rounded border-stone-300 text-[#6E1E2A] focus:ring-[#6E1E2A] w-4 h-4 cursor-pointer"
              />
              <span className="text-xs text-stone-700 leading-snug">
                I have read, understood, and accept the <strong>Stayz Host Terms & Conditions</strong>{' '}
                and certify on my honour that the uploaded identity document is authentic and valid.
              </span>
            </label>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-stone-100">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={onClose}
              className="px-5 py-2.5 rounded-xl text-xs font-semibold text-stone-600 hover:bg-stone-100 transition-colors disabled:opacity-50 cursor-pointer"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={isSubmitting || !identityDocumentUrl || !acceptTerms}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl text-xs font-bold text-white bg-[#6E1E2A] hover:bg-[#5a1822] shadow-[2px_2px_0_#E8A838] hover:shadow-[1px_1px_0_#E8A838] hover:translate-x-[1px] hover:translate-y-[1px] transition-all disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              {isSubmitting ? (
                <>
                  <Loader2 size={14} className="animate-spin" />
                  <span>Submitting Demand...</span>
                </>
              ) : (
                <>
                  <ShieldCheck size={14} />
                  <span>Submit Demand to Admin</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
