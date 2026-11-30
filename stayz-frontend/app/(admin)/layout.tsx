'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  LayoutDashboard,
  Users,
  Flag,
  Sparkles,
  LogOut,
  ChevronRight,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '@/hooks';
import { adminApi } from '@/lib/api';

interface SidebarLink {
  href: string;
  label: string;
  icon: typeof LayoutDashboard;
  badgeKey?: 'openReports' | 'pendingHostApplications';
}

const sidebarLinks: SidebarLink[] = [
  { href: '/admin', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/admin/users', label: 'Users', icon: Users },
  { href: '/admin/host-applications', label: 'Host Demands', icon: ShieldCheck, badgeKey: 'pendingHostApplications' },
  { href: '/admin/reports', label: 'Reports', icon: Flag, badgeKey: 'openReports' },
  { href: '/admin/amenities', label: 'Amenities', icon: Sparkles },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, isAuthenticated, isHydrated, isAdmin, logout } = useAuth();

  // Guard: redirect non-admins away
  useEffect(() => {
    if (isHydrated && (!isAuthenticated || !isAdmin)) {
      router.replace('/');
    }
  }, [isHydrated, isAuthenticated, isAdmin, router]);

  // Fetch admin stats to show badge count on reports
  const { data: stats } = useQuery({
    queryKey: ['admin', 'stats'],
    queryFn: adminApi.getStats,
    enabled: isHydrated && isAuthenticated && isAdmin,
    refetchInterval: 30_000,
  });

  if (!isHydrated || !isAuthenticated || !isAdmin) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FAFAF9]">
        <div className="w-8 h-8 border-2 border-burgundy border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const handleLogout = async () => {
    await logout();
    router.push('/login');
  };

  const adminDisplayName =
    user?.role === 'ADMIN'
      ? 'System Administrator'
      : user?.firstName === 'System'
      ? 'Administrator'
      : `${user?.firstName} ${user?.lastName}`;

  return (
    <div className="min-h-screen flex bg-[#FAFAF9] text-charcoal">
      {/* ── Sidebar ──────────────────────────────────────────────────────── */}
      <aside className="w-64 bg-white border-r border-stone-200 flex flex-col shrink-0 sticky top-0 h-screen z-40">
        {/* Brand Header */}
        <div className="h-16 flex items-center justify-between px-5 border-b border-stone-200">
          <Link href="/admin" className="flex items-center gap-2.5">
            <svg width="28" height="28" viewBox="0 0 30 30" fill="none" className="shrink-0">
              <rect x="1" y="1" width="28" height="28" rx="5" stroke="#1E1E1E" strokeWidth="1.5" />
              <path
                d="M10 29V16C10 12.134 12.239 9 15 9C15 9 20 12.134 20 16V29"
                stroke="#E8A838"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
            </svg>
            <span
              className="text-lg font-display font-black tracking-[-0.04em] text-[#1E1E1E]"
            >
              stayz
            </span>
          </Link>
          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-burgundy/10 text-burgundy border border-burgundy/20">
            Admin
          </span>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 px-3 py-5 space-y-1.5">
          <div className="px-3 pb-2 text-[10px] font-bold uppercase tracking-widest text-stone-400">
            Overview & Tools
          </div>

          {sidebarLinks.map(({ href, label, icon: Icon, badgeKey }) => {
            const isActive =
              pathname === href || (href !== '/admin' && pathname.startsWith(href));
            const badgeCount =
              badgeKey === 'openReports'
                ? stats?.openReports
                : badgeKey === 'pendingHostApplications'
                ? stats?.pendingHostApplications
                : undefined;

            return (
              <Link
                key={href}
                href={href}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                  isActive
                    ? 'bg-burgundy text-white shadow-xs'
                    : 'text-stone-600 hover:bg-stone-100 hover:text-charcoal'
                }`}
              >
                <Icon size={17} strokeWidth={isActive ? 2.3 : 1.9} />
                <span className="flex-1">{label}</span>

                {badgeCount != null && badgeCount > 0 && (
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      isActive
                        ? 'bg-[#E8A838] text-charcoal'
                        : 'bg-rose-100 text-rose-700'
                    }`}
                  >
                    {badgeCount}
                  </span>
                )}

                {isActive && <ChevronRight size={14} className="opacity-60" />}
              </Link>
            );
          })}
        </nav>

        {/* Admin Profile & Sign Out Footer */}
        <div className="p-3 border-t border-stone-200">
          <div className="bg-[#FAF8F5] border border-stone-200/80 rounded-2xl p-3">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-burgundy text-white font-bold text-xs flex items-center justify-center shrink-0 shadow-xs">
                {user?.firstName?.[0] || 'A'}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-semibold text-charcoal truncate">
                  {adminDisplayName}
                </p>
                <p className="text-[11px] text-stone-400 truncate">{user?.email}</p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              className="w-full mt-2.5 py-1.5 px-3 rounded-xl border border-stone-200 hover:border-rose-200 bg-white hover:bg-rose-50 text-stone-600 hover:text-rose-600 text-xs font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer"
            >
              <LogOut size={13} />
              <span>Sign out</span>
            </button>
          </div>
        </div>
      </aside>

      {/* ── Main Content Area ─────────────────────────────────────────────── */}
      <main className="flex-1 min-h-screen overflow-auto bg-[#FAFAF9]">
        {children}
      </main>
    </div>
  );
}
