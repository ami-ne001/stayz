'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod/v4';
import { toast } from 'sonner';
import { Loader2, Mail, ArrowLeft } from 'lucide-react';
import { authApi } from '@/lib/api/auth';

// ── Validation schema ─────────────────────────────────────────────────────────
const schema = z.object({
  email: z.email('Enter a valid email address'),
});
type FormData = z.infer<typeof schema>;

// ── Logo (inline, matching login & register) ──────────────────────────────────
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

export default function ForgotPasswordPage() {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedEmail, setSubmittedEmail] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormData>({ resolver: zodResolver(schema) });

  const onSubmit = async (data: FormData) => {
    setIsSubmitting(true);
    try {
      await authApi.forgotPassword(data.email);
      setSubmittedEmail(data.email);
      toast.success('Password reset link sent! Check your inbox.');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unable to send reset instructions';
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-64px)] flex items-center justify-center bg-[#FAFAF9] px-4 py-12">
      <div className="w-full max-w-[420px]">
        <AuthLogo />

        {/* Card */}
        <div className="bg-white border border-[#E8E4DE] rounded-xl shadow-sm p-8">
          {submittedEmail ? (
            <div className="text-center space-y-4">
              <div>
                <h1
                  className="text-[1.5rem] font-black tracking-tight text-[#1E1E1E]"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  Check your inbox
                </h1>
                <p className="text-[13px] text-[#666] mt-2 leading-relaxed">
                  We&apos;ve sent a password reset link to{' '}
                  <strong className="text-[#1E1E1E]">{submittedEmail}</strong>.
                </p>
                <div className="mt-3 inline-block px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-[12px] font-semibold">
                  Link expires in 15 minutes
                </div>
              </div>

              <div className="pt-4 border-t border-[#E8E4DE] space-y-3">
                <button
                  type="button"
                  onClick={() => setSubmittedEmail(null)}
                  className="text-[13px] text-[#6E1E2A] font-semibold hover:underline block w-full text-center"
                >
                  Didn&apos;t receive anything? Try again
                </button>

                <Link
                  href="/login"
                  className="inline-flex items-center justify-center gap-1.5 text-[13px] text-[#777] hover:text-[#1E1E1E] transition-colors"
                >
                  <ArrowLeft size={14} /> Back to sign in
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
                  Forgot password?
                </h1>
                <p className="text-[13px] text-[#777] mt-1.5 leading-relaxed">
                  Enter the email address associated with your Stayz account and we&apos;ll send you a link to reset your password.
                </p>
              </div>

              <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
                {/* Email */}
                <div className="space-y-1.5">
                  <label
                    htmlFor="email"
                    className="text-[12px] font-bold uppercase tracking-[0.1em] text-[#555]"
                  >
                    Email address
                  </label>
                  <div className="relative">
                    <input
                      id="email"
                      type="email"
                      autoComplete="email"
                      placeholder="you@example.com"
                      {...register('email')}
                      className="w-full h-10 px-3 pl-9 rounded-lg border border-[#E0DBD4] bg-white text-[14px] text-[#1E1E1E] placeholder:text-[#bbb] focus:outline-none focus:ring-2 focus:ring-[#6E1E2A] focus:border-transparent transition"
                    />
                    <Mail
                      size={16}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-[#aaa] pointer-events-none"
                    />
                  </div>
                  {errors.email && (
                    <p className="text-[12px] text-red-500">{errors.email.message}</p>
                  )}
                </div>

                {/* Submit button */}
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full h-10 mt-2 rounded-lg bg-[#6E1E2A] text-white text-[13px] font-bold tracking-wide hover:bg-[#5a1822] disabled:opacity-60 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2 shadow-[3px_3px_0_#E8A838] hover:shadow-[1px_1px_0_#E8A838] hover:translate-x-[2px] hover:translate-y-[2px] active:translate-x-[2px] active:translate-y-[2px]"
                >
                  {isSubmitting && <Loader2 size={14} className="animate-spin" />}
                  {isSubmitting ? 'Sending link…' : 'Send reset link'}
                </button>
              </form>

              <div className="mt-6 pt-5 border-t border-[#E8E4DE] text-center">
                <Link
                  href="/login"
                  className="inline-flex items-center justify-center gap-1.5 text-[13px] text-[#777] hover:text-[#1E1E1E] font-medium transition-colors"
                >
                  <ArrowLeft size={14} /> Back to sign in
                </Link>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}