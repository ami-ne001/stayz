'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod/v4';
import { toast } from 'sonner';
import { Loader2, Home } from 'lucide-react';
import { useAuth } from '@/hooks';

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

// ── Page ──────────────────────────────────────────────────────────────────────
export default function RegisterPage() {
  const router = useRouter();
  const { register: registerUser, isAuthenticated, isLoading, error, clearError } = useAuth();
  const [isHost, setIsHost] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormData>({ resolver: zodResolver(schema) });

  useEffect(() => {
    if (isAuthenticated) router.replace('/');
  }, [isAuthenticated, router]);

  useEffect(() => {
    if (error) {
      toast.error(error);
      clearError();
    }
  }, [error, clearError]);

  const onSubmit = async (data: FormData) => {
    const result = await registerUser({
      firstName: data.firstName,
      lastName: data.lastName,
      email: data.email,
      password: data.password,
      phone: data.phone || undefined,
      host: isHost,
    });
    if (result) {
      toast.success(`Welcome to Stayz, ${result.user.firstName}!`);
      router.push('/');
    }
  };

  return (
    <div className="min-h-[calc(100vh-64px)] flex items-center justify-center bg-[#FAFAF9] px-4 py-12">
      <div className="w-full max-w-[420px]">
        <AuthLogo />

        <div className="bg-white border border-[#E8E4DE] rounded-xl shadow-sm p-8">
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

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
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

            <Field id="confirmPassword" label="Confirm password" error={errors.confirmPassword?.message}>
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
              className={`w-full flex items-center gap-3 p-3.5 rounded-lg border-[1.5px] transition-all text-left ${
                isHost
                  ? 'border-[#6E1E2A] bg-[#FBF5F0]'
                  : 'border-[#E0DBD4] bg-white hover:border-[#ccc]'
              }`}
            >
              <div
                className={`w-8 h-8 rounded-md flex items-center justify-center flex-shrink-0 transition-colors ${
                  isHost ? 'bg-[#6E1E2A] text-white' : 'bg-[#F5F4F2] text-[#888]'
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
                className={`w-9 h-5 rounded-full transition-colors flex-shrink-0 flex items-center px-0.5 ${
                  isHost ? 'bg-[#6E1E2A]' : 'bg-[#D9D5CE]'
                }`}
              >
                <div
                  className={`w-4 h-4 rounded-full bg-white shadow transition-transform ${
                    isHost ? 'translate-x-4' : 'translate-x-0'
                  }`}
                />
              </div>
            </button>

            {/* Submit */}
            <button
              type="submit"
              disabled={isLoading}
              className="w-full h-10 mt-1 rounded-lg bg-[#6E1E2A] text-white text-[13px] font-bold tracking-wide hover:bg-[#5a1822] disabled:opacity-60 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2 shadow-[3px_3px_0_#E8A838] hover:shadow-[1px_1px_0_#E8A838] hover:translate-x-[2px] hover:translate-y-[2px]"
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
            <Link href="/login" className="text-[#6E1E2A] font-semibold hover:underline">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
