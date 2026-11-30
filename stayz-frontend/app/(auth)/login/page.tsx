'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod/v4';
import { toast } from 'sonner';
import { Loader2 } from 'lucide-react';
import { useAuth } from '@/hooks';
import type { LoginRequest } from '@/types';

// ── Validation schema ─────────────────────────────────────────────────────────
const schema = z.object({
  email: z.email('Enter a valid email'),
  password: z.string().min(1, 'Password is required'),
});
type FormData = z.infer<typeof schema>;

// ── Logo (inline, no dep on Navbar) ──────────────────────────────────────────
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

// ── Page ──────────────────────────────────────────────────────────────────────
export default function LoginPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTo = searchParams.get('redirect');
  const { login, isAuthenticated, isAdmin, isLoading, error, clearError } = useAuth();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormData>({ resolver: zodResolver(schema) });

  // Redirect if already logged in
  useEffect(() => {
    if (isAuthenticated) {
      if (isAdmin) {
        router.replace('/admin');
      } else if (redirectTo) {
        router.replace(redirectTo);
      } else {
        router.replace('/');
      }
    }
  }, [isAuthenticated, isAdmin, redirectTo, router]);

  // Show server error as toast
  useEffect(() => {
    if (error) {
      toast.error(error);
      clearError();
    }
  }, [error, clearError]);

  const onSubmit = async (data: LoginRequest) => {
    const result = await login(data);
    if (result) {
      const displayName =
        result.user.role === 'ADMIN'
          ? 'Admin'
          : result.user.firstName === 'System'
            ? 'Admin'
            : result.user.firstName;

      toast.success(`Welcome back, ${displayName}!`);

      if (result.user.role === 'ADMIN') {
        router.push('/admin');
      } else if (redirectTo) {
        router.push(redirectTo);
      } else {
        router.push('/');
      }
    }
  };

  return (
    <div className="min-h-[calc(100vh-64px)] flex items-center justify-center bg-[#FAFAF9] px-4 py-12">
      <div className="w-full max-w-[400px]">
        <AuthLogo />

        {/* Card */}
        <div className="bg-white border border-[#E8E4DE] rounded-xl shadow-sm p-8">
          <div className="mb-6">
            <h1
              className="text-[1.6rem] font-black tracking-tight text-[#1E1E1E]"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Sign in
            </h1>
            <p className="text-[13px] text-[#999] mt-1">
              Welcome back - let&apos;s find your next stay.
            </p>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
            {/* Email */}
            <div className="space-y-1.5">
              <label
                htmlFor="email"
                className="text-[12px] font-bold uppercase tracking-[0.1em] text-[#555]"
              >
                Email
              </label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                {...register('email')}
                className="w-full h-10 px-3 rounded-lg border border-[#E0DBD4] bg-white text-[14px] text-[#1E1E1E] placeholder:text-[#bbb] focus:outline-none focus:ring-2 focus:ring-[#6E1E2A] focus:border-transparent transition"
              />
              {errors.email && (
                <p className="text-[12px] text-red-500">{errors.email.message}</p>
              )}
            </div>

            {/* Password */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="password"
                  className="text-[12px] font-bold uppercase tracking-[0.1em] text-[#555]"
                >
                  Password
                </label>
                <Link
                  href="/forgot-password"
                  className="text-[12px] text-[#6E1E2A] hover:underline"
                >
                  Forgot password?
                </Link>
              </div>
              <input
                id="password"
                type="password"
                autoComplete="current-password"
                placeholder="••••••••"
                {...register('password')}
                className="w-full h-10 px-3 rounded-lg border border-[#E0DBD4] bg-white text-[14px] text-[#1E1E1E] placeholder:text-[#bbb] focus:outline-none focus:ring-2 focus:ring-[#6E1E2A] focus:border-transparent transition"
              />
              {errors.password && (
                <p className="text-[12px] text-red-500">{errors.password.message}</p>
              )}
            </div>

            {/* Submit */}
            <button
              type="submit"
              disabled={isLoading}
              className="w-full h-10 mt-2 rounded-lg bg-[#6E1E2A] text-white text-[13px] font-bold tracking-wide hover:bg-[#5a1822] disabled:opacity-60 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2 shadow-[2px_2px_0_#E8A838] hover:shadow-[1px_1px_0_#E8A838] hover:translate-x-[2px] hover:translate-y-[2px] active:translate-x-[2px] active:translate-y-[2px]"
            >
              {isLoading && <Loader2 size={14} className="animate-spin" />}
              {isLoading ? 'Signing in…' : 'Sign in'}
            </button>
          </form>

          {/* Divider */}
          <div className="flex items-center gap-3 my-5">
            <div className="flex-1 h-px bg-[#E8E4DE]" />
            <span className="text-[11px] text-[#bbb] font-medium">OR</span>
            <div className="flex-1 h-px bg-[#E8E4DE]" />
          </div>

          <p className="text-center text-[13px] text-[#777]">
            Don&apos;t have an account?{' '}
            <Link href={redirectTo ? `/register?redirect=${encodeURIComponent(redirectTo)}` : '/register'} className="text-[#6E1E2A] font-semibold hover:underline">
              Sign up
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
