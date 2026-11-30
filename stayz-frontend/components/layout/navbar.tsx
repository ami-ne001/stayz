'use client';

import { Suspense } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/hooks';
import { authApi } from '@/lib/api';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { SearchBar } from '@/components/search/search-bar';
import { NotificationBell } from '@/components/notifications/notification-bell';

// ── Stayz wordmark logo ───────────────────────────────────────────────────────
function StayzLogo() {
  const pathname = usePathname();
  const isHostMode = pathname.startsWith('/host');

  return (
    <Link
      href={isHostMode ? '/host/dashboard' : '/'}
      onClick={() => {
        if (!isHostMode && typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('reset-search-bar'));
        }
      }}
      className="flex items-center gap-2 flex-shrink-0"
    >
      <svg width="30" height="30" viewBox="0 0 30 30" fill="none" className="shrink-0">
        <rect x="1" y="1" width="28" height="28" rx="5" stroke="#1E1E1E" strokeWidth="1.5" />
        <path
          d="M10 29V16C10 12.134 12.239 9 15 9C15 9 20 12.134 20 16V29"
          stroke="#E8A838"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
      </svg>
      <span
        className="text-[1.15rem] font-black tracking-[-0.04em] text-[#1E1E1E]"
        style={{ fontFamily: 'var(--font-display)' }}
      >
        stayz
      </span>
    </Link>
  );
}

// ── Auth / User controls (right side) ─────────────────────────────────────────
function UserMenu() {
  const router = useRouter();
  const pathname = usePathname();
  const { user, isAuthenticated, isHydrated, isHost, isGuest, logout } = useAuth();

  const { data: hostApp } = useQuery({
    queryKey: ['my-host-application'],
    queryFn: authApi.getHostApplicationStatus,
    enabled: isHydrated && isAuthenticated && isGuest,
  });

  // Route-based hosting mode detection
  const isHostMode = pathname.startsWith('/host');

  // Compute initials for the avatar fallback
  const initials = user
    ? `${user.firstName?.[0] ?? ''}${user.lastName?.[0] ?? ''}`.toUpperCase()
    : 'U';

  // Render a skeleton placeholder during rehydration to prevent hydration flicker
  if (!isHydrated) {
    return (
      <div className="flex items-center gap-2">
        <div className="w-8 h-8 rounded-full bg-[#EDE9E4] animate-pulse" />
      </div>
    );
  }

  // Case 1: Unauthenticated
  if (!isAuthenticated) {
    return (
      <div className="flex items-center gap-2 flex-shrink-0">
        <Link
          href="/login"
          className="text-[13px] font-semibold text-[#1E1E1E] px-3 py-2 rounded-md hover:bg-[#F5F4F2] transition-colors"
        >
          Sign in
        </Link>
        <Link
          href="/register"
          className="text-[13px] font-semibold bg-[#6E1E2A] text-white px-3.5 py-2 rounded-md hover:bg-[#581822] transition-colors shadow-xs"
        >
          Register
        </Link>
      </div>
    );
  }

  // Case 2, 3, 4: Authenticated user
  return (
    <div className="flex items-center gap-3 flex-shrink-0">
      {isHostMode ? (
        // Case 4: In hosting mode
        <Link
          href="/"
          className="text-[13px] font-semibold text-[#1E1E1E] px-2.5 py-1.5 rounded-md hover:bg-[#F5F4F2] transition-colors hidden sm:block"
        >
          Switch to traveling
        </Link>
      ) : isHost ? (
        // Case 3: Auth host in travel mode
        <Link
          href="/host/dashboard"
          className="text-[13px] font-semibold text-[#1E1E1E] px-2.5 py-1.5 rounded-md hover:bg-[#F5F4F2] transition-colors hidden sm:block"
        >
          Switch to hosting
        </Link>
      ) : hostApp?.status === 'PENDING' ? (
        // Case 2a: Guest with demand pending review (unclickable)
        <button
          type="button"
          disabled
          className="text-[13px] font-semibold text-stone-400 px-2.5 py-1.5 rounded-md cursor-not-allowed opacity-60 hidden sm:block select-none"
          title="Your host demand is submitted and under review by administration"
        >
          Become a Host
        </button>
      ) : (
        // Case 2b: Auth guest (not host)
        <Link
          href="/settings?becomeHost=true"
          className="text-[13px] font-semibold text-[#1E1E1E] px-2.5 py-1.5 rounded-md hover:bg-[#F5F4F2] transition-colors hidden sm:block"
        >
          Become a Host
        </Link>
      )}

      <NotificationBell />

      <DropdownMenu>
        <DropdownMenuTrigger
          className="rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-[#6E1E2A] focus-visible:ring-offset-2"
        >
          <Avatar className="w-8 h-8 cursor-pointer">
            {user?.avatarUrl && <AvatarImage src={user.avatarUrl} alt={user?.firstName} />}
            <AvatarFallback className="bg-[#6E1E2A] text-white text-[11px] font-bold">
              {initials}
            </AvatarFallback>
          </Avatar>
        </DropdownMenuTrigger>

        <DropdownMenuContent align="end" className="w-52">
          {/* User info */}
          <div className="px-3 py-2 border-b border-border mb-1">
            <p className="text-[13px] font-semibold">{user?.firstName} {user?.lastName}</p>
            <p className="text-[11px] text-muted-foreground truncate">{user?.email}</p>
          </div>

          {isHostMode ? (
            <>
              <DropdownMenuItem
                className="cursor-pointer text-sm"
                onClick={() => router.push('/host/dashboard')}
              >
                Listings Dashboard
              </DropdownMenuItem>
              <DropdownMenuItem
                className="cursor-pointer text-sm"
                onClick={() => router.push('/host/new')}
              >
                Create Listing
              </DropdownMenuItem>
              <DropdownMenuItem
                className="cursor-pointer text-sm"
                onClick={() => router.push(`/users/${user?.id}?role=host`)}
              >
                Profile
              </DropdownMenuItem>
              <DropdownMenuItem
                className="cursor-pointer text-sm"
                onClick={() => router.push('/settings')}
              >
                Account Settings
              </DropdownMenuItem>
            </>
          ) : (
            <>
              <DropdownMenuItem
                className="cursor-pointer text-sm"
                onClick={() => router.push('/wishlists')}
              >
                Wishlists
              </DropdownMenuItem>
              <DropdownMenuItem
                className="cursor-pointer text-sm"
                onClick={() => router.push('/bookings')}
              >
                My Bookings
              </DropdownMenuItem>
              <DropdownMenuItem
                className="cursor-pointer text-sm"
                onClick={() => router.push(`/users/${user?.id}?role=guest`)}
              >
                Profile
              </DropdownMenuItem>
              <DropdownMenuItem
                className="cursor-pointer text-sm"
                onClick={() => router.push('/settings')}
              >
                Account Settings
              </DropdownMenuItem>
            </>
          )}

          <DropdownMenuSeparator />

          <DropdownMenuItem
            variant="destructive"
            className="cursor-pointer text-sm"
            onClick={() => logout()}
          >
            Sign out
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

// ── Main Navbar ───────────────────────────────────────────────────────────────
export function Navbar() {
  const pathname = usePathname();

  // Hide SearchBar on non-explore pages to reduce visual clutter
  const showSearchBar = pathname === '/' || pathname === '/search';

  return (
    <header className="sticky top-0 z-50 bg-white border-b border-[#E8E4DE]">
      <div className="max-w-[1360px] mx-auto px-6 h-16 flex items-center gap-6">
        {/* Left: Brand */}
        <StayzLogo />

        {/* Center: Search bar */}
        {showSearchBar ? (
          <Suspense fallback={<div className="flex-1 max-w-[620px]" />}>
            <SearchBar />
          </Suspense>
        ) : (
          <div className="flex-1" />
        )}

        {/* Right: Auth controls */}
        <UserMenu />
      </div>
    </header>
  );
}
