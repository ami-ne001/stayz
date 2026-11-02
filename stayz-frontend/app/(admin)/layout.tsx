'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect } from 'react';
import {
  LayoutDashboard,
  Users,
  Flag,
  LogOut,
  Shield,
  ChevronRight,
} from 'lucide-react';
import { useAuth } from '@/hooks';

const sidebarLinks = [
  { href: '/admin', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/admin/users', label: 'Users', icon: Users },
  { href: '/admin/reports', label: 'Reports', icon: Flag },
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

  if (!isHydrated || !isAuthenticated || !isAdmin) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FAFAF9]">
        <div className="w-8 h-8 border-2 border-[#6E1E2A] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const handleLogout = async () => {
    await logout();
    router.push('/login');
  };

  const adminDisplayName =
    user?.role === 'ADMIN'
      ? 'Admin'
      : user?.firstName === 'System'
      ? 'Admin'
      : `${user?.firstName} ${user?.lastName}`;

  return (
    <div className="min-h-screen flex bg-[#FAFAF9]">
      {/* ── Sidebar ──────────────────────────────────────────────── */}
      <aside className="w-[260px] bg-white border-r border-[#E8E4DE] flex flex-col shrink-0 sticky top-0 h-screen">
        {/* Brand */}
        <div className="h-16 flex items-center gap-2.5 px-6 border-b border-[#E8E4DE]">
          <div className="w-8 h-8 rounded-lg bg-[#6E1E2A] flex items-center justify-center">
            <Shield size={16} className="text-white" />
          </div>
          <div>
            <span
              className="text-[1rem] font-black tracking-[-0.03em] text-[#1E1E1E]"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              stayz
            </span>
            <span className="text-[10px] font-bold text-[#6E1E2A] ml-1.5 uppercase tracking-[0.08em]">
              Admin
            </span>
          </div>
        </div>

        {/* Nav Links */}
        <nav className="flex-1 px-3 py-4 space-y-1">
          {sidebarLinks.map(({ href, label, icon: Icon }) => {
            const isActive = pathname === href || (href !== '/admin' && pathname.startsWith(href));
            return (
              <Link
                key={href}
                href={href}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-[13px] font-medium transition-colors ${
                  isActive
                    ? 'bg-[#6E1E2A] text-white shadow-sm'
                    : 'text-[#555] hover:bg-[#F5F3F0] hover:text-[#1E1E1E]'
                }`}
              >
                <Icon size={18} strokeWidth={isActive ? 2.2 : 1.8} />
                <span className="flex-1">{label}</span>
                {isActive && <ChevronRight size={14} className="opacity-60" />}
              </Link>
            );
          })}
        </nav>

        {/* User / Logout */}
        <div className="border-t border-[#E8E4DE] p-4">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-9 h-9 rounded-full bg-[#6E1E2A] flex items-center justify-center text-white text-[12px] font-bold">
              {user?.role === 'ADMIN' ? 'A' : `${user?.firstName?.[0] || 'U'}`}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-[13px] font-semibold text-[#1E1E1E] truncate">
                {adminDisplayName}
              </p>
              <p className="text-[11px] text-[#999] truncate">{user?.email}</p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-[13px] font-medium text-[#999] hover:bg-red-50 hover:text-red-600 transition-colors"
          >
            <LogOut size={16} />
            Sign out
          </button>
        </div>
      </aside>

      {/* ── Main Content ──────────────────────────────────────────── */}
      <main className="flex-1 min-h-screen overflow-auto">
        {children}
      </main>
    </div>
  );
}
