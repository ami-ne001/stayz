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
  ShieldCheck,
  Building,
} from 'lucide-react';
import { useAuth } from '@/hooks';
import { HostApplicationForm } from '@/components/host/host-application-form';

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

  // Flow step: 'FORM' | 'VERIFY' | 'HOST_VERIFICATION'
  const [step, setStep] = useState<'FORM' | 'VERIFY' | 'HOST_VERIFICATION'>('FORM');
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
    if (isAuthenticated && step === 'FORM') {
      router.replace(redirectTo || '/');
    }
  }, [isAuthenticated, step, router, redirectTo]);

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
    const result = await registerUser({
      firstName: data.firstName,
      lastName: data.lastName,
      email: data.email,
      password: data.password,
      phone: data.phone || undefined,
      host: false,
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
      if (isHost) {
        toast.success('Email verified! Now complete your host verification.');
        setStep('HOST_VERIFICATION');
      } else {
        toast.success(`Welcome to Stayz, ${result.user.firstName}!`);
        router.push(redirectTo || '/');
      }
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
      <div className={`w-full transition-all ${step === 'HOST_VERIFICATION' ? 'max-w-2xl' : 'max-w-[420px]'}`}>
        <AuthLogo />

        <div className="bg-white border border-[#E8E4DE] rounded-xl shadow-sm p-6 sm:p-8">
          {step === 'HOST_VERIFICATION' ? (
            <div>
              <div className="flex items-start gap-3 pb-4 border-b border-stone-100">
                <div className="w-11 h-11 rounded-2xl bg-[#6E1E2A]/10 text-[#6E1E2A] flex items-center justify-center shrink-0">
                  <Building size={22} />
                </div>
                <div>
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-gold/20 text-[#A66D14] mb-1">
                    <ShieldCheck size={12} />
                    Step 3 of 3 · Host Verification
                  </div>
                  <h1
                    className="text-xl sm:text-2xl font-black tracking-tight text-[#1E1E1E]"
                    style={{ fontFamily: 'var(--font-display)' }}
                  >
                    Complete your host application
                  </h1>
                </div>
              </div>

              <p className="text-xs sm:text-sm text-stone-600 mt-4 mb-6 leading-relaxed">
                Your account is verified. To list properties on Stayz, upload a valid government-issued
                identity document and accept the Host Terms &amp; Conditions.
              </p>

              <HostApplicationForm
                cancelLabel="Skip for now"
                submitLabel="Submit Host Application"
                onCancel={() => router.push(redirectTo || '/')}
                onSuccess={() => router.push(redirectTo || '/')}
              />
            </div>
          ) : step === 'VERIFY' ? (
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

                {/* Info banner when Become a host toggle is enabled */}
                {isHost && (
                  <div className="flex items-start gap-2.5 px-3.5 py-2.5 rounded-lg bg-[#FBF5F0] border border-[#6E1E2A]/20 text-[12px] text-[#555] leading-relaxed">
                    <ShieldCheck size={15} className="text-[#6E1E2A] shrink-0 mt-0.5" />
                    <span>
                      Next, after verifying your email, you&apos;ll complete your host verification on the following step.
                    </span>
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
