'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod/v4';
import { toast } from 'sonner';
import {
  Loader2,
  Lock,
  Eye,
  EyeOff,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  ArrowRight,
} from 'lucide-react';
import { authApi } from '@/lib/api/auth';

// ── Validation schema ─────────────────────────────────────────────────────────
const schema = z
  .object({
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .regex(/^(?=.*[A-Za-z])(?=.*\d)/, 'Must contain at least one letter and one number'),
    confirmPassword: z.string().min(1, 'Please confirm your password'),
  })
  .refine((data) => data.password === data.confirmPassword, {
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

function ResetPasswordContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get('token');

  const [isValidating, setIsValidating] = useState(true);
  const [isTokenValid, setIsTokenValid] = useState<boolean | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    mode: 'onChange',
  });

  const passwordValue = watch('password', '');
  const confirmValue = watch('confirmPassword', '');

  // Live requirement checks
  const hasMinLength = passwordValue.length >= 8;
  const hasLetter = /[A-Za-z]/.test(passwordValue);
  const hasNumber = /\d/.test(passwordValue);
  const passwordsMatch = Boolean(passwordValue && passwordValue === confirmValue);

  useEffect(() => {
    let isMounted = true;

    async function checkToken() {
      if (!token) {
        if (isMounted) {
          setIsTokenValid(false);
          setIsValidating(false);
        }
        return;
      }

      try {
        const valid = await authApi.verifyResetToken(token);
        if (isMounted) {
          setIsTokenValid(valid);
        }
      } catch {
        if (isMounted) {
          setIsTokenValid(false);
        }
      } finally {
        if (isMounted) {
          setIsValidating(false);
        }
      }
    }

    checkToken();
    return () => {
      isMounted = false;
    };
  }, [token]);

  const onSubmit = async (data: FormData) => {
    if (!token) return;
    setIsSubmitting(true);

    try {
      await authApi.resetPassword({
        token,
        newPassword: data.password,
      });
      setIsSuccess(true);
      toast.success('Your password has been reset successfully!');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to reset password. Please try again.';
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="w-full max-w-[420px]">
      <AuthLogo />

      <div className="bg-white border border-[#E8E4DE] rounded-xl shadow-sm p-8">
        {isValidating ? (
          <div className="py-12 flex flex-col items-center justify-center text-center">
            <Loader2 size={32} className="animate-spin text-[#6E1E2A] mb-3" />
            <p className="text-[13px] text-[#666] font-medium">Validating your reset link…</p>
          </div>
        ) : isSuccess ? (
          <div className="text-center space-y-4">
            <div className="w-12 h-12 mx-auto rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center border border-emerald-200">
              <CheckCircle2 size={24} />
            </div>

            <div>
              <h1
                className="text-[1.5rem] font-black tracking-tight text-[#1E1E1E]"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                Password updated!
              </h1>
              <p className="text-[13px] text-[#666] mt-1.5 leading-relaxed">
                Your password has been changed. You can now sign in with your new credentials.
              </p>
            </div>

            <div className="pt-4 border-t border-[#E8E4DE]">
              <button
                type="button"
                onClick={() => router.push('/login')}
                className="w-full h-10 rounded-lg bg-[#6E1E2A] text-white text-[13px] font-bold tracking-wide hover:bg-[#5a1822] transition-colors flex items-center justify-center gap-2 shadow-[2px_2px_0_#E8A838] hover:shadow-[1px_1px_0_#E8A838] hover:translate-x-[2px] hover:translate-y-[2px]"
              >
                Sign in to your account <ArrowRight size={14} />
              </button>
            </div>
          </div>
        ) : !isTokenValid ? (
          <div className="text-center space-y-4">
            <div className="w-12 h-12 mx-auto rounded-full bg-red-50 text-red-600 flex items-center justify-center border border-red-200">
              <AlertTriangle size={24} />
            </div>

            <div>
              <h1
                className="text-[1.4rem] font-black tracking-tight text-[#1E1E1E]"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                Link invalid or expired
              </h1>
              <p className="text-[13px] text-[#666] mt-2 leading-relaxed">
                For security reasons, password reset links expire after <strong>15 minutes</strong> and can only be used once.
              </p>
            </div>

            <div className="pt-4 border-t border-[#E8E4DE] space-y-2">
              <Link
                href="/forgot-password"
                className="w-full h-10 rounded-lg bg-[#6E1E2A] text-white text-[13px] font-bold tracking-wide hover:bg-[#5a1822] transition-colors flex items-center justify-center gap-2 shadow-[2px_2px_0_#E8A838] hover:shadow-[1px_1px_0_#E8A838]"
              >
                Request a new reset link
              </Link>
              <Link
                href="/login"
                className="block text-[13px] text-[#777] hover:text-[#1E1E1E] pt-2 transition-colors"
              >
                Back to sign in
              </Link>
            </div>
          </div>
        ) : (
          <>
            <div className="mb-6">
              <h1
                className="text-[1.6rem] font-black tracking-tight text-[#1E1E1E]"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                Reset password
              </h1>
              <p className="text-[13px] text-[#777] mt-1.5 leading-relaxed">
                Create a strong new password for your account.
              </p>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
              {/* New Password */}
              <div className="space-y-1.5">
                <label
                  htmlFor="password"
                  className="text-[12px] font-bold uppercase tracking-[0.1em] text-[#555]"
                >
                  New password
                </label>
                <div className="relative">
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    placeholder="••••••••"
                    {...register('password')}
                    className="w-full h-10 px-3 pl-9 pr-10 rounded-lg border border-[#E0DBD4] bg-white text-[14px] text-[#1E1E1E] placeholder:text-[#bbb] focus:outline-none focus:ring-2 focus:ring-[#6E1E2A] focus:border-transparent transition"
                  />
                  <Lock
                    size={16}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-[#aaa] pointer-events-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#888] hover:text-[#1E1E1E]"
                    tabIndex={-1}
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
                {errors.password && (
                  <p className="text-[12px] text-red-500">{errors.password.message}</p>
                )}
              </div>

              {/* Confirm Password */}
              <div className="space-y-1.5">
                <label
                  htmlFor="confirmPassword"
                  className="text-[12px] font-bold uppercase tracking-[0.1em] text-[#555]"
                >
                  Confirm new password
                </label>
                <div className="relative">
                  <input
                    id="confirmPassword"
                    type={showConfirmPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    placeholder="••••••••"
                    {...register('confirmPassword')}
                    className="w-full h-10 px-3 pl-9 pr-10 rounded-lg border border-[#E0DBD4] bg-white text-[14px] text-[#1E1E1E] placeholder:text-[#bbb] focus:outline-none focus:ring-2 focus:ring-[#6E1E2A] focus:border-transparent transition"
                  />
                  <Lock
                    size={16}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-[#aaa] pointer-events-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword((prev) => !prev)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#888] hover:text-[#1E1E1E]"
                    tabIndex={-1}
                  >
                    {showConfirmPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
                {errors.confirmPassword && (
                  <p className="text-[12px] text-red-500">{errors.confirmPassword.message}</p>
                )}
              </div>

              {/* Real-time requirements checklist */}
              <div className="p-3 bg-[#FAFAF9] rounded-lg border border-[#E8E4DE] text-[12px] space-y-1.5">
                <span className="font-semibold text-[#555] block mb-1">Password requirements:</span>
                <div className="flex items-center gap-2">
                  {hasMinLength ? (
                    <CheckCircle2 size={13} className="text-emerald-600 shrink-0" />
                  ) : (
                    <XCircle size={13} className="text-[#bbb] shrink-0" />
                  )}
                  <span className={hasMinLength ? 'text-emerald-700 font-medium' : 'text-[#777]'}>
                    At least 8 characters
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  {hasLetter ? (
                    <CheckCircle2 size={13} className="text-emerald-600 shrink-0" />
                  ) : (
                    <XCircle size={13} className="text-[#bbb] shrink-0" />
                  )}
                  <span className={hasLetter ? 'text-emerald-700 font-medium' : 'text-[#777]'}>
                    Contains at least one letter
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  {hasNumber ? (
                    <CheckCircle2 size={13} className="text-emerald-600 shrink-0" />
                  ) : (
                    <XCircle size={13} className="text-[#bbb] shrink-0" />
                  )}
                  <span className={hasNumber ? 'text-emerald-700 font-medium' : 'text-[#777]'}>
                    Contains at least one number
                  </span>
                </div>
                {confirmValue.length > 0 && (
                  <div className="flex items-center gap-2">
                    {passwordsMatch ? (
                      <CheckCircle2 size={13} className="text-emerald-600 shrink-0" />
                    ) : (
                      <XCircle size={13} className="text-red-500 shrink-0" />
                    )}
                    <span
                      className={
                        passwordsMatch
                          ? 'text-emerald-700 font-medium'
                          : 'text-red-600 font-medium'
                      }
                    >
                      {passwordsMatch ? 'Passwords match' : 'Passwords do not match'}
                    </span>
                  </div>
                )}
              </div>

              {/* Submit */}
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full h-10 mt-2 rounded-lg bg-[#6E1E2A] text-white text-[13px] font-bold tracking-wide hover:bg-[#5a1822] disabled:opacity-60 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2 shadow-[2px_2px_0_#E8A838] hover:shadow-[1px_1px_0_#E8A838] hover:translate-x-[2px] hover:translate-y-[2px] active:translate-x-[2px] active:translate-y-[2px]"
              >
                {isSubmitting && <Loader2 size={14} className="animate-spin" />}
                {isSubmitting ? 'Updating password…' : 'Update password'}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <div className="min-h-[calc(100vh-64px)] flex items-center justify-center bg-[#FAFAF9] px-4 py-12">
      <Suspense
        fallback={
          <div className="w-full max-w-[420px] bg-white border border-[#E8E4DE] rounded-xl shadow-sm p-8 text-center">
            <Loader2 size={28} className="animate-spin text-[#6E1E2A] mx-auto mb-2" />
            <p className="text-[13px] text-[#666]">Loading…</p>
          </div>
        }
      >
        <ResetPasswordContent />
      </Suspense>
    </div>
  );
}
