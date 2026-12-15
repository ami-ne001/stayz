'use client';

import { useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { Loader2, Mail, Lock, Building, ExternalLink } from 'lucide-react';
import { useAuth } from '@/hooks';
import { authApi } from '@/lib/api';
import { ContactSettingsSection } from '@/components/settings/contact-settings-section';
import { SecuritySettingsSection } from '@/components/settings/security-settings-section';
import { BecomeHostSection } from '@/components/settings/become-host-section';

type SettingsTab = 'contact' | 'security' | 'hosting';

function AccountSettingsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, isAuthenticated, isHydrated, isGuest, isHost } = useAuth();

  const { data: hostApp } = useQuery({
    queryKey: ['my-host-application'],
    queryFn: authApi.getHostApplicationStatus,
    enabled: isHydrated && isAuthenticated && isGuest,
  });

  // Auth guard
  useEffect(() => {
    if (isHydrated && !isAuthenticated) {
      router.push('/login');
    }
  }, [isHydrated, isAuthenticated, router]);

  if (!isHydrated || !user) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-[#6E1E2A]" />
      </div>
    );
  }

  const requestedTab = searchParams.get('tab');
  const legacyBecomeHost = searchParams.get('becomeHost') === 'true';

  const activeTab: SettingsTab =
    isGuest && (requestedTab === 'hosting' || legacyBecomeHost)
      ? 'hosting'
      : requestedTab === 'security'
        ? 'security'
        : 'contact';

  const handleTabChange = (tab: SettingsTab) => {
    const nextUrl = tab === 'contact' ? '/settings' : `/settings?tab=${tab}`;
    router.replace(nextUrl, { scroll: false });
  };

  const navItems: {
    id: SettingsTab;
    label: string;
    hint: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: string;
  }[] = [
    {
      id: 'contact',
      label: 'Personal & Contact',
      hint: 'Email, role & phone number',
      icon: Mail,
    },
    {
      id: 'security',
      label: 'Login & Security',
      hint: 'Password & account protection',
      icon: Lock,
    },
    ...(isGuest
      ? [
          {
            id: 'hosting' as const,
            label: 'Become a Host',
            hint: 'ID verification & host charter',
            icon: Building,
            badge:
              hostApp?.status === 'PENDING'
                ? 'Pending'
                : hostApp?.status === 'REJECTED'
                  ? 'Declined'
                  : undefined,
          },
        ]
      : []),
  ];

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      {/* Page Header */}
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-display font-bold text-[#1E1E1E]">
            Account Settings
          </h1>
          <p className="mt-1 text-sm text-stone-500">
            Manage your contact information, security credentials, and account preferences.
          </p>
        </div>

        <Link
          href={`/users/${user.id}?role=${isHost ? 'host' : 'guest'}`}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#6E1E2A] hover:underline"
        >
          <span>View public profile</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </Link>
      </div>

      <div className="flex flex-col md:flex-row gap-6 lg:gap-8 items-start">
        {/* Mobile Tab Strip */}
        <div className="flex md:hidden w-full gap-2 overflow-x-auto pb-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleTabChange(item.id)}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap border transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-[#6E1E2A] text-white border-[#6E1E2A]'
                    : 'bg-white text-stone-700 border-[#E8E4DE] hover:bg-stone-50'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        {/* Desktop Sidebar Navigation */}
        <aside className="hidden md:flex flex-col w-64 shrink-0 gap-1.5 bg-white border border-[#E8E4DE] rounded-2xl p-2 shadow-2xs sticky top-24">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleTabChange(item.id)}
                className={`w-full flex items-start gap-3 p-3 rounded-xl text-left transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-[#FBF5F0] text-[#1E1E1E]'
                    : 'text-stone-600 hover:bg-[#FAF8F5] hover:text-[#1E1E1E]'
                }`}
              >
                <div
                  className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5 transition-colors ${
                    isActive
                      ? 'bg-[#6E1E2A] text-white'
                      : 'bg-[#FAF8F5] border border-[#E8E4DE] text-stone-500'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[13px] font-semibold truncate">{item.label}</span>
                    {item.badge && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#6E1E2A]/10 text-[#6E1E2A] shrink-0">
                        {item.badge}
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-stone-400 mt-0.5 truncate">{item.hint}</p>
                </div>
              </button>
            );
          })}
        </aside>

        {/* Active Section Content */}
        <main className="flex-1 w-full min-w-0">
          {activeTab === 'contact' && <ContactSettingsSection />}
          {activeTab === 'security' && <SecuritySettingsSection />}
          {activeTab === 'hosting' && isGuest && <BecomeHostSection hostApp={hostApp} />}
        </main>
      </div>
    </div>
  );
}

export default function AccountSettingsPage() {
  return (
    <Suspense fallback={null}>
      <AccountSettingsContent />
    </Suspense>
  );
}
