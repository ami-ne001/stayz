'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState, useRef } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod/v4';
import { toast } from 'sonner';
import {
  Loader2,
  Home,
  ArrowLeft,
  RotateCw,
  UploadCloud,
  FileCheck,
  Trash2,
  ShieldCheck,
  CheckCircle2,
} from 'lucide-react';
import { useAuth } from '@/hooks';
import { photosApi } from '@/lib/api/photos';

// ── Validation schema ─────────────────────────────────────────────────────────
const schema = z
  .object({
    firstName: z.string().min(2, 'First name must be at least 2 characters'),
    lastName: z.string().min(2, 'Last name must be at least 2 characters'),
    email: z.email('Enter a valid email'),
    phone: z.string().optional(),
    password: z.string().min(8, 'Password must be at least 8 characters'),
    confirmPassword: z.string(),
    host: z.boolean().optional(),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

type FormData = z.infer<typeof schema>;

// ── Logo ──────────────────────────────────────────────────────────────────────
function AuthLogo() {
  return (
    <Link href="/" className="flex items-center gap-2 justify-center mb-8">
      <svg width="32" height="32" viewBox="0 0 30 30" fill="none">
        <rect x="1" y="1" width="28" height="28" rx="5" stroke="#1E1E1E" strokeWidth="1.5" />
        <path
          d="M10 29V16C10 12.134 12.239 9 15 9C15 9 20 12.134 20 16V29"
          stroke="#E8A838"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
      </svg>
      <span
        className="text-[1.25rem] font-black tracking-[-0.04em] text-[#1E1E1E]"
        style={{ fontFamily: 'var(--font-display)' }}
      >
        stayz
      </span>
    </Link>
  );
}

// ── Field helper ──────────────────────────────────────────────────────────────
function Field({
  id,
  label,
  error,
  children,
}: {
  id: string;
  label: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <label
        htmlFor={id}
        className="text-[12px] font-bold uppercase tracking-[0.1em] text-[#555]"
      >
        {label}
      </label>
      {children}
      {error && <p className="text-[12px] text-red-500">{error}</p>}
    </div>
  );
}

const inputCls =
  'w-full h-10 px-3 rounded-lg border border-[#E0DBD4] bg-white text-[14px] text-[#1E1E1E] placeholder:text-[#bbb] focus:outline-none focus:ring-2 focus:ring-[#6E1E2A] focus:border-transparent transition';

export default function RegisterPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTo = searchParams.get('redirect');
  const {
    register: registerUser,
    verifyEmail,
    resendCode,
    isAuthenticated,
    isLoading,
    error,
    clearError,
  } = useAuth();
  const [isHost, setIsHost] = useState(false);
  const [documentType, setDocumentType] = useState('NATIONAL_ID');
  const [identityDocumentUrl, setIdentityDocumentUrl] = useState('');
  const [documentFileName, setDocumentFileName] = useState('');
  const [isUploadingDoc, setIsUploadingDoc] = useState(false);
  const [acceptHostTerms, setAcceptHostTerms] = useState(false);
  const docInputRef = useRef<HTMLInputElement>(null);

  // Flow step: 'FORM' | 'VERIFY'
  const [step, setStep] = useState<'FORM' | 'VERIFY'>('FORM');
  const [registeredEmail, setRegisteredEmail] = useState('');
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [isVerifying, setIsVerifying] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [isResending, setIsResending] = useState(false);
  const [verifyError, setVerifyError] = useState<string | null>(null);

  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormData>({ resolver: zodResolver(schema) });

  useEffect(() => {
    if (isAuthenticated) router.replace(redirectTo || '/');
  }, [isAuthenticated, router]);

  useEffect(() => {
    if (error) {
      toast.error(error);
      clearError();
    }
  }, [error, clearError]);

  // Resend cooldown timer
  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setInterval(() => {
      setResendCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [resendCooldown]);

  // Step 1: Submit Form
  const onSubmitForm = async (data: FormData) => {
    if (isHost) {
      if (!identityDocumentUrl) {
        toast.error('Please upload an identity verification document to register as a host');
        return;
      }
      if (!acceptHostTerms) {
        toast.error('You must accept the Host Terms & Conditions to register as a host');
        return;
      }
    }

    const result = await registerUser({
      firstName: data.firstName,
      lastName: data.lastName,
      email: data.email,
      password: data.password,
      phone: data.phone || undefined,
      host: isHost,
      identityDocumentUrl: isHost ? identityDocumentUrl : undefined,
      documentType: isHost ? documentType : undefined,
      acceptTerms: isHost ? acceptHostTerms : undefined,
    });

    if (result) {
      setRegisteredEmail(data.email);
      setStep('VERIFY');
      setResendCooldown(60);
      setOtp(['', '', '', '', '', '']);
      toast.success('Verification code sent to your email!');
      // Focus first input in next render tick
      setTimeout(() => inputRefs.current[0]?.focus(), 100);
    }
  };

  // OTP Handlers
  const handleOtpChange = (index: number, value: string) => {
    setVerifyError(null);
    const digitsOnly = value.replace(/\D/g, '');
    if (!digitsOnly) {
      const nextOtp = [...otp];
      nextOtp[index] = '';
      setOtp(nextOtp);
      return;
    }

    if (digitsOnly.length === 1) {
      const nextOtp = [...otp];
      nextOtp[index] = digitsOnly;
      setOtp(nextOtp);

      if (index < 5) {
        inputRefs.current[index + 1]?.focus();
      }
    } else {
      // Multi-digit paste or autofill
      const pastedDigits = digitsOnly.slice(0, 6).split('');
      const nextOtp = [...otp];
      for (let i = 0; i < 6; i++) {
        nextOtp[i] = pastedDigits[i] || '';
      }
      setOtp(nextOtp);

      const focusIdx = Math.min(pastedDigits.length, 5);
      inputRefs.current[focusIdx]?.focus();
    }
  };

  const handleOtpKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handleOtpPaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (!pasted) return;

    const nextOtp = [...otp];
    for (let i = 0; i < 6; i++) {
      nextOtp[i] = pasted[i] || '';
    }
    setOtp(nextOtp);

    const focusIdx = Math.min(pasted.length, 5);
    inputRefs.current[focusIdx]?.focus();
  };

  // Step 2: Trigger Verification
  const triggerVerification = async (codeToVerify?: string) => {
    const code = codeToVerify || otp.join('');
    if (code.length < 6 || isVerifying) return;

    setVerifyError(null);
    setIsVerifying(true);
    const result = await verifyEmail({
      email: registeredEmail,
      code,
    });
    setIsVerifying(false);

    if (result) {
      toast.success(`Welcome to Stayz, ${result.user.firstName}!`);
      router.push(redirectTo || '/');
    } else {
      setVerifyError('The code you entered is incorrect or has expired. Please try again.');
    }
  };

  // Resend code
  const handleResend = async () => {
    if (resendCooldown > 0 || isResending) return;
    setIsResending(true);
    const success = await resendCode(registeredEmail);
    setIsResending(false);

    if (success) {
      setResendCooldown(60);
      setOtp(['', '', '', '', '', '']);
      setVerifyError(null);
      toast.success('A new 6-digit code has been dispatched!');
      setTimeout(() => inputRefs.current[0]?.focus(), 100);
    }
  };

  return (
    <div className="min-h-[calc(100vh-64px)] flex items-center justify-center bg-[#FAFAF9] px-4 py-12">
      <div className="w-full max-w-[420px]">
        <AuthLogo />

        <div className="bg-white border border-[#E8E4DE] rounded-xl shadow-sm p-8">
          {step === 'VERIFY' ? (
            <div>
              <div className="mb-6 text-center">
                <h1
                  className="text-[1.6rem] font-black tracking-tight text-[#1E1E1E]"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  Verify your email
                </h1>
                <p className="text-[13px] text-[#666] mt-1.5 leading-relaxed">
                  We sent a 6-digit code to{' '}
                  <strong className="text-[#1E1E1E]">{registeredEmail}</strong>.
                </p>
                <div className="mt-3 inline-block px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-[12px] font-semibold">
                  Code expires in 15 minutes
                </div>
              </div>

              {/* 6 Digit Inputs */}
              <div className="flex items-center justify-between gap-2 my-6">
                {otp.map((digit, idx) => (
                  <input
                    key={idx}
                    ref={(el) => {
                      inputRefs.current[idx] = el;
                    }}
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    maxLength={1}
                    value={digit}
                    onChange={(e) => handleOtpChange(idx, e.target.value)}
                    onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                    onPaste={idx === 0 ? handleOtpPaste : undefined}
                    disabled={isVerifying}
                    className={`w-12 h-14 text-center text-xl font-bold rounded-lg border-2 bg-white text-[#1E1E1E] focus:outline-none focus:ring-2 transition disabled:opacity-50 ${verifyError
                        ? 'border-red-400 focus:border-red-500 focus:ring-red-200'
                        : 'border-[#E0DBD4] focus:border-[#6E1E2A] focus:ring-[#6E1E2A]/20'
                      }`}
                  />
                ))}
              </div>

              {/* Inline error */}
              {verifyError && (
                <p className="text-[12px] text-red-500 text-center -mt-3 mb-3">{verifyError}</p>
              )}

              {/* Submit / Verify Button */}
              <button
                type="button"
                onClick={() => triggerVerification()}
                disabled={otp.join('').length < 6 || isVerifying}
                className="w-full h-10 rounded-lg bg-[#6E1E2A] text-white text-[13px] font-bold tracking-wide hover:bg-[#5a1822] disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2 shadow-[2px_2px_0_#E8A838] hover:shadow-[1px_1px_0_#E8A838] hover:translate-x-[2px] hover:translate-y-[2px]"
              >
                {isVerifying && <Loader2 size={14} className="animate-spin" />}
                {isVerifying ? 'Verifying code…' : 'Verify & Continue'}
              </button>

              {/* Resend and back navigation */}
              <div className="mt-6 pt-5 border-t border-[#E8E4DE] text-center space-y-2.5">
                <div className="text-[13px] text-[#777]">
                  Didn&apos;t get the code?{' '}
                  {resendCooldown > 0 ? (
                    <span className="text-[#999] font-medium">Resend in {resendCooldown}s</span>
                  ) : (
                    <button
                      type="button"
                      onClick={handleResend}
                      disabled={isResending}
                      className="text-[#6E1E2A] font-semibold hover:underline inline-flex items-center gap-1"
                    >
                      {isResending && <RotateCw size={12} className="animate-spin" />}
                      Resend code
                    </button>
                  )}
                </div>

                <div>
                  <button
                    type="button"
                    onClick={() => {
                      setStep('FORM');
                      setVerifyError(null);
                      clearError();
                    }}
                    className="inline-flex items-center gap-1 text-[12px] text-[#888] hover:text-[#1E1E1E] transition-colors"
                  >
                    <ArrowLeft size={13} /> Change email or details
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <>
              <div className="mb-6">
                <h1
                  className="text-[1.6rem] font-black tracking-tight text-[#1E1E1E]"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  Create account
                </h1>
                <p className="text-[13px] text-[#999] mt-1">
                  Join thousands of travelers and hosts.
                </p>
              </div>

              <form onSubmit={handleSubmit(onSubmitForm)} className="space-y-4" noValidate>
                {/* Name row */}
                <div className="grid grid-cols-2 gap-3">
                  <Field id="firstName" label="First name" error={errors.firstName?.message}>
                    <input
                      id="firstName"
                      type="text"
                      autoComplete="given-name"
                      placeholder="Firstname"
                      {...register('firstName')}
                      className={inputCls}
                    />
                  </Field>
                  <Field id="lastName" label="Last name" error={errors.lastName?.message}>
                    <input
                      id="lastName"
                      type="text"
                      autoComplete="family-name"
                      placeholder="Lastname"
                      {...register('lastName')}
                      className={inputCls}
                    />
                  </Field>
                </div>

                <Field id="email" label="Email" error={errors.email?.message}>
                  <input
                    id="email"
                    type="email"
                    autoComplete="email"
                    placeholder="you@example.com"
                    {...register('email')}
                    className={inputCls}
                  />
                </Field>

                <Field id="phone" label="Phone (optional)" error={errors.phone?.message}>
                  <input
                    id="phone"
                    type="tel"
                    autoComplete="tel"
                    placeholder="+1 234 567 8900"
                    {...register('phone')}
                    className={inputCls}
                  />
                </Field>

                <Field id="password" label="Password" error={errors.password?.message}>
                  <input
                    id="password"
                    type="password"
                    autoComplete="new-password"
                    placeholder="Min 8 characters"
                    {...register('password')}
                    className={inputCls}
                  />
                </Field>

                <Field
                  id="confirmPassword"
                  label="Confirm password"
                  error={errors.confirmPassword?.message}
                >
                  <input
                    id="confirmPassword"
                    type="password"
                    autoComplete="new-password"
                    placeholder="••••••••"
                    {...register('confirmPassword')}
                    className={inputCls}
                  />
                </Field>

                {/* Become a host toggle */}
                <button
                  type="button"
                  onClick={() => setIsHost((v) => !v)}
                  className={`w-full flex items-center gap-3 p-3.5 rounded-lg border-[1.5px] transition-all text-left ${isHost
                      ? 'border-[#6E1E2A] bg-[#FBF5F0]'
                      : 'border-[#E0DBD4] bg-white hover:border-[#ccc]'
                    }`}
                >
                  <div
                    className={`w-8 h-8 rounded-md flex items-center justify-center flex-shrink-0 transition-colors ${isHost ? 'bg-[#6E1E2A] text-white' : 'bg-[#F5F4F2] text-[#888]'
                      }`}
                  >
                    <Home size={15} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-[13px] font-semibold text-[#1E1E1E]">
                      I want to become a host
                    </p>
                    <p className="text-[11px] text-[#999] mt-0.5">
                      List your space and start earning
                    </p>
                  </div>
                  {/* Toggle pip */}
                  <div
                    className={`w-9 h-5 rounded-full transition-colors flex-shrink-0 flex items-center px-0.5 ${isHost ? 'bg-[#6E1E2A]' : 'bg-[#D9D5CE]'
                      }`}
                  >
                    <div
                      className={`w-4 h-4 rounded-full bg-white shadow transition-transform ${isHost ? 'translate-x-4' : 'translate-x-0'
                        }`}
                    />
                  </div>
                </button>

                {/* Host Verification & Terms section when toggle is enabled */}
                {isHost && (
                  <div className="p-4 rounded-xl bg-[#FAF8F5] border border-stone-200 space-y-4 animate-in fade-in duration-200">
                    <div className="flex items-center gap-2 text-xs font-bold text-charcoal">
                      <ShieldCheck size={16} className="text-[#6E1E2A]" />
                      <span>Host Identity Verification & Terms</span>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-[#555] uppercase tracking-wider mb-1.5">
                        Identity Document Type
                      </label>
                      <select
                        value={documentType}
                        onChange={(e) => setDocumentType(e.target.value)}
                        className="w-full h-9 px-3 rounded-lg border border-[#E0DBD4] bg-white text-xs font-medium text-charcoal focus:outline-none focus:border-[#6E1E2A]"
                      >
                        <option value="NATIONAL_ID">National ID Card (Carte Nationale d'Identité)</option>
                        <option value="PASSPORT">Passport (Passeport)</option>
                        <option value="DRIVERS_LICENSE">Driver's License (Permis de Conduire)</option>
                        <option value="RESIDENCE_PERMIT">Residence Permit (Titre de Séjour)</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-[#555] uppercase tracking-wider mb-1.5">
                        Upload Identity Document (Image or PDF)
                      </label>

                      <input
                        ref={docInputRef}
                        type="file"
                        accept="image/*,application/pdf"
                        className="hidden"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          if (file.size > 10 * 1024 * 1024) {
                            toast.error('File size must be less than 10MB');
                            return;
                          }
                          try {
                            setIsUploadingDoc(true);
                            const res = await photosApi.uploadSingle(file);
                            setIdentityDocumentUrl(res.url);
                            setDocumentFileName(file.name);
                            toast.success('Document uploaded');
                          } catch (err: any) {
                            toast.error(err?.response?.data?.message || 'Failed to upload document');
                          } finally {
                            setIsUploadingDoc(false);
                            if (docInputRef.current) docInputRef.current.value = '';
                          }
                        }}
                      />

                      {!identityDocumentUrl ? (
                        <button
                          type="button"
                          onClick={() => docInputRef.current?.click()}
                          disabled={isUploadingDoc}
                          className="w-full py-3 px-4 border border-dashed border-stone-300 rounded-lg text-center hover:border-[#6E1E2A] bg-white transition-colors cursor-pointer flex items-center justify-center gap-2"
                        >
                          {isUploadingDoc ? (
                            <>
                              <Loader2 size={16} className="animate-spin text-[#6E1E2A]" />
                              <span className="text-xs font-semibold text-charcoal">Uploading...</span>
                            </>
                          ) : (
                            <>
                              <UploadCloud size={16} className="text-[#6E1E2A]" />
                              <span className="text-xs font-semibold text-charcoal">Click to choose document</span>
                            </>
                          )}
                        </button>
                      ) : (
                        <div className="flex items-center justify-between p-2.5 rounded-lg bg-emerald-50 border border-emerald-200">
                          <div className="flex items-center gap-2 min-w-0">
                            <FileCheck size={16} className="text-emerald-600 shrink-0" />
                            <span className="text-xs font-medium text-emerald-950 truncate max-w-[200px]">
                              {documentFileName || 'Document uploaded'}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setIdentityDocumentUrl('');
                              setDocumentFileName('');
                            }}
                            className="p-1 text-rose-600 hover:text-rose-700 cursor-pointer"
                            title="Remove"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      )}
                    </div>

                    <label className="flex items-start gap-2.5 pt-1 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={acceptHostTerms}
                        onChange={(e) => setAcceptHostTerms(e.target.checked)}
                        className="mt-0.5 rounded border-stone-300 text-[#6E1E2A] focus:ring-[#6E1E2A] w-4 h-4 cursor-pointer"
                      />
                      <span className="text-[11px] text-[#666] leading-snug">
                        I accept the <strong>Stayz Host Terms & Conditions</strong> and confirm that my identity document is accurate and authentic.
                      </span>
                    </label>
                  </div>
                )}

                {/* Submit */}
                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full h-10 mt-1 rounded-lg bg-[#6E1E2A] text-white text-[13px] font-bold tracking-wide hover:bg-[#5a1822] disabled:opacity-60 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2 shadow-[2px_2px_0_#E8A838] hover:shadow-[1px_1px_0_#E8A838] hover:translate-x-[2px] hover:translate-y-[2px]"
                >
                  {isLoading && <Loader2 size={14} className="animate-spin" />}
                  {isLoading ? 'Creating account…' : 'Create account'}
                </button>
              </form>

              <div className="flex items-center gap-3 my-5">
                <div className="flex-1 h-px bg-[#E8E4DE]" />
                <span className="text-[11px] text-[#bbb] font-medium">OR</span>
                <div className="flex-1 h-px bg-[#E8E4DE]" />
              </div>

              <p className="text-center text-[13px] text-[#777]">
                Already have an account?{' '}
                <Link href={redirectTo ? `/login?redirect=${encodeURIComponent(redirectTo)}` : '/login'} className="text-[#6E1E2A] font-semibold hover:underline">
                  Sign in
                </Link>
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
